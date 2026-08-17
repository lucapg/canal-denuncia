// Marco legal da NR-1 (riscos psicossociais) na landing: antes da data de
// vigência, contagem regressiva ("Faltam N dias"); a partir dela, "em vigor"
// com a data por extenso. A data vem de brand.ts (fonte única).

import { NR1_ENFORCEMENT_DATE } from "./brand";
import { fmtDataExtenso } from "./formato";

export type Nr1Status = {
  inForce: boolean;
  dateLabel: string;
  lead: string;
  detail: string;
};

export function nr1Status(now: number = Date.now()): Nr1Status {
  const day = 1000 * 60 * 60 * 24;
  const diffDays = Math.round((now - NR1_ENFORCEMENT_DATE.getTime()) / day);
  const dateLabel = fmtDataExtenso(NR1_ENFORCEMENT_DATE);
  if (diffDays >= 0) {
    return {
      inForce: true,
      dateLabel,
      lead: "Fiscalização da NR-1 (riscos psicossociais) em vigor",
      detail: `A fiscalização dos riscos psicossociais começou em ${dateLabel}.`,
    };
  }
  return {
    inForce: false,
    dateLabel,
    lead: `Faltam ${Math.abs(diffDays)} dias`,
    detail: `A fiscalização da NR-1 começa em ${dateLabel}.`,
  };
}
