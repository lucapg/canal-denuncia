import { BRAND } from "@/lib/brand";

// Roteiro da demonstração guiada de /demo: os cinco passos e todos os dados de
// exemplo que os painéis mostram.
//
// Dados fixos (canned) — nada é gerado em tempo de execução. Timestamps são
// rótulos fixos ("Hoje, 09:14"), nunca Date.now()/Math.random: a página é
// estática e tem de renderizar igual no servidor e no navegador.

// Contato: mesmo mailto usado na landing (src/app/page.tsx).
export const CONTACT = `mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(
  `Quero conhecer o ${BRAND.name}`,
)}`;

export const PROTOCOL = "FAROL-7K2X-9QMP";
// Mesmo formato da senha real (src/lib/protocol.ts): 3 palavras + 2 dígitos.
export const SENHA = "brisa-farol-porto-42";
export const CATEGORIA = "Assédio moral";
export const DESCRICAO =
  "Meu supervisor faz comentários humilhantes na frente da equipe e me passa tarefas fora do meu cargo como punição. Já se repetiu várias vezes nas últimas semanas.";
export const ADMIN = "Administrador Demo";

export const RECEBIDA_EM = "Hoje, 09:14";
export const ANALISE_EM = "Hoje, 09:32";
export const NOTA_EM = "Hoje, 09:33";
export const RESPOSTA_EM = "Hoje, 10:05";
export const REPLY_EM = "Hoje, 14:20";
export const CONCLUIDA_EM = "Hoje, 16:48";

export const MSG_COMITE =
  "Recebemos sua denúncia e já iniciamos a apuração. Obrigado pelo relato.";
export const MSG_DENUNCIANTE =
  "Obrigado. Fico à disposição para prestar mais detalhes se precisarem.";
export const NOTA_INTERNA = "Encaminhado ao comitê de ética para apuração.";
export const ANEXO_NOME = "comprovante-conversa.png";
export const ANEXO_INFO = "180 KB · disponível por 1 ano";
export const PRIORIDADE_EM = "Hoje, 09:35";

type ActiveSide = "left" | "right" | "both";

export const STEPS: {
  title: string;
  legend: string;
  active: ActiveSide;
}[] = [
  {
    title: "Relato",
    active: "left",
    legend:
      "Não coletamos IP, navegador nem localização. Quem relata pode ficar anônimo — e continua anônimo do começo ao fim.",
  },
  {
    title: "Protocolo e senha",
    active: "both",
    legend:
      "O protocolo e a senha são a chave do caso. Com eles, a pessoa acompanha e conversa com a empresa sem nunca se identificar.",
  },
  {
    title: "Em análise",
    active: "right",
    legend:
      "O comitê abre o caso, define a prioridade e cada ação fica registrada. Casos parados ganham alerta de prazo automaticamente.",
  },
  {
    title: "Resposta",
    active: "both",
    legend:
      "Canal de mão dupla: o comitê responde pelo chat do caso e a pessoa responde de volta, sempre anônima.",
  },
  {
    title: "Conclusão e auditoria",
    active: "right",
    legend:
      "A trilha de auditoria registra quem fez o quê, e quando — é o que você apresenta à fiscalização para demonstrar como o relato foi tratado.",
  },
];

export const TOTAL = STEPS.length;

// Status da denúncia em cada passo (1-indexado). Passo 1 ainda não existe caso.
export function statusForStep(step: number): string | null {
  if (step >= 5) return "CONCLUIDA";
  if (step >= 3) return "EM_ANALISE";
  if (step >= 2) return "RECEBIDA";
  return null;
}
