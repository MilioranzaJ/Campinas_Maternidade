import { f1, fmt } from "../lib/constants";
import type { Stat } from "../lib/stats";

interface Props { sel: Stat; all: Stat; active: boolean }

function Card({ k, big, cmp }: { k: string; big: string; cmp: React.ReactNode }) {
  return <div className="card"><p className="k">{k}</p><p className="big">{big}</p><p className="cmp">{cmp}</p></div>;
}

export function StatCards({ sel, all, active }: Props) {
  const share = (100 * sel.n) / all.n;
  return (
    <>
      <section className="panel" aria-live="polite">
        <Card k="Partos selecionados" big={fmt(sel.n)} cmp={<><b>{share >= 10 ? Math.round(share) : f1(share)}%</b> dos {fmt(all.n)} partos</>} />
        <Card k="Mães pretas ou pardas" big={isNaN(sel.pctNeg) ? "–" : `${f1(sel.pctNeg)}%`} cmp={<>em Campinas, no total: <b>{f1(all.pctNeg)}%</b></>} />
        <Card k="Menos de 7 consultas" big={isNaN(sel.pctCurto) ? "–" : `${f1(sel.pctCurto)}%`} cmp={<>em Campinas, no total: <b>{f1(all.pctCurto)}%</b></>} />
      </section>
      <p className="msg">
        {sel.n === 0
          ? "Nenhum parto com essa combinação. Limpe os filtros para voltar."
          : active
            ? "Os cartões consideram só o que está em destaque no gráfico. Percentuais de pré-natal ignoram partos sem número de consultas informado."
            : "Nenhum filtro ativo: os cartões mostram Campinas inteira."}
      </p>
    </>
  );
}
