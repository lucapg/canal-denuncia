import { prisma } from "../db";
import { recordAudit } from "../audit";
import {
  CURRENT_TERMS_VERSION,
  isTermsOutdated,
  materialChangeInForce,
  pendingMaterialChange,
  TERMS_HISTORY,
  type TermsVersion,
} from "./versoes";

// Aceite do Termo de Adesão NO PAINEL (cláusulas 12.4 e 12.6) e leitura do
// estado da empresa frente ao registro de versões. Funções com Prisma mas sem
// Next (cookies/headers): a action src/app/admin/termo/actions.ts valida
// sessão/papel/checkbox e chama registrarAceiteTermo; os testes exercitam
// esta camada direto num SQLite descartável.

// Cookie da dispensa ("Entendi") do banner do painel: valor = versão
// dispensada. Lido no shell, gravado pela action de /admin/termo.
export const TERMS_NOTICE_COOKIE = "cd_termo_aviso";

// Cookie de uso único do aviso "Termo aceito" mostrado em /admin/assinatura
// logo depois do aceite em /admin/termo (antes era `?termo=aceito` na URL —
// Fase 2 §6). Gravado pela action com validade curta e apagado no navegador
// pelo componente que o mostra (AvisoUsoUnico), por isso NÃO é httpOnly; o
// valor é só a versão aceita, sem nada sensível.
export const TERMS_ACCEPTED_COOKIE = "cd_termo_aceito";
export const TERMS_ACCEPTED_TTL_S = 60;

export type AceiteTermo = {
  versaoAnterior: string | null;
  versaoNova: string;
  aceitoEm: Date;
};

export type UsuarioAceite = { id: string; name: string; email: string };

// Grava Company.termsVersion = vigente e termsAcceptedAt = agora, e registra
// TERMO_ACEITO na trilha da empresa com o ator (ADMIN) e a versão substituída.
// Idempotente no efeito: aceitar de novo a mesma versão só renova a data e
// gera outra linha na trilha (não há por que barrar).
export async function registrarAceiteTermo(
  companyId: string,
  user: UsuarioAceite,
  agora: Date = new Date(),
): Promise<AceiteTermo> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { termsVersion: true },
  });
  if (!company) throw new Error("Empresa não encontrada.");
  const versaoAnterior = company.termsVersion ?? null;

  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: companyId },
      data: { termsVersion: CURRENT_TERMS_VERSION, termsAcceptedAt: agora },
    });
    await recordAudit(
      {
        companyId,
        actorType: "ADMIN",
        actorId: user.id,
        actorLabel: user.name,
        action: "TERMO_ACEITO",
        detail:
          `Termo de Adesão ${CURRENT_TERMS_VERSION} aceito no painel em ${agora.toISOString()} ` +
          `por ${user.name} (${user.email}), substituindo ${versaoAnterior ?? "nenhuma versão registrada"}.`,
      },
      tx,
    );
  });

  return { versaoAnterior, versaoNova: CURRENT_TERMS_VERSION, aceitoEm: agora };
}

export type EstadoTermoEmpresa = {
  termsVersion: string | null;
  termsAcceptedAt: Date | null;
  // Aceitou versão anterior à vigente (ou nenhuma) — banner para o ADMIN.
  desatualizado: boolean;
  // Mudança MATERIAL já em vigor sem aceite — interstitial para o ADMIN,
  // aviso para o GESTOR.
  materialEmVigor: TermsVersion | null;
};

// Estado do Termo de uma empresa (uma consulta pequena). Empresa inexistente
// → estado "em dia" (mesma tolerância dos guards do painel).
export async function estadoTermoDaEmpresa(
  companyId: string,
  now: Date = new Date(),
): Promise<EstadoTermoEmpresa> {
  const c = await prisma.company.findUnique({
    where: { id: companyId },
    select: { termsVersion: true, termsAcceptedAt: true },
  });
  return estadoTermo(
    c?.termsVersion ?? null,
    c?.termsAcceptedAt ?? null,
    now,
    c == null,
  );
}

export function estadoTermo(
  termsVersion: string | null,
  termsAcceptedAt: Date | null,
  now: Date = new Date(),
  inexistente = false,
): EstadoTermoEmpresa {
  if (inexistente) {
    return {
      termsVersion,
      termsAcceptedAt,
      desatualizado: false,
      materialEmVigor: null,
    };
  }
  return {
    termsVersion,
    termsAcceptedAt,
    desatualizado: isTermsOutdated(termsVersion),
    materialEmVigor: materialChangeInForce(termsVersion, now),
  };
}

// Regime da versão pendente para uma empresa — o que a tela do Termo precisa
// DIZER a ela. São três estados, e o do meio é o que faltava: durante o aviso
// prévio da cláusula 12.2, uma mudança material ainda não exige aceite, mas
// tampouco é "não agrava obrigações". Tratar os dois como o mesmo `false`
// fazia /admin/termo prometer que uma alteração material valeria pelo uso
// continuado — o oposto do que ela faz a partir da vigência (check de
// segurança de 18/08/2026).
export type RegimeDaVersao =
  | { tipo: "em-dia"; material: null }
  | { tipo: "material-em-vigor"; material: TermsVersion }
  | { tipo: "material-aguardando"; material: TermsVersion }
  | { tipo: "nao-material"; material: null };

export function regimeDaVersao(
  termsVersion: string | null | undefined,
  now: Date = new Date(),
  historico: readonly TermsVersion[] = TERMS_HISTORY,
): RegimeDaVersao {
  if (!isTermsOutdated(termsVersion)) return { tipo: "em-dia", material: null };

  const emVigor = materialChangeInForce(termsVersion, now, historico);
  if (emVigor) return { tipo: "material-em-vigor", material: emVigor };

  const pendente = pendingMaterialChange(termsVersion, historico);
  if (pendente) return { tipo: "material-aguardando", material: pendente };

  return { tipo: "nao-material", material: null };
}
