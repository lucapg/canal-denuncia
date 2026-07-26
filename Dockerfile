FROM node:22-alpine AS builder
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
# build = prisma generate && next build (ver package.json)
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl
COPY --from=builder /app ./

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    mkdir -p /app/data && \
    chown -R nodejs:nodejs /app

USER nodejs

VOLUME /app/data
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000',(r)=>{process.exit(r.statusCode<500?0:1)}).on('error',()=>process.exit(1))"

# db push cria/sincroniza o schema no SQLite do volume antes de subir o Next
CMD ["sh", "-c", "npx prisma db push --skip-generate && npm start"]
