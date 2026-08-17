import { BRAND } from "@/lib/brand";

// Transporte dos e-mails transacionais (Brevo). Todo envio é best-effort: se a
// integração não estiver configurada (sem BREVO_API_KEY) ou falhar, o fluxo que
// chamou NÃO pode quebrar. Nunca lançamos, nunca logamos segredos (nem a chave,
// nem senhas). Retorna true só quando a API respondeu 2xx.
export async function sendBrevoEmail(input: {
  to: string;
  subject: string;
  html: string;
  label: string;
}): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.info(
      `[email] BREVO_API_KEY ausente — ${input.label} não enviado (fluxo segue normal).`,
    );
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: BRAND.name, email: BRAND.contactEmail },
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(
        `[email] Envio de ${input.label} falhou: HTTP ${res.status}.`,
      );
      return false;
    }
    return true;
  } catch (err) {
    const reason = err instanceof Error ? err.message : "erro desconhecido";
    console.warn(`[email] Envio de ${input.label} falhou: ${reason}.`);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
