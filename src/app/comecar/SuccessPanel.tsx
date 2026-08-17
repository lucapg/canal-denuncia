"use client";

import { useState } from "react";
import Link from "next/link";
import { CopyField } from "@/components/CopyField";
import { TRIAL_DIAS_TOTAIS } from "@/lib/billing/assinatura";
import type { SignupResult } from "./actions";
import { Notice } from "@/components/Notice";

// Tela de sucesso compartilhada entre o cadastro direto (SignupForm, quando
// sem verificação de e-mail) e a confirmação por link (/comecar/confirmar).
// Exibe as credenciais UMA vez e trava o botão de entrar até o gestor confirmar
// que anotou a senha.
export function SuccessPanel({ r }: { r: SignupResult }) {
  const [credsSaved, setCredsSaved] = useState(false);

  return (
    <div className="card">
      <h2>Seu canal está no ar ✓</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Pronto, {r.companyName}! Seu canal de denúncias foi provisionado e os
        seus {TRIAL_DIAS_TOTAIS} primeiros dias são grátis. Guarde os acessos
        abaixo.
      </p>

      {r.password && (
        <Notice tipo="warn">
          <strong>⚠️ Atenção: a senha é exibida uma única vez.</strong> Anote ou
          copie a senha agora. Por segurança, não conseguimos recuperá-la depois
          — no máximo redefini-la.
        </Notice>
      )}

      <CopyField label="Link público do canal" value={r.channelUrl} />
      <CopyField label="Painel do responsável" value={r.adminUrl} />
      <CopyField label="E-mail de acesso" value={r.adminEmail} />
      {r.password ? (
        <CopyField label="Senha inicial" value={r.password} />
      ) : (
        <p className="muted" style={{ marginTop: 10 }}>
          O acesso usa a <strong>senha que você acabou de definir</strong> na
          ativação.
        </p>
      )}

      {r.emailSent && (
        <p className="muted" style={{ marginTop: 12 }}>
          Também enviamos estes acessos para <strong>{r.adminEmail}</strong>.
        </p>
      )}

      {r.password && (
        <label className="confirm-check" style={{ marginTop: 18 }}>
          <input
            type="checkbox"
            checked={credsSaved}
            onChange={(e) => setCredsSaved(e.target.checked)}
          />{" "}
          Anotei a senha. Entendo que ela não será mostrada novamente.
        </label>
      )}

      <p className="stack" style={{ marginTop: 14 }}>
        {credsSaved || !r.password ? (
          <Link className="btn btn-beacon" href="/admin/login">
            Entrar no painel
          </Link>
        ) : (
          <span className="btn btn-beacon btn-disabled" aria-disabled="true">
            Entrar no painel
          </span>
        )}
      </p>
      {r.password && !credsSaved && (
        <p className="muted" style={{ fontSize: "0.85rem", marginTop: 4 }}>
          Marque a confirmação acima para continuar.
        </p>
      )}
    </div>
  );
}
