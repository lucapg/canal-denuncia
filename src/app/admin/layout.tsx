// Layout do painel da empresa: existe para carregar painel.css só nas rotas
// de /admin — as ~1.4 mil linhas do painel saíam no CSS crítico de toda
// página pública. Sem markup próprio (o shell é o AdminShell de cada página);
// layout aninhado nunca tem <html>/<body>, que são do root layout.
import "@/styles/painel.css";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
