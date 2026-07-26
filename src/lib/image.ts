// Validação de imagem do logo. Detectamos o tipo real pelos MAGIC BYTES do
// arquivo — nunca pelo Content-Type declarado pelo navegador, que é forjável.
// SVG fica de fora por segurança (é XML e pode carregar script — risco de XSS
// ao ser servido como data: URI na página pública).

// Limite do logo: 300 KB é suficiente para um logo raster e mantém a página
// pública leve (a imagem viaja inline em base64 no HTML).
export const LOGO_MAX_BYTES = 300 * 1024;

export type LogoMime = "image/png" | "image/jpeg" | "image/webp";

export function sniffImageMime(buf: Buffer): LogoMime | null {
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // WEBP: "RIFF" .... "WEBP"
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}
