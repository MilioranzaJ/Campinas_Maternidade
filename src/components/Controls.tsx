import { PLAB, PS, RGRUPOS, RLAB, TIPOS, TNOME } from "../lib/constants";
import type { ColorBy } from "../lib/colors";
import type { GroupBy } from "../lib/layout";
import type { Consulta, RacaGrupo, Tipo } from "../lib/types";

export interface Filters {
  group: GroupBy; color: ColorBy;
  tipos: Set<Tipo>; racas: Set<RacaGrupo>; ps: Set<Consulta>; hosp: Set<number>;
  hide: boolean;
}

interface Opt<T> { v: T; label: string; dot?: string }

function Seg<T extends string>({ label, opts, isOn, onPick, filter }: {
  label: string; opts: Opt<T>[]; isOn: (v: T) => boolean; onPick: (v: T) => void; filter?: boolean;
}) {
  return (
    <div className="ctl">
      <span className="lab">{label}</span>
      <div className="seg" role="group" aria-label={label}>
        {opts.map((o) => (
          <button key={o.v} type="button" className={`opt${filter && !isOn(o.v) ? " off" : ""}`} aria-pressed={isOn(o.v)} onClick={() => onPick(o.v)}>
            {o.dot && <i style={{ background: o.dot }} />}{o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Se tudo estava ligado, isola o item; senão alterna (e volta a ligar tudo se esvaziar). */
export function toggle<T>(set: Set<T>, all: T[], v: T): Set<T> {
  if (set.size === all.length) return new Set([v]);
  const n = new Set(set);
  if (n.has(v)) { n.delete(v); return n.size ? n : new Set(all); }
  n.add(v);
  return n;
}

interface Props { f: Filters; set: (p: Partial<Filters>) => void; reset: () => void }

export function Controls({ f, set, reset }: Props) {
  return (
    <div className="controls">
      <Seg<GroupBy> label="Separar por" isOn={(v) => f.group === v} onPick={(v) => set({ group: v })}
        opts={[{ v: "none", label: "Nada (todos juntos)" }, { v: "tipo", label: "Tipo de hospital" }, { v: "hosp", label: "Hospital" }, { v: "cor", label: "Cor da mãe" }, { v: "consultas", label: "Consultas" }]} />
      <Seg<ColorBy> label="Pintar por" isOn={(v) => f.color === v} onPick={(v) => set({ color: v })}
        opts={[{ v: "none", label: "Sem cor" }, { v: "tipo", label: "Tipo de hospital" }, { v: "cor", label: "Cor da mãe" }, { v: "consultas", label: "Consultas" }]} />
      <Seg<Tipo> label="Tipo de hospital" filter isOn={(v) => f.tipos.has(v)} onPick={(v) => set({ tipos: toggle(f.tipos, TIPOS, v) })}
        opts={TIPOS.map((t) => ({ v: t, label: `${t} · ${TNOME[t].split(",")[0]}`, dot: `var(--t-${t})` }))} />
      <Seg<RacaGrupo> label="Cor da mãe" filter isOn={(v) => f.racas.has(v)} onPick={(v) => set({ racas: toggle(f.racas, RGRUPOS, v) })}
        opts={RGRUPOS.map((r) => ({ v: r, label: RLAB[r], dot: `var(--c-${r})` }))} />
      <Seg<Consulta> label="Pré-natal" filter isOn={(v) => f.ps.has(v)} onPick={(v) => set({ ps: toggle(f.ps, PS, v) })}
        opts={PS.map((p) => ({ v: p, label: PLAB[p], dot: p === "curto" ? "var(--c-curto)" : `var(--dot-${p})` }))} />
      <div className="ctl">
        <span className="lab">Opções</span>
        <label className="chk">
          <input type="checkbox" checked={f.hide} onChange={(e) => set({ hide: e.target.checked })} /> Esconder o que não está selecionado
        </label>
        <button className="opt" type="button" onClick={reset}>Limpar filtros</button>
      </div>
    </div>
  );
}
