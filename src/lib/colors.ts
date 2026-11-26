import type { Dot } from "./types";

export type RGB = [number, number, number];
export type ColorBy = "none" | "tipo" | "cor" | "consultas";

export interface Palette {
  neutral: RGB; ok: RGB; ign: RGB; curto: RGB;
  preta: RGB; parda: RGB; branca: RGB; outra: RGB;
  A: RGB; B: RGB; C: RGB; D: RGB;
  ink: string; muted: string; line: string; display: string; body: string;
}

const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function hex(h: string): RGB {
  const s = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
}

/** Lê as cores das variáveis CSS (assim o tema claro/escuro vale também no canvas). */
export function palette(): Palette {
  const g = (n: string) => hex(css(n));
  return {
    neutral: g("--dot-neutral"), ok: g("--dot-ok"), ign: g("--dot-ign"), curto: g("--c-curto"),
    preta: g("--c-preta"), parda: g("--c-parda"), branca: g("--c-branca"), outra: g("--c-outra"),
    A: g("--t-A"), B: g("--t-B"), C: g("--t-C"), D: g("--t-D"),
    ink: css("--ink"), muted: css("--muted"), line: css("--line"),
    display: css("--display"), body: getComputedStyle(document.body).fontFamily,
  };
}

export function colorOf(d: Dot, by: ColorBy, P: Palette): RGB {
  if (by === "none") return P.neutral;
  if (by === "tipo") return P[d.tipo];
  if (by === "cor") return P[d.rg];
  return d.p === "curto" ? P.curto : d.p === "ok" ? P.ok : P.ign;
}
