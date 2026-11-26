import { useCallback, useEffect, useMemo, useState } from "react";
import { DotCanvas } from "../components/DotCanvas";
import { Legend } from "../components/Legend";
import { RaceTable } from "../components/RaceTable";
import { PLAB, RNOME, TIPOS, f1, fmt, pct, rg } from "../lib/constants";
import { buildTarget, type GroupBy } from "../lib/layout";
import { stats, type Stat } from "../lib/stats";
import type { ColorBy } from "../lib/colors";
import type { Dot, Hospital, Tipo } from "../lib/types";

interface Ctx { S: Record<Tipo, Stat>; total: number; gap: Record<Tipo, number> }
interface Step {
  title: string; text: string; nota?: string;
  group: GroupBy; color: ColorBy; bandBy?: boolean; bars?: boolean; table?: boolean;
  head?: (t: Tipo, c: Ctx) => string[];
}

function makeCtx(hosp: Hospital[]): Ctx {
  const S = {} as Record<Tipo, Stat>, gap = {} as Record<Tipo, number>;
  TIPOS.forEach((t) => {
    S[t] = stats(hosp, (h) => h.tipo === t);
    const pc = (r: string) => stats(hosp, (h, _i, x) => h.tipo === t && rg(x) === r).pctCurto;
    gap[t] = pc("preta") - pc("branca"); // diferença em pontos percentuais
  });
  return { S, gap, total: stats(hosp, () => true).n };
}

function makeSteps(c: Ctx): Step[] {
  const share = (t: Tipo) => (100 * c.S[t].n) / c.total;
  const outros = ["A", "B", "C"].map((t) => pct(c.S[t as Tipo].pctNeg));
  const gaps = (["B", "C", "D"] as Tipo[]).map((t) => c.gap[t]);
  return [
    {
      title: `${fmt(c.total)} partos em dez anos`,
      text: `Entre 2016 e 2025, ${fmt(c.total)} bebês nasceram nos 10 maiores hospitais e maternidades de Campinas. Cada ponto aqui representa 100 partos.`,
      nota: "Use Próximo ou as setas do teclado para avançar.",
      group: "none", color: "none",
    },
    {
      title: "Os hospitais não são iguais",
      text: `${pct(share("B"))} em cada 100 partos acontecem em hospitais sem fins lucrativos que atendem SUS (B) e ${pct(share("D"))} em cada 100, em hospitais empresariais que não atendem SUS (D). Os hospitais públicos da Unicamp (A) ficam com ${pct(share("A"))} em cada 100.`,
      group: "tipo", color: "tipo",
      head: (t, x) => [`${pct(share(t))}% dos partos`],
    },
    {
      title: "Cada tipo atende um público diferente",
      text: `Nos hospitais empresariais, ${pct(c.S.D.pctNeg)} em cada 100 mães são pretas ou pardas. Nos outros três tipos, entre ${Math.min(...outros)} e ${Math.max(...outros)}.`,
      nota: "Em cada bloco, as faixas de cor mostram a proporção de cada grupo.",
      group: "tipo", color: "cor", bandBy: true,
      head: (t) => [`${pct(c.S[t].pctNeg)}% pretas ou pardas`],
    },
    {
      title: "O pré-natal acompanha essa divisão",
      text: `Entre as mães com consultas informadas, ${pct(c.S.D.pctCurto)} em cada 100 fizeram menos de 7 consultas nos hospitais empresariais. Nos hospitais públicos, foram ${pct(c.S.A.pctCurto)}.`,
      nota: "O Ministério da Saúde recomenda no mínimo 6 consultas de pré-natal; aqui contamos como curto o que ficou abaixo de 7.",
      group: "tipo", color: "consultas",
      head: (t) => [`${pct(c.S[t].pctCurto)}% c/ <7 consultas`],
    },
    {
      title: "Dentro do mesmo hospital, a cor ainda pesa",
      text: `Comparando mães no mesmo tipo de hospital, a diferença por cor é menor, mas aparece. Nos tipos B, C e D, mães pretas têm de ${Math.round(Math.min(...gaps))} a ${Math.round(Math.max(...gaps))} pontos percentuais mais pré-natal curto do que mães brancas. Nos hospitais públicos (A), é de ${f1(c.gap.A)} ponto.`,
      nota: "A faixa colorida à esquerda de cada grupo indica a cor da mãe, na mesma ordem da legenda de cores.",
      group: "tipo", color: "consultas", bandBy: true, bars: true, table: true,
      head: (t) => [`${pct(c.S[t].pctCurto)}% c/ <7 consultas`],
    },
    {
      title: "A maior diferença está no tipo de hospital",
      text: `Entre os hospitais públicos e os empresariais há cerca de ${Math.round(c.S.A.pctCurto - c.S.D.pctCurto)} pontos percentuais de diferença no pré-natal curto. Entre mães pretas e brancas dentro do mesmo tipo, a diferença é de ${Math.round(Math.min(...gaps))} a ${Math.round(Math.max(...gaps))}. Como cada tipo de hospital atende públicos de cores diferentes, a cor da mãe e o hospital em que ela pare aparecem juntos nos dados.`,
      nota: "Os dados descrevem onde cada grupo pare. Eles não provam que o hospital causa o pré-natal curto.",
      group: "tipo", color: "consultas", bandBy: true, bars: true, table: true,
      head: (t) => [`${pct(c.S[t].pctCurto)}% c/ <7 consultas`],
    },
  ];
}

interface Props { hosp: Hospital[]; dots: Dot[] }

export function Passo({ hosp, dots }: Props) {
  const ctx = useMemo(() => makeCtx(hosp), [hosp]);
  const steps = useMemo(() => makeSteps(ctx), [ctx]);
  const [i, setI] = useState(0);
  const step = steps[i];
  const go = useCallback((n: number) => setI((v) => Math.max(0, Math.min(steps.length - 1, n === v ? v : n))), [steps.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "SUMMARY" || t.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown") setI((v) => Math.min(steps.length - 1, v + 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setI((v) => Math.max(0, v - 1));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [steps.length]);

  const compute = useMemo(
    () => (W: number, P: Parameters<typeof buildTarget>[4]) =>
      buildTarget(W, dots, hosp, {
        group: step.group, color: step.color, hide: false, selected: () => true,
        bandBy: step.bandBy, bars: step.bars,
        headLines: (_s, def) => (step.head ? step.head(def.key as Tipo, ctx) : []),
        headActive: () => true,
      }, P),
    [dots, hosp, step, ctx],
  );

  return (
    <>
      <section className="stage" aria-label="Visualização dos partos">
        <DotCanvas
          dots={dots} compute={compute}
          label="Pontos que representam os partos nos 10 maiores hospitais de Campinas, reorganizados a cada passo da história."
          tooltip={(d) => (
            <>
              <b>{hosp[d.hi].nome}</b><br />{RNOME[d.rg]}, {PLAB[d.p].toLowerCase()}<br />
              <span style={{ opacity: 0.7 }}>1 ponto ≈ 100 partos</span>
            </>
          )}
        />
        <Legend color={step.color} bandBar={step.bars} />
      </section>

      <section className="story" aria-live="polite">
        <div>
          <h2>{step.title}</h2>
          <p>{step.text}</p>
          {step.nota && <p className="nota">{step.nota}</p>}
        </div>
        <div className="nav">
          <button className="btn sec" type="button" disabled={i === 0} onClick={() => go(i - 1)}>Voltar</button>
          <button className="btn" type="button" disabled={i === steps.length - 1} onClick={() => go(i + 1)}>
            {i === 0 ? "Começar" : "Próximo"}
          </button>
          <div className="pips" role="group" aria-label="Passos">
            {steps.map((_, k) => (
              <button key={k} className="pip" type="button" aria-label={`Passo ${k + 1}`} aria-current={k === i ? "step" : "false"} onClick={() => go(k)} />
            ))}
          </div>
        </div>
      </section>

      {step.table && <RaceTable hosp={hosp} />}
    </>
  );
}
