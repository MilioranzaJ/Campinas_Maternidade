import type { ColorBy, Palette } from "../lib/colors";
import { fmt, pct } from "../lib/constants";
import { buildTarget, type GroupBy, type Target } from "../lib/layout";
import type { Summary } from "../lib/summary";
import type { Dot, Hospital } from "../lib/types";

/** O que o campo de pontos mostra enquanto um passo está na tela. */
export interface Visual {
  group: GroupBy;
  color: ColorBy;
  bandBy?: boolean;
  bars?: boolean;
  head?: "share" | "neg" | "curto" | "partos" | "none";
}

export function makeCompute(v: Visual, dots: Dot[], hosp: Hospital[], sum: Summary) {
  return (W: number, P: Palette): Target => {
    const cell = Math.max(4.5, Math.min(11, W / (v.group === "none" ? 64 : 80)));
    return buildTarget(W, dots, hosp, {
      group: v.group, color: v.color, hide: false, selected: () => true,
      bandBy: v.bandBy, bars: v.bars, cell, headScale: 1.2,
      poolCols: Math.ceil(Math.sqrt(dots.length * 1.5)),
      headLines: (s) => {
        if (v.head === "share") return [`${pct((100 * s.n) / sum.total)}% dos partos`];
        if (v.head === "neg") return [`${pct(s.pctNeg)}% pretas ou pardas`];
        if (v.head === "curto") return [`${pct(s.pctCurto)}% com <7 consultas`];
        if (v.head === "partos") return [`${fmt(s.n)} partos`];
        return [];
      },
      headActive: () => true,
    }, P);
  };
}
