import { PS, RACES } from "./constants";
import type { Consulta, Hospital, Raca } from "./types";

export interface Stat {
  n: number; // partos
  pctNeg: number; // % de mães pretas ou pardas (entre as com cor informada)
  pctCurto: number; // % com menos de 7 consultas (entre as com consultas informadas)
}
export type Pred = (h: Hospital, hi: number, r: Raca, p: Consulta) => boolean;

/** Estatísticas exatas (a partir das contagens, não dos pontos arredondados). */
export function stats(hosp: Hospital[], pred: Pred): Stat {
  let n = 0, conh = 0, neg = 0, cu = 0, ok = 0;
  hosp.forEach((h, hi) =>
    RACES.forEach((r) =>
      PS.forEach((p) => {
        if (!pred(h, hi, r, p)) return;
        const v = h.c[r][p];
        n += v;
        if (r !== "sem") {
          conh += v;
          if (r === "preta" || r === "parda") neg += v;
        }
        if (p === "curto") cu += v;
        if (p === "ok") ok += v;
      }),
    ),
  );
  return { n, pctNeg: conh ? (100 * neg) / conh : NaN, pctCurto: cu + ok ? (100 * cu) / (cu + ok) : NaN };
}
