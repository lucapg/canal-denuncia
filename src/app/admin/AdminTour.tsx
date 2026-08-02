"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { completeTour } from "./actions";

// Tour guiado do primeiro acesso ao painel — feito em casa, sem lib externa
// (regra do produto: nada de CDN/dependência nova). Os alvos são marcados com
// data-tour="..." nos elementos reais; aqui a gente mede a posição, recorta o
// alvo com um anel âmbar (box-shadow gigante escurece o resto) e mostra um
// balão com título, texto curto e Próximo/Voltar/Pular.
//
// Regras de comportamento (decididas e documentadas):
// - Monta no Dashboard e nas páginas do hub de Configurações (AdminShell,
//   active === "dashboard" | "configuracoes") — nunca em /admin/login nem
//   /admin/selecionar. Abre sozinho só no Dashboard.
// - Abre sozinho apenas quando Admin.tourCompletedAt é nulo (por vínculo).
// - Passos com `zone` vivem em outra página: ao avançar/voltar para um deles,
//   gravamos o passo em sessionStorage (RESUME_KEY) e navegamos — o tour
//   remonta na página de destino e reabre no mesmo passo. Sem timers: o alvo
//   já está no DOM quando o efeito de medição roda.
// - "Pular tour" e "Concluir" PERSISTEM via server action completeTour().
// - Esc fecha SEM persistir: o tour volta no próximo acesso — só uma decisão
//   explícita (pular/concluir) silencia de vez.
// - Alvo invisível (ex.: item do menu dentro do drawer fechado no mobile) →
//   o passo vira cartão centralizado com o mesmo texto, sem quebrar.
// - Nada fica bloqueado: o pano de fundo não captura cliques
//   (pointer-events: none) e dá para pular a qualquer momento.

type TourZone = "dashboard" | "settings";

type TourStep = {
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
const ZONE_PATHS: Record<TourZone, string> = {
  dashboard: "/admin",
  settings: "/admin/configuracoes",
};

// As seções do hub mantêm as rotas de sempre (ver SettingsShell): em qualquer
// uma delas a sub-navegação com os alvos set-* está presente.
const SETTINGS_PATHS = [
  "/admin/usuarios",
  "/admin/personalizacao",
  "/admin/divulgacao",
  "/admin/assinatura",
  "/admin/senha",
];

function inZone(zone: TourZone): boolean {
  const p = window.location.pathname;
  if (zone === "dashboard") return p === "/admin" || p === "/admin/";
  return SETTINGS_PATHS.some((base) => p === base || p.startsWith(`${base}/`));
}

const STEPS: TourStep[] = [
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

// Comunicação com o botão "Rever tour": na própria página do Dashboard basta
// um evento; vindo de outra página, gravamos um flag em sessionStorage e
// navegamos — o tour lê o flag ao montar.
const TOUR_EVENT = "farolseguro:tour";
const RESTART_KEY = "farolseguro-tour-restart";
// Passo a retomar depois de uma navegação no meio do tour (guarda a `key` do
// passo, não o índice — robusto caso a lista mude entre as páginas).
const RESUME_KEY = "farolseguro-tour-resume";

export function TourReplayButton({
  className,
  onActivate,
}: {
  className?: string;
  onActivate?: () => void;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onActivate?.();
        if (window.location.pathname === "/admin") {
          window.dispatchEvent(new Event(TOUR_EVENT));
        } else {
          try {
            sessionStorage.setItem(RESTART_KEY, "1");
          } catch {
            // sessionStorage indisponível: o tour abre só se já estiver no /admin
          }
          router.push("/admin");
        }
      }}
    >
      <span className="ash-tour-ico" aria-hidden="true">
        ?
      </span>
      Rever tour
    </button>
  );
}

type TargetRect = { top: number; left: number; width: number; height: number };

export function AdminTour({
  role,
  autoStart,
}: {
  role: string;
  autoStart: boolean;
}) {
  // GESTOR não enxerga Usuários/Assinatura — os passos somem do total também.
  const steps = STEPS.filter((s) => !s.adminOnly || role === "ADMIN");
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  // null = sem alvo visível → cartão centralizado
  const [rect, setRect] = useState<TargetRect | null>(null);
  const balloonRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();

  const start = useCallback(() => {
    setIdx(0);
    setOpen(true);
  }, []);

  // Vai para o passo `next`. Se o alvo vive em outra página (zone diferente
  // da atual), grava o passo em sessionStorage e navega: o tour remonta no
  // destino e reabre ali (efeito de mount lê RESUME_KEY). O replay começa do
  // zero, então RESTART_KEY tem prioridade sobre RESUME_KEY no mount.
  const goTo = useCallback(
    (next: number) => {
      const dest = steps[next];
      if (!dest) return;
      if (dest.zone && !inZone(dest.zone)) {
        try {
          sessionStorage.setItem(RESUME_KEY, dest.key);
        } catch {
          // Sem sessionStorage o passo não atravessa a navegação: melhor
          // ficar na página e mostrar o cartão central do que sumir no meio.
          setIdx(next);
          return;
        }
        setOpen(false);
        router.push(ZONE_PATHS[dest.zone]);
        return;
      }
      setIdx(next);
    },
    // steps deriva só de STEPS (constante) + role.
    [router, role], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Primeiro acesso (tourCompletedAt nulo), replay pedido em outra página ou
  // retomada de um tour que navegou até aqui no meio dos passos.
  useEffect(() => {
    let replay = false;
    let resumeAt = -1;
    try {
      replay = sessionStorage.getItem(RESTART_KEY) === "1";
      if (replay) sessionStorage.removeItem(RESTART_KEY);
      const resumeKey = sessionStorage.getItem(RESUME_KEY);
      if (resumeKey != null) {
        sessionStorage.removeItem(RESUME_KEY);
        resumeAt = steps.findIndex((s) => s.key === resumeKey);
      }
    } catch {
      // sem sessionStorage, só o autoStart decide
    }
    if (autoStart || replay) {
      start();
      return;
    }
    if (resumeAt >= 0) {
      setIdx(resumeAt);
      setOpen(true);
    }
    // steps deriva só de STEPS (constante) + role.
  }, [autoStart, start, role]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Rever tour" clicado já no Dashboard.
  useEffect(() => {
    window.addEventListener(TOUR_EVENT, start);
    return () => window.removeEventListener(TOUR_EVENT, start);
  }, [start]);

  // Mede o alvo do passo atual e acompanha scroll/resize enquanto aberto.
  useEffect(() => {
    if (!open) return;
    const target = steps[idx]?.target;

    const update = () => {
      if (!target) {
        setRect(null);
        return;
      }
      const el = document.querySelector(`[data-tour="${target}"]`);
      // Sem alvo ou alvo escondido (drawer fechado no mobile) → cartão central.
      if (!el || el.getClientRects().length === 0) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    // Traz o alvo à vista antes de medir. Sem smooth: confiável para medir e
    // já respeita prefers-reduced-motion.
    if (target) {
      const el = document.querySelector(`[data-tour="${target}"]`);
      if (el && el.getClientRects().length > 0) {
        el.scrollIntoView({ block: "center", behavior: "auto" });
      }
    }
    update();

    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
    // steps deriva só de STEPS (constante) + role, já coberto por `role`.
  }, [open, idx, role]); // eslint-disable-line react-hooks/exhaustive-deps

  // Posiciona o balão: à direita de alvo na sidebar; abaixo (ou acima, se não
  // couber) dos blocos da página; sempre dentro da viewport.
  useLayoutEffect(() => {
    const node = balloonRef.current;
    if (!open || !node) return;
    if (!rect) {
      node.style.left = "";
      node.style.top = "";
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const bw = node.offsetWidth;
    const bh = node.offsetHeight;
    const gap = 14;
    let left: number;
    let top: number;
    const sidebarTarget = rect.left + rect.width < 280 && vw > 900;
    if (sidebarTarget && rect.left + rect.width + gap + bw <= vw) {
      left = rect.left + rect.width + gap;
      top = rect.top - 8;
    } else if (rect.top + rect.height + gap + bh <= vh) {
      left = rect.left;
      top = rect.top + rect.height + gap;
    } else {
      left = rect.left;
      top = rect.top - bh - gap;
    }
    left = Math.min(Math.max(left, 12), Math.max(12, vw - bw - 12));
    top = Math.min(Math.max(top, 12), Math.max(12, vh - bh - 12));
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
  }, [open, rect, idx]);

  // Foco no balão a cada passo (leitores de tela anunciam o dialog).
  useEffect(() => {
    if (open) balloonRef.current?.focus();
  }, [open, idx]);

  // Esc fecha SEM marcar como visto — volta no próximo acesso.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Concluir OU pular: persiste a decisão (por vínculo) e fecha.
  const finish = useCallback(() => {
    setOpen(false);
    void completeTour().catch(() => {
      // Falha de rede: sem drama — o tour volta no próximo acesso.
    });
  }, []);

  if (!open || steps.length === 0) return null;
  const step = steps[idx];
  const last = idx === steps.length - 1;

  return (
    <div className="tour no-print">
      {rect ? (
        <div
          className="tour-ring"
          aria-hidden="true"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      ) : (
        <div className="tour-dim" aria-hidden="true" />
      )}
      <div
        ref={balloonRef}
        className={`tour-balloon${rect ? "" : " is-centered"}`}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
      >
        <p className="tour-kicker">
          Passo {idx + 1} de {steps.length}
        </p>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-body" className="tour-body">
          {step.body}
        </p>
        <div className="tour-actions">
          {idx > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              onClick={() => goTo(idx - 1)}
            >
              Voltar
            </button>
          )}
          <button
            type="button"
            className="btn btn-beacon btn-compact"
            onClick={() => (last ? finish() : goTo(idx + 1))}
          >
            {last ? "Concluir" : "Próximo"}
          </button>
          {!last && (
            <button type="button" className="tour-skip" onClick={finish}>
              Pular tour
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
