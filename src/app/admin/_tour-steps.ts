// Conteúdo do tour guiado do painel: os passos (título, texto, alvo) e onde
// cada alvo vive. Só dados — a persistência está em `useTourState.ts`, a
// medição/posicionamento em `useSpotlight.ts` e a tela em `AdminTour.tsx`.

export type TourZone = "dashboard" | "settings";

export type TourStep = {
  key: string;
  // valor de data-tour do alvo; sem target = cartão centralizado
  target?: string;
  title: string;
  body: string;
  // passos que só fazem sentido para quem vê os itens de admin
  adminOnly?: boolean;
  // página onde o alvo existe; sem zone = qualquer página do painel
  // (sidebar/cartão central funcionam em todas)
  zone?: TourZone;
};

// Para onde navegar quando o passo vive em outra página. A porta do hub
// (/admin/configuracoes) redireciona à primeira seção que o papel enxerga.
export const ZONE_PATHS: Record<TourZone, string> = {
  dashboard: "/admin",
  settings: "/admin/configuracoes",
};

// As seções do hub mantêm as rotas de sempre (ver SettingsShell): em qualquer
// uma delas a sub-navegação com os alvos set-* está presente.
const SETTINGS_PATHS = [
  "/admin/usuarios",
  "/admin/configuracoes/unidades",
  "/admin/personalizacao",
  "/admin/divulgacao",
  "/admin/assinatura",
  "/admin/senha",
];

export function inZone(zone: TourZone): boolean {
  const p = window.location.pathname;
  if (zone === "dashboard") return p === "/admin" || p === "/admin/";
  return SETTINGS_PATHS.some((base) => p === base || p.startsWith(`${base}/`));
}

export const STEPS: TourStep[] = [
  {
    key: "intro",
    title: "Boas-vindas ao painel",
    body: "Este é o painel da sua empresa no FarolSeguro. Em poucos passos, mostramos onde fica cada coisa. Dá para pular a qualquer momento.",
  },
  {
    key: "nav-dashboard",
    target: "nav-dashboard",
    title: "Dashboard",
    body: "A página em que você está: os números do canal num relance. É sempre o ponto de partida ao entrar no painel.",
  },
  {
    key: "kpis",
    target: "dash-kpis",
    zone: "dashboard",
    title: "Indicadores do período",
    body: "Quantas denúncias chegaram, quantas estão abertas, concluídas e pendentes de resposta. Os botões logo acima trocam o período: 12 meses, 30 ou 7 dias.",
  },
  {
    key: "graficos",
    target: "dash-graficos",
    zone: "dashboard",
    title: "Gráficos",
    body: "A evolução das denúncias no período e a distribuição por categoria — bons para enxergar tendências e temas recorrentes.",
  },
  {
    key: "recentes",
    target: "dash-recentes",
    zone: "dashboard",
    title: "Denúncias recentes",
    body: "As últimas denúncias recebidas, para abrir direto daqui. “Ver todas” leva à lista completa.",
  },
  {
    key: "nav-denuncias",
    target: "nav-denuncias",
    title: "Denúncias",
    body: "A lista completa, com filtros por status e categoria. Cada denúncia tem um protocolo — o código que o denunciante usa para acompanhar o caso — e passa pela triagem de conflito de interesses: quem é citado no relato não vê o caso.",
  },
  {
    key: "nav-configuracoes",
    target: "nav-configuracoes",
    title: "Configurações",
    body: "O hub de ajustes do canal. Ao avançar, abrimos as opções de configuração para conhecer cada uma de perto.",
  },
  // Daqui em diante os passos vivem no hub de Configurações: o tour navega
  // para lá e destaca cada opção da sub-navegação, uma por vez. Os textos
  // seguem os hints do próprio hub (SettingsShell).
  {
    key: "set-usuarios",
    target: "set-usuarios",
    zone: "settings",
    title: "Usuários",
    body: "O comitê que trata as denúncias: convide quem avalia os casos e defina o papel de cada pessoa — Administrador (vê tudo) ou Gestor (trata denúncias). O setor informado alimenta a triagem de conflitos.",
    adminOnly: true,
  },
  {
    key: "set-unidades",
    target: "set-unidades",
    zone: "settings",
    title: "Unidades",
    body: "A matriz e as filiais da empresa, no mesmo painel: cada unidade tem seu próprio endereço público de denúncias, e o administrador cadastra as filiais aqui.",
  },
  {
    key: "set-personalizacao",
    target: "set-personalizacao",
    zone: "settings",
    title: "Personalização",
    body: "Coloca a logo da empresa na página de denúncias, para o canal ficar com a cara da casa.",
  },
  {
    key: "set-divulgacao",
    target: "set-divulgacao",
    zone: "settings",
    title: "Divulgação",
    body: "O link, o QR code e o cartaz do canal, prontos para espalhar entre as equipes.",
  },
  {
    key: "set-assinatura",
    target: "set-assinatura",
    zone: "settings",
    title: "Assinatura",
    body: "O plano contratado, o ciclo de cobrança e quanto tempo falta na assinatura da empresa.",
    adminOnly: true,
  },
  {
    key: "set-senha",
    target: "set-senha",
    zone: "settings",
    title: "Senha",
    body: "Troca a sua senha de acesso ao painel sempre que precisar.",
  },
  {
    key: "fim",
    title: "Pronto!",
    body: "Tour concluído — bom trabalho no canal. Para rever este tour a qualquer momento, use “Rever tour” no rodapé do menu.",
  },
];
