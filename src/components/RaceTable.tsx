import { TIPOS, TNOME, f1, rg } from "../lib/constants";
import { stats } from "../lib/stats";
import type { Hospital, RacaGrupo } from "../lib/types";

const ROWS: [RacaGrupo, string][] = [["preta", "Pretas"], ["parda", "Pardas"], ["branca", "Brancas"]];

/** % com menos de 7 consultas por tipo de hospital e cor da mãe. */
export function RaceTable({ hosp }: { hosp: Hospital[] }) {
  return (
    <section className="tabela on" aria-label="Pré-natal curto por tipo de hospital e cor">
      <h3>Menos de 7 consultas, por tipo de hospital e cor da mãe</h3>
      <p className="sub">De cada 100 mães com número de consultas informado. A escala vai de 0 a 30.</p>
      {TIPOS.map((t) => (
        <div className="trow" key={t}>
          <div className="nome"><b style={{ color: `var(--t-${t})` }}>{t}</b> {TNOME[t]}</div>
          <div className="bars">
            {ROWS.map(([r, lab]) => {
              const v = stats(hosp, (h, _i, x) => h.tipo === t && rg(x) === r).pctCurto;
              return (
                <div className="bar" key={r}>
                  <span>{lab}</span>
                  <div className="tr"><span style={{ width: `${Math.min(100, (v / 30) * 100)}%`, background: `var(--c-${r})` }} /></div>
                  <span className="v">{f1(v)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
