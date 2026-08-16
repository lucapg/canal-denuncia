// Proxy da consulta de CNPJ para o formulário de cadastro (/comecar).
// Evita chamar a BrasilAPI direto do navegador e centraliza timeout,
// cache e rate limit no servidor.

import { NextResponse } from "next/server";
import { lookupCnpj } from "@/lib/brasilapi";
import { isValidCnpj } from "@/lib/cnpj";
import { rateLimitBySource } from "@/lib/ratelimit";
import { clientKey } from "@/lib/client-key";

export async function GET(request: Request) {
  // Por origem 10/min (o formulário só consulta quando o CNPJ fica válido);
  // teto global 120/min como cortesia à BrasilAPI.
  const rl = rateLimitBySource(
    "cnpj-lookup",
    await clientKey(),
    { limit: 10, windowMs: 60_000 },
    { limit: 120, windowMs: 60_000 },
  );
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429 },
    );
  }

  const cnpj = new URL(request.url).searchParams.get("cnpj") ?? "";
  if (!isValidCnpj(cnpj)) {
    return NextResponse.json(
      { ok: false, error: "invalid_cnpj" },
      { status: 400 },
    );
  }

  const lookup = await lookupCnpj(cnpj);
  // Indisponibilidade da BrasilAPI não é erro do usuário: o formulário
  // simplesmente não autopreenche e o cadastro segue normal.
  if (lookup === null) {
    return NextResponse.json({ ok: true, available: false });
  }
  if (!lookup.found) {
    return NextResponse.json({ ok: true, available: true, found: false });
  }
  return NextResponse.json({
    ok: true,
    available: true,
    found: true,
    razaoSocial: lookup.razaoSocial,
    nomeFantasia: lookup.nomeFantasia,
    situacao: lookup.situacao,
  });
}
