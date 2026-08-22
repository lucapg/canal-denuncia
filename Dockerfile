# Base PINADA POR DIGEST (as duas etapas usam a mesma). A tag `22-alpine` é
# flutuante: era a única porta por onde o build podia trocar Node, OpenSSL ou
# musl sem uma linha de diff — invisível na revisão e observável só depois, em
# produção (check de deploy de 22/08/2026). Com o digest, "a base mudou" vira
# uma linha revisável como qualquer outra.
#
# Pinar aqui foi GRATUITO, e vale dizer por quê: este digest é ao mesmo tempo
# o mais novo da linha 22-alpine (22.23.3 e 22.24.0 não existem) e o que já
# rodava em produção — índice OCI multi-arch de 29/07/2026, NODE_VERSION
# 22.23.2 lida de dentro do config blob arm64, Alpine 3.24.1 no rootfs. Não há
# upgrade adiado escondido atrás deste pin; não procure um débito que não
# existe.
#
# O QUE O PIN **NÃO** CONGELA — não confie nele mais do que ele merece:
#   - os três `apk add --no-cache` consultam o repositório do Alpine 3.24 NO
#     MOMENTO DO BUILD, e a release continua recebendo patch. A base está
#     congelada, os pacotes instalados sobre ela não. Importa aqui porque o
#     Prisma escolhe a engine pela libssl;
#   - os postinstall de prisma e @prisma/engines baixam engines da rede por
#     VERSÃO, não por digest — determinístico, mas é outra origem.
#
# PRAZO DE VALIDADE: a base é Alpine 3.24.1. Enquanto essa release tiver
# suporte, `apk add` funciona; quando sair, os `apk add --no-cache` passam a
# falhar e o build quebra por ENVELHECIMENTO, sem ninguém ter mudado código.
# Não deixe o pin passar do suporte do Alpine.
#
# COMO ATUALIZAR (são DUAS linhas — uma só deixaria builder e runtime em bases
# diferentes). Leia o digest novo:
#   curl -s https://hub.docker.com/v2/repositories/library/node/tags/22-alpine \
#     | python3 -c "import sys,json;print(json.load(sys.stdin)['digest'])"
# E CONFIRA ANTES DE TROCAR, no registry, não na listagem de tags: (1) que o
# digest é um índice multi-arch COM linux/arm64 — a VPS é aarch64, e um digest
# de imagem única quebra lá sem quebrar nada no Mac; (2) qual NODE_VERSION vem
# dentro do config blob. Sem esses dois passos, a troca é às cegas.
#
# CONTRAPARTIDA: correção de segurança do Alpine/Node não entra mais sozinha.
FROM node:22-alpine@sha256:c610fcdfb1d5b4740dd70c284ed3cb16bb857e0f7166196e36a5501df7a3aa32 AS builder
WORKDIR /app
# openssl: exigido pelo Prisma no alpine; prisma/ antes do npm ci porque o
# postinstall roda `prisma generate` e precisa do schema
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
COPY prisma ./prisma
# Toolchain temporário: fallback para compilar módulos nativos (argon2) se não
# houver binário pré-compilado para a plataforma (alpine/arm64)
RUN apk add --no-cache --virtual .build-deps python3 make g++ \
    && npm ci \
    && apk del .build-deps
COPY . .
# build = prisma generate && next build (ver package.json); com
# output: "standalone", o Next gera .next/standalone com server.js e só os
# node_modules realmente usados (sem devDependencies)
RUN npm run build

FROM node:22-alpine@sha256:c610fcdfb1d5b4740dd70c284ed3cb16bb857e0f7166196e36a5501df7a3aa32
WORKDIR /app
# HOSTNAME=0.0.0.0: o server.js standalone precisa ouvir em todas as
# interfaces para ser alcançável de fora do container
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
RUN apk add --no-cache openssl

# Runtime enxuto: server.js + node_modules traçados pelo Next
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Prisma fora do trace do Next: o CLI (devDependency) e os engines são
# necessários no startup para o `db push` que sincroniza o SQLite do volume
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
# argon2 por inteiro: quando compilado do fonte no builder (sem prebuild para
# a plataforma), o binário fica em build/ e escapa do trace do Next
COPY --from=builder /app/node_modules/argon2 ./node_modules/argon2

# Scripts operacionais (rodam via docker exec, ex.: audita-porte.js)
COPY --from=builder /app/scripts ./scripts

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    mkdir -p /app/data && \
    chown -R nodejs:nodejs /app

USER nodejs

VOLUME /app/data
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000',(r)=>{process.exit(r.statusCode<500?0:1)}).on('error',()=>process.exit(1))"

# db push cria/sincroniza o schema no SQLite do volume antes de subir o Next;
# o CLI do prisma é chamado direto (sem npx, que tentaria baixar da rede).
# --accept-data-loss: obrigatório em modo não interativo quando a mudança
# dispara o aviso do prisma (ex.: índice único novo); sem a flag o start falha.
# Contrapartida: conferir o diff do schema antes de cada deploy.
CMD ["sh", "-c", "node node_modules/prisma/build/index.js db push --skip-generate --accept-data-loss && node server.js"]
