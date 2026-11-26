import { PLAB, RGRUPOS, RLAB, TIPOS, TNOME } from "../lib/constants";
import type { ColorBy } from "../lib/colors";

interface Props { color: ColorBy; bandBar?: boolean }

function Chip({ bg, children, bar }: { bg: string; children: React.ReactNode; bar?: boolean }) {
  return (
    <span className="chip">
      <i style={bar ? { width: 4, height: 13, borderRadius: 2, background: bg } : { background: bg }} />
      {children}
    </span>
  );
}

export function Legend({ color, bandBar }: Props) {
  return (
    <div className="legend">
      {color === "none" && <Chip bg="var(--dot-neutral)">100 partos</Chip>}
      {color === "tipo" && TIPOS.map((t) => <Chip key={t} bg={`var(--t-${t})`}><b>{t}</b> {TNOME[t]}</Chip>)}
      {color === "cor" && RGRUPOS.map((r) => <Chip key={r} bg={`var(--c-${r})`}>{RLAB[r]}</Chip>)}
      {color === "consultas" && (
        <>
          <Chip bg="var(--c-curto)">{PLAB.curto}</Chip>
          <Chip bg="var(--dot-ok)">{PLAB.ok}</Chip>
          <Chip bg="var(--dot-ign)">{PLAB.ign}</Chip>
        </>
      )}
      {bandBar && <Chip bg="var(--muted)" bar>Faixa à esquerda: cor da mãe</Chip>}
      {color !== "none" && <span className="chip">1 ponto ≈ 100 partos</span>}
    </div>
  );
}
