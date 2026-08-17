// Rate limiting simples em memória (uma instância; reinicia com o processo).
//
// Chaves são identificadores lógicos da ação. Para o canal do denunciante
// (/c/[slug]) a chave é SÓ o slug — nunca IP (docs/anonimato.md). Para os
// fluxos da contratante, rateLimitBySource combina uma chave por origem
// (hash efêmero, ver src/lib/client-key.ts) com um teto global alto: a
// origem abusiva é limitada sozinha e o teto continua protegendo custos
// (e-mails, API externa) sem que uma origem consiga trancar todo mundo.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

// Expurgo dos buckets vencidos: sem isso o Map só cresce (chaves incluem
// e-mail hasheado, slug e origem — controláveis por quem faz requisições).
const PURGE_EVERY = 500;
const MAX_BUCKETS = 50_000;
let callsSincePurge = 0;

function purge(now: number, force = false): void {
  callsSincePurge += 1;
  if (!force && callsSincePurge < PURGE_EVERY && buckets.size < MAX_BUCKETS) {
    return;
  }
  callsSincePurge = 0;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Ainda cheio (ataque de chaves distintas dentro da janela): descarta os
  // mais antigos — melhor perder contagem do que memória.
  if (buckets.size >= MAX_BUCKETS) {
    let excess = buckets.size - Math.floor(MAX_BUCKETS / 2);
    for (const key of buckets.keys()) {
      if (excess-- <= 0) break;
      buckets.delete(key);
    }
  }
}

export type RateLimitResult = { ok: boolean; retryAfterSec: number };

export type Limit = { limit: number; windowMs: number };
// Limite por origem (hash efêmero do IP) + teto global — só para os fluxos
// da CONTRATANTE, via limitarPorOrigem (src/lib/client-key.ts).
export type LimiteDuplo = { porOrigem: Limit; teto: Limit };

const MIN = 60_000;

// TABELA ÚNICA dos limites — cada número é uma decisão de segurança
// (auditoria 16/08/2026, achado A4; check de segurança, ressalva 1). O nome
// é a chave lógica que já entrava no bucket antes da tabela; mudar um valor
// exige mudar conscientemente o snapshot em test/ratelimit.test.ts.
//
// Dois formatos: `LimiteDuplo` (por origem + teto; use limitarPorOrigem)
// e `Limit` simples (bucket próprio, sufixado por conta/empresa/slug; use
// rateLimit(nome, sufixo)). O canal do denunciante (report/track/trackmsg) é
// SÓ por slug — nunca por IP (docs/anonimato.md).
export const LIMITES = {
  // Painel da contratante
  login: {
    porOrigem: { limit: 10, windowMs: MIN },
    teto: { limit: 600, windowMs: MIN },
  },
  // Por CONTA (e-mail hasheado): janela maior, mais folgado que o por origem,
  // contra credential stuffing distribuído sem trancar o dono da conta.
  "login:acct": { limit: 20, windowMs: 10 * MIN },
  "pwreset-request": {
    porOrigem: { limit: 3, windowMs: MIN },
    teto: { limit: 60, windowMs: MIN },
  },
  "pwreset-confirm": {
    porOrigem: { limit: 10, windowMs: MIN },
    teto: { limit: 300, windowMs: MIN },
  },
  pwchange: {
    porOrigem: { limit: 5, windowMs: MIN },
    teto: { limit: 300, windowMs: MIN },
  },
  // Por CONTA: uma sessão roubada não usa a troca de senha como oráculo da
  // senha atual espalhando tentativas por IPs.
  "pwchange:acct": { limit: 5, windowMs: 10 * MIN },
  "pwchange-confirm": {
    porOrigem: { limit: 10, windowMs: MIN },
    teto: { limit: 300, windowMs: MIN },
  },
  // Por EMPRESA: cada checkout apaga e recria a assinatura no Asaas.
  checkout: { limit: 3, windowMs: MIN },
  // Por ADMIN: registro de impressão do relatório, para a trilha não virar ruído.
  "relatorio-impressao": { limit: 10, windowMs: MIN },
  // Cadastro self-service (/comecar) e consulta de CNPJ
  signup: {
    porOrigem: { limit: 3, windowMs: MIN },
    teto: { limit: 30, windowMs: MIN },
  },
  "signup-confirm": {
    porOrigem: { limit: 10, windowMs: MIN },
    teto: { limit: 200, windowMs: MIN },
  },
  "cnpj-lookup": {
    porOrigem: { limit: 10, windowMs: MIN },
    teto: { limit: 120, windowMs: MIN },
  },
  // Backoffice (só na tailnet) e verificação pública de emissões
  "backoffice-login": {
    porOrigem: { limit: 5, windowMs: MIN },
    teto: { limit: 30, windowMs: MIN },
  },
  verificar: {
    porOrigem: { limit: 30, windowMs: MIN },
    teto: { limit: 600, windowMs: MIN },
  },
  // Canal do denunciante — por SLUG do canal (unidade), nunca por origem
  report: { limit: 10, windowMs: MIN },
  track: { limit: 15, windowMs: MIN },
  trackmsg: { limit: 30, windowMs: MIN },
} as const satisfies Record<string, Limit | LimiteDuplo>;

export type NomeLimite = keyof typeof LIMITES;
// Nomes de cada formato, para as assinaturas por nome não aceitarem o outro.
export type NomeLimiteDuplo = {
  [K in NomeLimite]: (typeof LIMITES)[K] extends LimiteDuplo ? K : never;
}[NomeLimite];
export type NomeLimiteSimples = Exclude<NomeLimite, NomeLimiteDuplo>;

// rateLimit(nome, sufixo?): limite da tabela, bucket `${nome}:${sufixo}`
// (ou só `nome`). A forma antiga (chave, limite, janela) continua aceita.
export function rateLimit(
  nome: NomeLimiteSimples,
  sufixo?: string,
): RateLimitResult;
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult;
export function rateLimit(
  keyOuNome: string,
  limitOuSufixo?: number | string,
  windowMs?: number,
): RateLimitResult {
  if (typeof limitOuSufixo === "number" && typeof windowMs === "number") {
    return contar(keyOuNome, limitOuSufixo, windowMs);
  }
  const limite = LIMITES[keyOuNome as NomeLimiteSimples];
  // Fail-closed: se o nome não existir na tabela (ou for de um limite DUPLO,
  // que se usa por limitarPorOrigem), `limite.limit` seria undefined e a
  // contagem liberaria tudo em silêncio. Os tipos já barram isso em
  // compilação; aqui é o cinto de segurança em runtime.
  if (!limite || typeof limite.limit !== "number") {
    throw new Error(
      `rateLimit: limite "${keyOuNome}" não existe em LIMITES ou é um limite duplo (use limitarPorOrigem).`,
    );
  }
  const key = limitOuSufixo ? `${keyOuNome}:${limitOuSufixo}` : keyOuNome;
  return contar(key, limite.limit, limite.windowMs);
}

function contar(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  purge(now);
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }

  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  bucket.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

// Fluxos da contratante: limite por origem + teto global. Só a origem que
// abusa é barrada; o teto global é alto o bastante para não ser trancado por
// uma origem só (que já foi barrada antes) e baixo o bastante para conter
// custo de e-mail/API se muitas origens atacarem juntas.
export function rateLimitBySource(
  action: string,
  sourceKey: string,
  perSource: Limit,
  ceiling: Limit,
): RateLimitResult {
  const bySource = rateLimit(
    `${action}:src:${sourceKey}`,
    perSource.limit,
    perSource.windowMs,
  );
  if (!bySource.ok) return bySource;
  return rateLimit(`${action}:all`, ceiling.limit, ceiling.windowMs);
}
