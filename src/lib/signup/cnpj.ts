// Validação de CNPJ sem dependências externas: normaliza para 14 dígitos e
// confere os dois dígitos verificadores pelo algoritmo oficial (módulo 11).

// Mantém apenas os dígitos de uma entrada qualquer (aceita máscara ou não).
export function onlyDigits(raw: string): string {
  return (raw ?? "").replace(/\D+/g, "");
}

// Calcula um dígito verificador do CNPJ a partir dos pesos oficiais.
function checkDigit(digits: string, weights: number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    sum += Number(digits[i]) * weights[i];
  }
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

// Valida um CNPJ: 14 dígitos, não todos iguais, e ambos os DV corretos.
export function isValidCnpj(raw: string): boolean {
  const cnpj = onlyDigits(raw);
  if (cnpj.length !== 14) return false;
  // Rejeita sequências repetidas (ex.: 00000000000000), que passam no módulo 11.
  if (/^(\d)\1{13}$/.test(cnpj)) return false;

  const firstWeights = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const secondWeights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const dv1 = checkDigit(cnpj, firstWeights);
  if (dv1 !== Number(cnpj[12])) return false;

  const dv2 = checkDigit(cnpj, secondWeights);
  if (dv2 !== Number(cnpj[13])) return false;

  return true;
}

// Formata para a máscara canônica "00.000.000/0000-00". Se não houver 14
// dígitos, devolve o que veio (sem quebrar telas que exibem o valor).
export function formatCnpj(raw: string): string {
  const cnpj = onlyDigits(raw);
  if (cnpj.length !== 14) return raw;
  return cnpj.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5",
  );
}
