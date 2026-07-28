"use client";

// Medidor de força de senha (barrinhas), atualizado a cada tecla. Heurística
// local e transparente — não substitui a validação do servidor (mín. 8).
export function passwordScore(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(4, score);
}

const LEVELS: { label: string; color: string }[] = [
  { label: "Muito fraca", color: "#a12a2a" },
  { label: "Fraca", color: "#a12a2a" },
  { label: "Razoável", color: "#d98b06" },
  { label: "Boa", color: "#8a5a06" },
  { label: "Forte", color: "#1f7a4d" },
];

export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  const level = LEVELS[score];
  const show = password.length > 0;

  return (
    <div className="pw-meter" aria-live="polite">
      <div className="pw-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="pw-bar"
            style={
              show && score >= i ? { background: level.color } : undefined
            }
          />
        ))}
      </div>
      <span
        className="pw-label"
        style={show ? { color: level.color } : undefined}
      >
        {show ? `Força: ${level.label}` : "Mínimo de 8 caracteres"}
      </span>
    </div>
  );
}
