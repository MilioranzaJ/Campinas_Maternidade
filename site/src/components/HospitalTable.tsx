import { f1, fmt } from "../lib/constants";
import { stats } from "../lib/stats";
import type { Hospital } from "../lib/types";

export function HospitalTable({ hosp }: { hosp: Hospital[] }) {
  return (
    <details>
      <summary>Dados de cada hospital</summary>
      <table>
        <thead>
          <tr><th>Hospital</th><th>CNES</th><th>Tipo</th><th>Partos</th><th>Pretas ou pardas</th><th>Menos de 7 consultas</th></tr>
        </thead>
        <tbody>
          {hosp.map((h, hi) => {
            const S = stats(hosp, (_h, i) => i === hi);
            return (
              <tr key={h.cnes}>
                <td>{h.nome}</td><td>{h.cnes}</td><td>{h.tipo}</td>
                <td>{fmt(S.n)}</td><td>{f1(S.pctNeg)}%</td><td>{f1(S.pctCurto)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}
