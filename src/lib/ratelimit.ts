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

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  purge(now);
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }

  if (bucket.count >= limit) {
    return { ok: false, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

export type Limit = { limit: number; windowMs: number };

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
