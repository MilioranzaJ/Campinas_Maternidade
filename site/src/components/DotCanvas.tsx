import { useEffect, useRef, useState, type ReactNode } from "react";
import { palette, type Palette, type RGB } from "../lib/colors";
import type { Key, Target } from "../lib/layout";
import type { Dot } from "../lib/types";

interface Props {
  dots: Dot[];
  /** Calcula onde cada ponto fica e de que cor, para a largura W. Trocar a função anima a transição. */
  compute: (W: number, P: Palette) => Target;
  tooltip: (d: Dot) => ReactNode;
  onHeadClick?: (key: Key) => void;
  label: string;
}

type Frame = { pos: [number, number][]; col: RGB[]; al: number[] };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Canvas que desenha os pontos e anima de uma disposição para outra. */
export function DotCanvas({ dots, compute, tooltip, onHeadClick, label }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [W, setW] = useState(0);
  const [themeTick, setThemeTick] = useState(0);
  const [tip, setTip] = useState<{ x: number; y: number; d: Dot } | null>(null);

  const cur = useRef<Frame | null>(null);
  const from = useRef<Frame | null>(null);
  const to = useRef<Frame | null>(null);
  const target = useRef<Target | null>(null);
  const pal = useRef<Palette | null>(null);
  const lastCompute = useRef<Props["compute"] | null>(null);
  const t0 = useRef(0), raf = useRef(0), headA = useRef(1), hover = useRef(-1), animating = useRef(false);

  // largura do contêiner e mudança de tema
  useEffect(() => {
    const el = wrapRef.current!;
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)));
    ro.observe(el);
    const bump = () => setThemeTick((t) => t + 1);
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", bump);
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { ro.disconnect(); mq.removeEventListener("change", bump); mo.disconnect(); cancelAnimationFrame(raf.current); };
  }, []);

  function draw() {
    const cv = cvRef.current, T = target.current, P = pal.current, c = cur.current;
    if (!cv || !T || !P || !c) return;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, 1e5, 1e5);
    const r = T.s * 0.4;
    for (let i = 0; i < dots.length; i++) {
      if (c.al[i] < 0.01) continue;
      const p = c.pos[i], k = c.col[i];
      ctx.globalAlpha = c.al[i];
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.2832);
      ctx.fillStyle = `rgb(${k[0] | 0},${k[1] | 0},${k[2] | 0})`; ctx.fill();
    }
    ctx.globalAlpha = 1;
    const h = hover.current;
    if (h >= 0 && c.al[h] > 0.5) {
      ctx.beginPath(); ctx.arc(c.pos[h][0], c.pos[h][1], r + 2.2, 0, 6.2832);
      ctx.lineWidth = 2; ctx.strokeStyle = P.ink; ctx.stroke();
    }
    T.bars.forEach((b) => {
      ctx.globalAlpha = headA.current;
      ctx.fillStyle = `rgb(${P[b.g].join(",")})`;
      ctx.fillRect(b.x, b.y0 + 1, 3, Math.max(2, b.y1 - b.y0 - 2));
    });
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    const fit = (t: string, max: number) => {
      if (ctx.measureText(t).width <= max) return t;
      while (t.length > 1 && ctx.measureText(t + "…").width > max) t = t.slice(0, -1);
      return t + "…";
    };
    T.heads.forEach((hd) => {
      ctx.globalAlpha = headA.current * (hd.active ? 1 : 0.4);
      hd.lines.forEach((text, k) => {
        if (k === 0) { ctx.fillStyle = hd.color ? `rgb(${hd.color.join(",")})` : P.ink; ctx.font = `700 ${Math.round(13 * T.hs)}px ${P.display}`; }
        else if (k === 1) { ctx.fillStyle = P.ink; ctx.font = `600 ${Math.round(12 * T.hs)}px ${P.body}`; }
        else { ctx.fillStyle = P.muted; ctx.font = `500 ${Math.round(12 * T.hs)}px ${P.body}`; }
        ctx.fillText(fit(text, hd.w), hd.x, hd.y + (14 + k * 15) * T.hs);
      });
    });
    ctx.globalAlpha = 1;
  }

  function tick(now: number) {
    if (!animating.current) return;
    const A = from.current!, B = to.current!, C = cur.current!;
    const dur = 800, stag = 240; let done = true;
    for (let i = 0; i < dots.length; i++) {
      const k = Math.min(1, Math.max(0, (now - t0.current - (i / dots.length) * stag) / dur));
      if (k < 1) done = false;
      const e = ease(k);
      for (let c = 0; c < 2; c++) C.pos[i][c] = A.pos[i][c] + (B.pos[i][c] - A.pos[i][c]) * e;
      for (let c = 0; c < 3; c++) C.col[i][c] = A.col[i][c] + (B.col[i][c] - A.col[i][c]) * e;
      C.al[i] = A.al[i] + (B.al[i] - A.al[i]) * e;
    }
    headA.current = ease(Math.min(1, (now - t0.current) / dur));
    draw();
    if (done) { animating.current = false; headA.current = 1; draw(); } else raf.current = requestAnimationFrame(tick);
  }

  // recalcula a disposição quando muda a largura, o tema ou a função de cálculo
  useEffect(() => {
    if (!W) return;
    const P = palette(); pal.current = P;
    const T = compute(W, P); target.current = T;
    const prev = cur.current;
    const next: Frame = {
      pos: T.pos.map((p, i) => p ?? (prev ? ([prev.pos[i][0], prev.pos[i][1]] as [number, number]) : [W / 2, T.height / 2])),
      col: T.col.map((c) => [...c] as RGB),
      al: [...T.al],
    };
    const cv = cvRef.current!, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(T.height * dpr); cv.style.height = `${T.height}px`;
    cv.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    const animate = !!prev && lastCompute.current !== null && lastCompute.current !== compute && !reduce();
    lastCompute.current = compute;
    cancelAnimationFrame(raf.current);
    if (!animate) { cur.current = next; headA.current = 1; animating.current = false; draw(); return; }
    from.current = { pos: prev!.pos.map((p) => [p[0], p[1]]), col: prev!.col.map((c) => [...c] as RGB), al: [...prev!.al] };
    to.current = next; cur.current = { pos: from.current.pos.map((p) => [p[0], p[1]]), col: from.current.col.map((c) => [...c] as RGB), al: [...from.current.al] };
    headA.current = 0; t0.current = performance.now(); animating.current = true;
    raf.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, themeTick, compute]);

  const point = (e: React.PointerEvent | React.MouseEvent) => {
    const rc = cvRef.current!.getBoundingClientRect();
    return { x: (e.clientX - rc.left) * (W / rc.width), y: (e.clientY - rc.top) * (target.current!.height / rc.height), rc };
  };
  const headAt = (x: number, y: number) =>
    target.current?.heads.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + target.current!.headH - 4);

  function onMove(e: React.PointerEvent) {
    if (!target.current || !cur.current) return;
    const { x, y, rc } = point(e);
    cvRef.current!.style.cursor = onHeadClick && headAt(x, y) ? "pointer" : "default";
    let best = -1, bd = (target.current.s * 0.8) ** 2;
    if (!animating.current) {
      cur.current.pos.forEach((p, i) => {
        if (cur.current!.al[i] < 0.5) return;
        const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
        if (d < bd) { bd = d; best = i; }
      });
    }
    if (best !== hover.current) { hover.current = best; draw(); }
    if (best < 0) setTip(null);
    else {
      const p = cur.current.pos[best];
      setTip({ x: Math.max(4, Math.min(rc.width - 236, p[0] * (rc.width / W) + 12)), y: Math.max(4, p[1] * (rc.height / target.current.height) - 62), d: dots[best] });
    }
  }

  return (
    <div className="cwrap" ref={wrapRef}>
      <canvas
        ref={cvRef} role="img" aria-label={label}
        onPointerMove={onMove} onPointerDown={onMove}
        onPointerLeave={() => { hover.current = -1; setTip(null); draw(); }}
        onClick={(e) => { if (!onHeadClick || !target.current) return; const { x, y } = point(e); const h = headAt(x, y); if (h) onHeadClick(h.key); }}
      />
      <div className="tip" role="status" style={tip ? { left: tip.x, top: tip.y, opacity: 1 } : { opacity: 0 }}>
        {tip && tooltip(tip.d)}
      </div>
    </div>
  );
}
