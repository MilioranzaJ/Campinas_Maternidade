import { ORDER_P, ORDER_R, PLAB, RGRUPOS, RLAB, TIPOS, TSHORT, rg } from "./constants";
import { colorOf, type ColorBy, type Palette, type RGB } from "./colors";
import { stats, type Pred, type Stat } from "./stats";
import type { Consulta, Dot, Hospital, Raca, RacaGrupo, Tipo } from "./types";

export type GroupBy = "none" | "binario" | "tipo" | "hosp" | "cor" | "consultas";
export type Key = string | number;
export const HEAD = 50; // altura reservada para o título de cada grupo

export interface GroupDef { key: Key; label: string; tipo?: Tipo; pred: Pred }
export interface Head { key: Key; x: number; y: number; w: number; lines: string[]; color?: RGB; active: boolean }
export interface Bar { x: number; y0: number; y1: number; g: RacaGrupo }
export interface Target {
  pos: ([number, number] | null)[]; // null = ponto escondido (fica onde estava)
  col: RGB[];
  al: number[];
  heads: Head[];
  bars: Bar[];
  height: number;
  s: number; // lado da célula de cada ponto
  headH: number; // altura reservada para o título de cada grupo
  hs: number; // escala do texto dos títulos
}

export interface LayoutOpts {
  group: GroupBy;
  color: ColorBy;
  hide: boolean;
  selected: (d: Dot) => boolean;
  bandBy?: boolean; // quebra de linha a cada cor de mãe dentro do grupo
  bars?: boolean; // desenha a faixa lateral com a cor da mãe
  headLines: (stat: Stat, def: GroupDef) => string[];
  headActive: (key: Key) => boolean;
  cell?: number; // lado da célula (padrão: proporcional à largura)
  poolCols?: number; // colunas quando todos os pontos ficam juntos
  headScale?: number; // escala do texto dos títulos
}

export function groupDefs(group: GroupBy, hosp: Hospital[]): GroupDef[] {
  if (group === "none") return [{ key: "all", label: "", pred: () => true }];
  if (group === "binario")
    return [
      { key: "pub", label: "Público", pred: (h: Hospital) => h.tipo === "A" },
      { key: "priv", label: "Privado", pred: (h: Hospital) => h.tipo !== "A" },
    ];
  if (group === "tipo")
    return TIPOS.map((t) => ({ key: t, label: `${t} · ${TSHORT[t]}`, pred: (h: Hospital) => h.tipo === t }));
  if (group === "hosp") {
    const order = hosp
      .map((_, i) => i)
      .sort((a, b) => TIPOS.indexOf(hosp[a].tipo) - TIPOS.indexOf(hosp[b].tipo) || size(hosp[b]) - size(hosp[a]));
    return order.map((i) => ({ key: i, label: hosp[i].curto, tipo: hosp[i].tipo, pred: (_h: Hospital, hi: number) => hi === i }));
  }
  if (group === "cor")
    return RGRUPOS.map((r) => ({ key: r, label: RLAB[r], pred: (_h: Hospital, _i: number, x: Raca) => rg(x) === r }));
  return (["curto", "ok", "ign"] as const).map((p) => ({
    key: p, label: PLAB[p], pred: (_h: Hospital, _i: number, _r: Raca, x: Consulta) => x === p,
  }));
}
const size = (h: Hospital) => Object.values(h.c).reduce((a, c) => a + c.curto + c.ok + c.ign, 0);

export function groupKey(group: GroupBy, d: Dot): Key {
  return group === "none" ? "all" : group === "binario" ? (d.tipo === "A" ? "pub" : "priv") : group === "tipo" ? d.tipo : group === "hosp" ? d.hi : group === "cor" ? d.rg : d.p;
}

/** Distribui os blocos (um por grupo) em linhas, como texto que quebra. */
export function buildTarget(W: number, dots: Dot[], hosp: Hospital[], o: LayoutOpts, P: Palette): Target {
  const PAD = 12, GAPX = 22, GAPY = 20;
  const s = o.cell ?? Math.max(4, Math.min(8, W / 120));
  const hs = o.headScale ?? 1, headH = Math.round(HEAD * hs);
  const maxCols = Math.floor((W - 2 * PAD) / s);
  const none = o.group === "none";
  const hh = none ? 4 : headH;
  const defs = groupDefs(o.group, hosp);
  const rank = new Map(groupDefs("hosp", hosp).map((g, k) => [g.key, k]));
  const buckets = new Map<Key, Dot[]>(defs.map((g) => [g.key, []]));
  dots.forEach((d) => { if (!o.hide || o.selected(d)) buckets.get(groupKey(o.group, d))!.push(d); });

  const cOrder = (d: Dot) =>
    o.color === "tipo" ? TIPOS.indexOf(d.tipo) : o.color === "cor" ? ORDER_R[d.rg] : o.color === "consultas" ? ORDER_P[d.p] : 0;

  const pos: Target["pos"] = new Array(dots.length).fill(null);
  const heads: Head[] = [], bars: Bar[] = [];
  let x = PAD, y = none ? 8 : 6, rowH = 0;

  defs.forEach((g) => {
    const arr = buckets.get(g.key)!;
    if (!arr.length) return;
    arr.sort(o.bandBy
      ? (a, b) => ORDER_R[a.rg] - ORDER_R[b.rg] || ORDER_P[a.p] - ORDER_P[b.p] || rank.get(a.hi)! - rank.get(b.hi)!
      : (a, b) => cOrder(a) - cOrder(b) || rank.get(a.hi)! - rank.get(b.hi)! || ORDER_R[a.rg] - ORDER_R[b.rg] || ORDER_P[a.p] - ORDER_P[b.p]);
    const cols = none ? Math.min(maxCols, o.poolCols ?? maxCols) : Math.min(maxCols, Math.max(6, Math.ceil(Math.sqrt(arr.length * 1.7))));
    const bw = Math.max(cols * s, none ? 0 : Math.round(112 * hs));
    const bandRows: { g: RacaGrupo; r0: number; r1: number }[] = [];
    // primeiro mede quantas linhas o bloco ocupa para decidir a quebra de linha da página
    let r = 0, c = 0, prev: RacaGrupo | null = null, start = 0;
    const cell: [number, number][] = [];
    arr.forEach((d) => {
      if (o.bandBy) {
        if (prev !== null && d.rg !== prev) {
          bandRows.push({ g: prev, r0: start, r1: r + (c > 0 ? 0 : -1) });
          if (c > 0) { r++; c = 0; }
          start = r;
        }
        prev = d.rg;
      }
      cell.push([c, r]);
      c++; if (c === cols) { c = 0; r++; }
    });
    if (o.bandBy && prev !== null) bandRows.push({ g: prev, r0: start, r1: r + (c > 0 ? 0 : -1) });
    const rows = r + (c > 0 ? 1 : 0), bh = hh + rows * s;
    if (x > PAD && x + bw > W - PAD) { x = PAD; y += rowH + GAPY; rowH = 0; }
    arr.forEach((d, k) => (pos[d.i] = [x + cell[k][0] * s + s / 2, y + hh + cell[k][1] * s + s / 2]));
    if (o.bars) bandRows.forEach((b) => bars.push({ x: x - 6, y0: y + hh + b.r0 * s, y1: y + hh + (b.r1 + 1) * s, g: b.g }));
    if (!none) {
      const st = stats(hosp, g.pred);
      heads.push({
        key: g.key, x, y, w: bw, lines: [g.label, ...o.headLines(st, g)],
        color: g.tipo ? P[g.tipo] : undefined, active: o.headActive(g.key),
      });
    }
    x += bw + GAPX; rowH = Math.max(rowH, bh);
  });

  return {
    pos,
    col: dots.map((d) => colorOf(d, o.color, P)),
    al: dots.map((d) => (o.selected(d) ? 1 : o.hide ? 0 : 0.12)),
    heads, bars, s, headH, hs,
    height: Math.round(y + rowH + 14),
  };
}
