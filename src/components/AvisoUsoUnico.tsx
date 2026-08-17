"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { Notice } from "@/components/Notice";

// Aviso de uso único vindo de um cookie — a saída para o feedback que
// atravessa páginas (a action de /admin/termo redireciona para
// /admin/assinatura), onde `useActionState` não alcança e a query string está
// proibida (Fase 2 §6: estado em URL vaza no histórico e no Referer).
//
// O cookie é gravado pela server action com validade curta e apagado AQUI, no
// primeiro render que o mostra: um componente de servidor não pode escrever
// cookie (o Next só permite em server action ou route handler), então quem o
// expira é este efeito no navegador — por isso o cookie não é httpOnly. Sem
// JavaScript, a validade curta cuida do descarte.
export function AvisoUsoUnico({
  cookie,
  path,
  children,
}: {
  cookie: string;
  path: string;
  children: ReactNode;
}) {
  useEffect(() => {
    document.cookie = `${cookie}=; Path=${path}; Max-Age=0; SameSite=Lax`;
  }, [cookie, path]);
  return (
    <Notice style={{ marginBottom: 16 }} role="status">
      {children}
    </Notice>
  );
}
