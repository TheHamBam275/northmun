import { useEffect, useRef, useState, type PointerEvent } from 'react';

/**
 * The chamber as 135 seats, one per delegate.
 * Seats fly in from the podium on load, light up around the cursor, and every few seconds
 * a recorded vote sweeps across the chamber with its tally.
 * Pure SVG + CSS transitions: no canvas, no WebGL, ~5 KB of markup.
 */

const W = 600, H = 318, CX = 300, CY = 304, ROWS = 8, R0 = 120, R1 = 284, TOTAL = 135;

type Seat = { x: number; y: number; i: number; v: 'y' | 'n' | 'a' };

const seats: Seat[] = (() => {
  const radii = Array.from({ length: ROWS }, (_, r) => R0 + ((R1 - R0) * r) / (ROWS - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map((r) => Math.round((TOTAL * r) / sum));
  counts[ROWS - 1] += TOTAL - counts.reduce((a, b) => a + b, 0);
  const out: { x: number; y: number; a: number }[] = [];
  radii.forEach((r, row) => {
    const n = counts[row], pad = 0.05;
    for (let k = 0; k < n; k++) {
      const a = Math.PI + pad + ((Math.PI - 2 * pad) * k) / (n - 1);
      out.push({ x: CX + r * Math.cos(a), y: CY + r * Math.sin(a), a });
    }
  });
  // Order by angle so animations sweep across the chamber like a roll-call.
  out.sort((p, q) => p.a - q.a);
  return out.map((p, i) => {
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; // stable pseudo-random vote
    return { x: p.x, y: p.y, i, v: h < 0.63 ? 'y' : h < 0.84 ? 'n' : 'a' };
  });
})();
const tally = { y: seats.filter((s) => s.v === 'y').length, n: seats.filter((s) => s.v === 'n').length, a: seats.filter((s) => s.v === 'a').length };
if (tally.y + tally.n + tally.a !== TOTAL) throw new Error('hemicycle seat count drifted');

export function Hemicycle() {
  const svg = useRef<SVGSVGElement>(null);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const lit = useRef(new Set<number>());
  const raf = useRef(0);
  const [voting, setVoting] = useState(false);

  // Vote loop runs only while the chamber is on screen and motion is allowed.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !svg.current) return;
    let timers: number[] = [];
    const run = () => {
      timers.push(window.setTimeout(() => setVoting(true), 1800));
      timers.push(window.setTimeout(() => setVoting(false), 1800 + 4200));
    };
    let loop = 0;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(loop); timers.forEach(clearTimeout); timers = [];
      if (e.isIntersecting) { run(); loop = window.setInterval(run, 9000); } else setVoting(false);
    }, { threshold: 0.3 });
    io.observe(svg.current);
    return () => { io.disconnect(); clearInterval(loop); timers.forEach(clearTimeout); };
  }, []);

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'mouse') return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const el = svg.current, m = el?.getScreenCTM();
      if (!el || !m) return;
      const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
      const next = new Set<number>();
      for (const s of seats) if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 < 58 ** 2) next.add(s.i);
      lit.current.forEach((i) => { if (!next.has(i)) dots.current[i]?.removeAttribute('data-lit'); });
      next.forEach((i) => dots.current[i]?.setAttribute('data-lit', ''));
      lit.current = next;
    });
  };
  const leave = () => { lit.current.forEach((i) => dots.current[i]?.removeAttribute('data-lit')); lit.current.clear(); };

  return (
    <figure className="hemicycle relative [transform-style:preserve-3d] transition-transform duration-200 ease-out"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        e.currentTarget.style.transform = `perspective(900px) rotateY(${px * 18}deg) rotateX(${-py * 14}deg)`;
      }}
      onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={`w-full ${voting ? 'voting' : ''}`} onPointerMove={move} onPointerLeave={leave}
        role="img" aria-label="A chamber of 135 seats, one for each delegate">
        <path d={`M${CX - 70} ${CY} a70 70 0 0 1 140 0`} fill="none" stroke="var(--border-hairline)" />
        <rect x={CX - 26} y={CY - 18} width="52" height="10" fill="var(--accent-brand)" className="podium" />
        {seats.map((s) => (
          <circle key={s.i} ref={(el) => (dots.current[s.i] = el)} cx={s.x} cy={s.y} r="5.2" className="seat" data-v={s.v}
            style={{ ['--i' as string]: s.i, ['--dx' as string]: `${CX - s.x}px`, ['--dy' as string]: `${CY - 14 - s.y}px` }} />
        ))}
      </svg>
      <figcaption className="meta mt-3 flex min-h-[1.5em] flex-wrap justify-center gap-x-4 text-center text-ink-2" aria-hidden>
        {voting ? (
          <span className="tally">
            <span className="text-[#5fd49a]">In favour {tally.y}</span> · <span className="text-[#ff7b9c]">Against {tally.n}</span> · <span>Abstaining {tally.a}</span> · <span className="text-ink">Adopted</span>
          </span>
        ) : <span>135 Delegates - All Connected</span>}
      </figcaption>
    </figure>
  );
}
