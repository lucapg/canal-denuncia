// Layout do backoffice (área do dono): existe só para carregar
// backoffice.css nas rotas de /backoffice. Sem markup próprio.
import "@/styles/backoffice.css";

export default function BackofficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
