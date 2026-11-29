import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DotCanvas } from "../components/DotCanvas";
import { PLAB, RNOME } from "../lib/constants";
import { makeSummary } from "../lib/summary";
import type { Dot, Hospital } from "../lib/types";
import { SECTIONS, buildSteps } from "./steps";
import { makeCompute } from "./visuals";

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Presentation({ hosp, dots }: { hosp: Hospital[]; dots: Dot[] }) {
  const sum = useMemo(() => makeSummary(hosp), [hosp]);
  const steps = useMemo(() => buildSteps(sum, hosp), [sum, hosp]);

  // função de cálculo estável por passo (passo "keep" ou sem pontos reaproveita a anterior)
  const computes = useMemo(() => {
    const out: ReturnType<typeof makeCompute>[] = [];
    let last: ReturnType<typeof makeCompute> | null = null;
    steps.forEach((s) => {
      if (s.visual && s.visual !== "keep") last = makeCompute(s.visual, dots, hosp, sum);
      out.push(last!);
    });
    return out;
  }, [steps, dots, hosp, sum]);

  const [active, setActive] = useState(0);
  const [notes, setNotes] = useState(false);
  const [index, setIndex] = useState(false);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [steps]);

  const go = useCallback((i: number) => {
    const n = Math.max(0, Math.min(steps.length - 1, i));
    refs.current[n]?.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
  }, [steps.length]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("button, a, input, select, textarea")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); go(active + 1); }
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(active - 1); }
      else if (e.key === "n" || e.key === "N") setNotes((v) => !v);
      else if (e.key === "i" || e.key === "I") setIndex((v) => !v);
      else if (e.key === "Escape") { setIndex(false); setNotes(false); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [active, go]);

  const step = steps[active];
  const showCanvas = !!step.visual && !step.full;
  const firstOfSection = SECTIONS.map((_, s) => steps.findIndex((x) => x.section === s));

  // encolhe os pontos se o desenho for mais alto que a área disponível
  const boxRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      const b = boxRef.current, n = innerRef.current;
      if (!b || !n) return;
      setScale(Math.min(1, b.clientHeight / Math.max(1, n.offsetHeight)));
    };
    const ro = new ResizeObserver(fit);
    boxRef.current && ro.observe(boxRef.current);
    innerRef.current && ro.observe(innerRef.current);
    fit();
    return () => ro.disconnect();
  }, []);

  return (
    <div className="pres">
      <header className="topbar">
        <a className="brand" href="#/" onClick={(e) => { e.preventDefault(); go(0); }}>Nascer em Campinas</a>
        <span className="secname" aria-live="polite">{SECTIONS[step.section]}</span>
        <button type="button" className="tb-btn" onClick={() => setIndex((v) => !v)} aria-expanded={index}>Índice</button>
        <button type="button" className="tb-btn" onClick={() => setNotes((v) => !v)} aria-pressed={notes}>Notas</button>
        <a className="tb-btn" href="#/explorar">Explorar</a>
        <div className="progress" aria-hidden="true"><i style={{ width: `${((active + 1) / steps.length) * 100}%` }} /></div>
      </header>

      {index && (
        <nav className="indice" aria-label="Seções">
          <ol>
            {SECTIONS.map((s, k) => (
              <li key={s}>
                <button type="button" aria-current={step.section === k ? "true" : undefined}
                  onClick={() => { setIndex(false); go(firstOfSection[k]); }}>
                  <span>{String(k + 1).padStart(2, "0")}</span>{s}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className={`layer${showCanvas ? " on" : ""}`} aria-hidden={!showCanvas}>
        <div className="layer-box" ref={boxRef}>
          <div className="layer-inner" ref={innerRef} style={{ transform: `scale(${scale})` }}>
            <DotCanvas
              dots={dots} compute={computes[active]}
              label="Pontos que representam os partos nos 10 maiores hospitais de Campinas, reorganizados a cada passo da história."
              tooltip={(d) => (
                <>
                  <b>{hosp[d.hi].nome}</b><br />{RNOME[d.rg]}, {PLAB[d.p].toLowerCase()}<br />
                  <span style={{ opacity: 0.7 }}>1 ponto ≈ 100 partos</span>
                </>
              )}
            />
          </div>
        </div>
      </div>

      <main className="steps">
        {steps.map((s, i) => (
          <section key={s.id} id={s.id} data-i={i} ref={(el) => { refs.current[i] = el; }}
            className={`step${s.full ? ` full ${s.full}` : ""}${i === active ? " is-active" : ""}`}
            aria-label={SECTIONS[s.section]}>
            <div className="card-text">{s.content}</div>
          </section>
        ))}
      </main>

      <aside className={`notes${notes ? " open" : ""}`} aria-hidden={!notes} aria-label="Notas de fala">
        <p className="notes-k">Nota de fala · {SECTIONS[step.section]}</p>
        <p>{step.notes}</p>
        <p className="notes-h">Setas ou espaço navegam · N notas · I índice</p>
      </aside>
    </div>
  );
}
