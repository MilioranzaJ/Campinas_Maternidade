import { PS, RACES, rg } from "./constants";
import type { Dot, Hospital } from "./types";

/** 1 ponto ≈ 100 partos; o arredondamento é compensado dentro de cada hospital. */
export function buildDots(hosp: Hospital[]): Dot[] {
  const dots: Dot[] = [];
  hosp.forEach((h, hi) => {
    let carry = 0;
    RACES.forEach((r) =>
      PS.forEach((p) => {
        const exact = h.c[r][p] / 100 + carry;
        const k = Math.round(exact);
        carry = exact - k;
        for (let i = 0; i < k; i++) dots.push({ i: dots.length, hi, tipo: h.tipo, race: r, rg: rg(r), p });
      }),
    );
  });
  return dots;
}
