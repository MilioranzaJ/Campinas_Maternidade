import { TIPOS, rg } from "./constants";
import { stats, type Stat } from "./stats";
import type { Hospital, Tipo } from "./types";

export interface Summary {
  total: number;
  all: Stat;
  S: Record<Tipo, Stat>;
  /** diferença em pontos percentuais de pré-natal curto entre mães pretas e brancas, por tipo */
  gap: Record<Tipo, number>;
  pub: Stat;
  priv: Stat;
}

export function makeSummary(hosp: Hospital[]): Summary {
  const S = {} as Record<Tipo, Stat>, gap = {} as Record<Tipo, number>;
  TIPOS.forEach((t) => {
    S[t] = stats(hosp, (h) => h.tipo === t);
    const pc = (r: string) => stats(hosp, (h, _i, x) => h.tipo === t && rg(x) === r).pctCurto;
    gap[t] = pc("preta") - pc("branca");
  });
  const all = stats(hosp, () => true);
  return {
    total: all.n, all, S, gap,
    pub: stats(hosp, (h) => h.tipo === "A"),
    priv: stats(hosp, (h) => h.tipo !== "A"),
  };
}
