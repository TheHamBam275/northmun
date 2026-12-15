import { m } from 'framer-motion';
import { EASE } from './ui';

const TAPE = 'Caution · Portal · Caution · Portal · Caution · Portal · Caution · Portal · ';
export const WARP_MS = 1500;
/** The swap point: the page underneath changes while the portal fully covers the screen. */
export const WARP_SWAP = 620;

/** Full-screen cartoony portal: caution tape rolls in from both sides, a ringed vortex irises open over the screen, then the tape rolls out the other way. */
export function PortalWarp() {
  const T = WARP_MS / 1000;
  const tape = (dir: 1 | -1, rot: number) => (
    <m.div aria-hidden initial={{ x: `${-110 * dir}%` }} animate={{ x: [`${-110 * dir}%`, '0%', '0%', `${110 * dir}%`] }} transition={{ duration: T, times: [0, 0.34, 0.66, 1], ease: EASE }}
      style={{ rotate: rot, boxShadow: '0 6px 0 rgba(0,0,0,.45)' }}
      className="absolute left-[-10%] top-1/2 -mt-9 flex h-[72px] w-[120%] items-center overflow-hidden whitespace-nowrap border-y-4 border-[#111] bg-[#FFD60A] text-2xl font-extrabold uppercase tracking-[0.3em] text-[#111] sm:h-20">
      <span className="flex shrink-0 animate-[tape_6s_linear_infinite]" style={{ animationDirection: dir === 1 ? 'normal' : 'reverse' }}>{TAPE.repeat(4)}</span>
      <span className="flex shrink-0 animate-[tape_6s_linear_infinite]" style={{ animationDirection: dir === 1 ? 'normal' : 'reverse' }}>{TAPE.repeat(4)}</span>
    </m.div>
  );
  return (
    <div role="presentation" aria-hidden className="fixed inset-0 z-[300] overflow-hidden">
      <m.div className="absolute inset-0" initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: ['circle(0% at 50% 50%)', 'circle(150% at 50% 50%)', 'circle(150% at 50% 50%)', 'circle(0% at 50% 50%)'] }} transition={{ duration: T, times: [0, 0.42, 0.62, 1], ease: EASE }}>
        <div className="absolute inset-0 bg-[#1260B7]" />
        <m.div className="absolute left-1/2 top-1/2 aspect-square w-[260vmax] -translate-x-1/2 -translate-y-1/2" animate={{ rotate: 540 }} transition={{ duration: T, ease: 'linear' }}
          style={{ background: 'repeating-radial-gradient(circle at 50% 50%, #FFD60A 0 3vmax, #111 3vmax 3.6vmax, #1260B7 3.6vmax 8vmax, #111 8vmax 8.6vmax, #5B9BEA 8.6vmax 11vmax, #111 11vmax 11.6vmax)' }} />
        <m.div className="absolute left-1/2 top-1/2 aspect-square w-[260vmax] -translate-x-1/2 -translate-y-1/2" animate={{ rotate: -360 }} transition={{ duration: T, ease: 'linear' }}
          style={{ background: 'conic-gradient(from 0deg, transparent 0 8%, rgba(255,255,255,.18) 8% 14%, transparent 14% 33%, rgba(255,255,255,.18) 33% 39%, transparent 39% 58%, rgba(255,255,255,.18) 58% 64%, transparent 64% 83%, rgba(255,255,255,.18) 83% 89%, transparent 89%)' }} />
        <div className="absolute left-1/2 top-1/2 h-[22vmin] w-[22vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#111] bg-[#0a0b0d] shadow-[0_0_0_1.4vmin_#FFD60A]" />
      </m.div>
      {tape(1, -9)}
      {tape(-1, 9)}
    </div>
  );
}

const SPIRAL = [...Array(9)].map((_, k) => {
  let d = '';
  for (let t = 0.2; t <= 6.4; t += 0.12) { const r = t * 14, a = t * 1.1 + (k * Math.PI * 2) / 9; d += `${d ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }
  return d;
});
export const TOON_MS = 1000;
export const TOON_SWAP = 400;
/** The Weekly MUN portal: a short green swirling portal, like a rift opening in the middle of the screen and swallowing it. */
export function ToonWarp() {
  const T = TOON_MS / 1000;
  return (
    <div role="presentation" aria-hidden className="fixed inset-0 z-[300] overflow-hidden">
      <m.div className="absolute inset-0" initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: ['circle(0% at 50% 50%)', 'circle(150% at 50% 50%)', 'circle(150% at 50% 50%)', 'circle(0% at 50% 50%)'] }} transition={{ duration: T, times: [0, 0.4, 0.6, 1], ease: EASE }}>
        <div className="absolute inset-0 bg-[#0e7a2f]" />
        <m.svg viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" animate={{ rotate: 540, scale: [1, 1.15, 1] }} transition={{ duration: T, ease: 'easeIn' }}>
          {SPIRAL.map((d, i) => <path key={i} d={d} fill="none" stroke={i % 3 === 0 ? '#b8ff9a' : i % 3 === 1 ? '#39ff6a' : '#06461a'} strokeWidth={i % 3 === 2 ? 7 : 3.5} strokeLinecap="round" />)}
        </m.svg>
        <div className="absolute left-1/2 top-1/2 h-[14vmin] w-[14vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#eaffd9]" style={{ boxShadow: '0 0 6vmin 3vmin #39ff6a, 0 0 18vmin 8vmin #1f9d3f' }} />
      </m.div>
    </div>
  );
}
