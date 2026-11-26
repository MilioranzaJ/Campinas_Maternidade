import { useMemo, useState } from "react";
import { Controls, toggle, type Filters } from "../components/Controls";
import { DotCanvas } from "../components/DotCanvas";
import { Legend } from "../components/Legend";
import { StatCards } from "../components/StatCards";
import { PLAB, PS, RGRUPOS, RNOME, TIPOS, fmt, pct, rg } from "../lib/constants";
import { buildTarget, type Key } from "../lib/layout";
import { stats } from "../lib/stats";
import type { Dot, Hospital } from "../lib/types";

const fresh = (hosp: Hospital[]): Filters => ({
  group: "none", color: "cor", tipos: new Set(TIPOS), racas: new Set(RGRUPOS), ps: new Set(PS),
  hosp: new Set(hosp.map((_, i) => i)), hide: false,
});

export function Explorador({ hosp, dots }: { hosp: Hospital[]; dots: Dot[] }) {
  const [f, setF] = useState<Filters>(() => fresh(hosp));
  const set = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }));
  const reset = () => setF((x) => ({ ...fresh(hosp), group: x.group, color: x.color }));

  const PRESETS: [string, () => Filters][] = [
    ["Todos juntos", () => ({ ...fresh(hosp), color: "none" })],
    ["Quem pare onde?", () => ({ ...fresh(hosp), group: "tipo", color: "cor" })],
    ["Pré-natal por tipo de hospital", () => ({ ...fresh(hosp), group: "tipo", color: "consultas" })],
    ["Hospital por hospital", () => ({ ...fresh(hosp), group: "hosp", color: "consultas" })],
    ["Só mães pretas", () => ({ ...fresh(hosp), group: "tipo", color: "consultas", racas: new Set(["preta"]), hide: true })],
    ["Só mães brancas", () => ({ ...fresh(hosp), group: "tipo", color: "consultas", racas: new Set(["branca"]), hide: true })],
    ["Só pré-natal curto", () => ({ ...fresh(hosp), group: "tipo", color: "cor", ps: new Set(["curto"]), hide: true })],
  ];

  const selected = useMemo(
    () => (d: Dot) => f.tipos.has(d.tipo) && f.hosp.has(d.hi) && f.racas.has(d.rg) && f.ps.has(d.p),
    [f.tipos, f.hosp, f.racas, f.ps],
  );
  const active = f.tipos.size < 4 || f.hosp.size < hosp.length || f.racas.size < 4 || f.ps.size < 3;
  const all = useMemo(() => stats(hosp, () => true), [hosp]);
  const sel = useMemo(
    () => stats(hosp, (h, hi, r, p) => f.tipos.has(h.tipo) && f.hosp.has(hi) && f.racas.has(rg(r)) && f.ps.has(p)),
    [hosp, f.tipos, f.hosp, f.racas, f.ps],
  );

  const headActive = (key: Key) =>
    !active ||
    (f.group === "tipo" ? f.tipos.has(key as never) : f.group === "hosp" ? f.hosp.has(key as number) : f.group === "cor" ? f.racas.has(key as never) : f.group === "consultas" ? f.ps.has(key as never) : true);

  const compute = useMemo(
    () => (W: number, P: Parameters<typeof buildTarget>[4]) =>
      buildTarget(W, dots, hosp, {
        group: f.group, color: f.color, hide: f.hide, selected,
        headLines: (s, def) => (f.group === "consultas" ? [`${fmt(s.n)} partos`] : [`${fmt(s.n)} partos`, `${isNaN(s.pctCurto) ? "–" : pct(s.pctCurto)}% curto`]),
        headActive,
      }, P),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dots, hosp, f, selected],
  );

  const onHead = (key: Key) => {
    if (f.group === "tipo") set({ tipos: f.tipos.size === 1 && f.tipos.has(key as never) ? new Set(TIPOS) : new Set([key as never]) });
    else if (f.group === "hosp") set({ hosp: f.hosp.size === 1 && f.hosp.has(key as number) ? new Set(hosp.map((_, i) => i)) : new Set([key as number]) });
    else if (f.group === "cor") set({ racas: f.racas.size === 1 && f.racas.has(key as never) ? new Set(RGRUPOS) : new Set([key as never]) });
    else if (f.group === "consultas") set({ ps: f.ps.size === 1 && f.ps.has(key as never) ? new Set(PS) : new Set([key as never]) });
  };
  void toggle;

  return (
    <>
      <div className="presets" role="group" aria-label="Atalhos">
        {PRESETS.map(([label, make]) => (
          <button key={label} type="button" className="opt" onClick={() => setF(make())}>{label}</button>
        ))}
      </div>
      <section className="stage" aria-label="Visualização dos partos">
        <DotCanvas
          dots={dots} compute={compute} onHeadClick={onHead}
          label="Pontos que representam os partos nos 10 maiores hospitais de Campinas, reorganizados conforme os controles."
          tooltip={(d) => (
            <>
              <b>{hosp[d.hi].nome}</b><br />{RNOME[d.rg]}, {PLAB[d.p].toLowerCase()}<br />
              <span style={{ opacity: 0.7 }}>1 ponto ≈ 100 partos</span>
            </>
          )}
        />
        <Legend color={f.color} />
      </section>
      <Controls f={f} set={set} reset={reset} />
      <StatCards sel={sel} all={all} active={active} />
    </>
  );
}
