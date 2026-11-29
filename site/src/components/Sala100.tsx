import { useMemo, useState } from "react";
import { RACES, TIPOS, TNOME, RGRUPOS, rg, pct } from "../lib/constants";
import { stats } from "../lib/stats";
import type { Hospital, RacaGrupo, Tipo } from "../lib/types";

const ORDEM: RacaGrupo[] = ["preta", "parda", "branca", "outra"];
const NOME: Record<RacaGrupo, string> = { preta: "pretas", parda: "pardas", branca: "brancas", outra: "de outra cor" };

/** Distribui `total` inteiros proporcionalmente (maior resto). */
function dividir(counts: number[], total = 100): number[] {
  const soma = counts.reduce((a, b) => a + b, 0) || 1;
  const raw = counts.map((c) => (c * total) / soma);
  const base = raw.map(Math.floor);
  let resto = total - base.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (resto-- > 0) base[i]++; });
  return base;
}

interface Pessoa { g: RacaGrupo; curto: boolean }

function sala(hosp: Hospital[], t: Tipo): { gente: Pessoa[]; porGrupo: Record<RacaGrupo, number>; curtas: number } {
  const counts = ORDEM.map((g) =>
    hosp.filter((h) => h.tipo === t).reduce((acc, h) => acc + RACES.filter((r) => r !== "sem" && rg(r) === g).reduce((a, r) => a + h.c[r].curto + h.c[r].ok + h.c[r].ign, 0), 0));
  // primeiro separa pretas+pardas do resto (para bater com o percentual do restante do site), depois divide dentro de cada bloco
  const N = Math.round(stats(hosp, (h) => h.tipo === t).pctNeg);
  const neg = dividir(counts.slice(0, 2), N), rest = dividir(counts.slice(2), 100 - N);
  const n = [...neg, ...rest];
  const gente: Pessoa[] = [];
  const porGrupo = {} as Record<RacaGrupo, number>;
  let curtas = 0;
  ORDEM.forEach((g, k) => {
    porGrupo[g] = n[k];
    const taxa = stats(hosp, (h, _i, r) => h.tipo === t && r !== "sem" && rg(r) === g).pctCurto;
    const marcadas = isNaN(taxa) ? 0 : Math.round((taxa / 100) * n[k]);
    for (let i = 0; i < n[k]; i++) gente.push({ g, curto: i < marcadas });
    curtas += marcadas;
  });
  return { gente, porGrupo, curtas };
}

function Pessoa({ cor, destaque }: { cor: string; destaque: boolean }) {
  return (
    <svg viewBox="0 0 20 32" width="100%" aria-hidden="true" className={destaque ? "pessoa on" : "pessoa"}>
      <circle cx="10" cy="7" r="5" style={{ fill: cor }} />
      <path d="M3 31v-9a7 7 0 0 1 14 0v9z" style={{ fill: cor }} />
    </svg>
  );
}

export function Sala100({ hosp }: { hosp: Hospital[] }) {
  const [tipo, setTipo] = useState<Tipo>("D");
  const [modo, setModo] = useState<"cor" | "prenatal">("cor");
  const d = useMemo(() => sala(hosp, tipo), [hosp, tipo]);
  const negras = d.porGrupo.preta + d.porGrupo.parda;
  return (
    <div className="sala">
      <div className="sala-ctl">
        <div className="seg" role="group" aria-label="Tipo de hospital">
          {TIPOS.map((t) => (
            <button key={t} type="button" className="opt" aria-pressed={tipo === t} onClick={() => setTipo(t)}>
              <i style={{ background: `var(--t-${t})` }} />{t} · {TNOME[t].split(",")[0]}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="O que mostrar">
          <button type="button" className="opt" aria-pressed={modo === "cor"} onClick={() => setModo("cor")}>Cor da mãe</button>
          <button type="button" className="opt" aria-pressed={modo === "prenatal"} onClick={() => setModo("prenatal")}>Pré-natal</button>
        </div>
      </div>
      <div className="sala-corpo">
        <div className="sala-grade" role="img" aria-label={`Cem mães que pariram em hospitais do tipo ${tipo}: ${negras} pretas ou pardas e ${d.curtas} com menos de 7 consultas de pré-natal.`}>
          {d.gente.map((p, i) => (
            <Pessoa key={i}
              cor={modo === "cor" ? `var(--c-${p.g})` : p.curto ? "var(--c-curto)" : "var(--dot-ok)"}
              destaque={modo === "prenatal" && p.curto} />
          ))}
        </div>
        <div className="sala-texto" aria-live="polite">
          {modo === "cor" ? (
            <>
              <p className="sala-num">{negras}</p>
              <p>em cada 100 mães são pretas ou pardas nos hospitais do tipo <b>{tipo}</b>.</p>
              <ul className="sala-leg">
                {RGRUPOS.map((g) => (
                  <li key={g}><i style={{ background: `var(--c-${g})` }} />{d.porGrupo[g]} {NOME[g]}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <p className="sala-num" style={{ color: "var(--c-curto)" }}>{d.curtas}</p>
              <p>em cada 100 mães fizeram menos de 7 consultas de pré-natal nos hospitais do tipo <b>{tipo}</b>.</p>
              <p className="sala-nota">Entre mães com consultas informadas: {pct(stats(hosp, (h) => h.tipo === tipo).pctCurto)}%.</p>
            </>
          )}
          <p className="sala-nota">Cem mães ilustrativas, com as proporções reais do tipo de hospital. Cada figura é uma pessoa, não um ponto de dado.</p>
        </div>
      </div>
    </div>
  );
}
