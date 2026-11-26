import type { Consulta, Raca, RacaGrupo, Tipo } from "./types";

export const TIPOS: Tipo[] = ["A", "B", "C", "D"];
export const TNOME: Record<Tipo, string> = {
  A: "Público",
  B: "Sem fins lucrativos, com SUS",
  C: "Sem fins lucrativos, sem SUS",
  D: "Empresarial, sem SUS",
};
export const TSHORT: Record<Tipo, string> = {
  A: "Público",
  B: "S/ fins, com SUS",
  C: "S/ fins, sem SUS",
  D: "Empresarial",
};
export const RACES: Raca[] = ["preta", "parda", "branca", "outra", "sem"];
export const RGRUPOS: RacaGrupo[] = ["preta", "parda", "branca", "outra"];
export const RLAB: Record<RacaGrupo, string> = {
  preta: "Pretas",
  parda: "Pardas",
  branca: "Brancas",
  outra: "Outra ou sem informação",
};
export const RNOME: Record<RacaGrupo, string> = {
  preta: "mãe preta",
  parda: "mãe parda",
  branca: "mãe branca",
  outra: "mãe de outra cor ou sem informação",
};
export const PS: Consulta[] = ["curto", "ok", "ign"];
export const PLAB: Record<Consulta, string> = {
  curto: "Menos de 7 consultas",
  ok: "7 consultas ou mais",
  ign: "Sem informação",
};
export const ORDER_R: Record<RacaGrupo, number> = { preta: 0, parda: 1, branca: 2, outra: 3 };
export const ORDER_P: Record<Consulta, number> = { curto: 0, ok: 1, ign: 2 };

export const rg = (r: Raca): RacaGrupo => (r === "sem" ? "outra" : r);
export const fmt = (n: number) => Math.round(n).toLocaleString("pt-BR");
export const pct = (x: number) => Math.round(x);
export const f1 = (x: number) => (isNaN(x) ? "–" : x.toFixed(1).replace(".", ","));
