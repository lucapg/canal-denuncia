# Anonimato verificável — o que garante que o IP não é registrado

Este documento existe para responder, com evidência, a pergunta que todo cliente
ou auditor atento vai fazer: **"o que garante que o IP do denunciante não é
registrado?"**. Ele cobre duas camadas: o que a aplicação garante por
construção, e o que precisa ser configurado na infraestrutura no momento do
deploy — porque a promessa completa depende das duas.

## 1. O que a aplicação garante (por construção)

A garantia no código não é uma política, é ausência estrutural: não existe
lugar para o IP ser gravado nem código que o leia.

| Garantia | Onde verificar |
| --- | --- |
| O banco não tem coluna de IP, user-agent ou localização em nenhuma tabela | `prisma/schema.prisma` |
| O envio de denúncia lê apenas os campos do formulário — nunca os headers da requisição | `src/app/c/[slug]/actions.ts` (`submitReport`) |
| O rate limit usa chaves lógicas (ex.: `report:<slug>`), nunca IP | `src/lib/ratelimit.ts` |
| A trilha de auditoria registra o denunciante apenas como o rótulo literal "Denunciante", sem identificadores | `src/lib/reports.ts` |
| Sem analytics nem recursos de terceiros: CSP com `connect-src 'self'`, `Referrer-Policy: no-referrer`, geolocalização bloqueada | `next.config.js` |
| Conteúdo sensível (descrição, local, identidade opcional) criptografado em repouso (AES-256-GCM) | `src/lib/crypto.ts` |

Como consequência, **os backups do banco também não contêm IP** — não há nada
para apagar na camada de dados.

### Como auditar em 2 minutos

```bash
# Nenhuma tabela com IP/user-agent:
grep -in "ip\|agent\|location" prisma/schema.prisma   # só locationEnc (texto livre do relato)

# Nenhuma leitura de IP/headers do cliente no código:
grep -rn "x-forwarded-for\|req.ip\|userAgent" src/    # vazio
```

## 2. O que a aplicação NÃO controla: logs de infraestrutura

Todo servidor HTTP **enxerga** o IP da conexão — a promessa real é **não
registrar e não reter**. Em produção, quem costuma gravar IP por padrão é a
camada de hospedagem, fora do código da aplicação. Este é o checklist de
deploy; sem ele a promessa da landing fica incompleta.

### Se o deploy for em VPS própria (nginx ou Caddy na frente do Next)

**nginx** — desative o access log (ou, se precisar de métricas, use um formato
sem IP):

```nginx
# Opção A — não registrar nada (recomendado para o host do canal):
access_log off;

# Opção B — log sem IP (métricas de volume sem identificar ninguém):
log_format semip '[$time_local] "$request" $status $body_bytes_sent';
access_log /var/log/nginx/farolseguro.log semip;
```

**Caddy** — não habilite o bloco `log` do site (sem ele não há access log), ou
filtre o IP:

```caddyfile
farolseguro.com.br {
    reverse_proxy localhost:3000
    # sem bloco "log" => sem access log
}
```

Também na VPS:

- **error log**: mantenha em nível `error` (não `info`), que não registra
  requisições normais.
- **fail2ban / firewall (ufw, iptables)**: se estiverem ativos no host, eles
  registram IPs de conexões. Ou desative o logging dessas ferramentas para as
  portas 80/443, ou aceite e documente retenção mínima (ver §3).
- **journald**: verifique `journalctl -u nginx` — com `access_log off` nada de
  requisição aparece ali.

### Se o deploy for em plataforma gerenciada (Vercel e similares)

- Os *runtime logs* dessas plataformas registram metadados de requisição
  (inclusive IP) por período curto, controlado pela plataforma. Verifique o
  prazo de retenção do plano e documente-o.
- **Não configure log drains** (envio de logs para serviço externo) para este
  projeto — é a principal forma de o IP passar a ser retido indefinidamente.
- Se usar Cloudflare na frente, não habilite Logpush; o proxy da Cloudflare
  também vê o IP e tem retenção própria — considere apontar o DNS direto para
  o servidor se quiser reduzir intermediários.

O `next start` (produção) **não** registra IP por padrão — o console do
processo só emite erros da aplicação.

### Apagando o que já existe

Ao ativar essa configuração num servidor que já estava no ar, apague o
histórico para a garantia valer desde o início:

```bash
# nginx: remover logs antigos e recarregar
rm -f /var/log/nginx/access.log*
nginx -s reload

# journald: expurgar histórico antigo do sistema
journalctl --vacuum-time=1d
```

## 3. Política de retenção (resumo para contrato/DPO)

- **Aplicação e banco**: IP, user-agent e localização do denunciante — não
  coletados. Retenção: zero (nunca existem).
- **Infraestrutura**: access logs desativados no host do canal. Logs
  residuais de segurança do sistema operacional, quando existirem: retenção
  máxima recomendada de 7 dias, acesso restrito ao operador da infraestrutura,
  nunca correlacionados com denúncias (a aplicação não guarda hora exata de
  origem junto de identificadores técnicos que permitissem o cruzamento).
- **Backups**: contêm apenas o banco (sem IP) — nada a expurgar.

## 4. O que mostrar ao cliente

A tela de relato já exibe o selo "O que a gente NÃO coleta" (IP, navegador,
localização, identidade). Este documento é o lastro técnico desse selo: pode
ser anexado em due diligence, questionários de segurança e auditorias de
conformidade (Lei 14.457/2022, NR-1, LGPD).
