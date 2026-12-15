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

const WORDS = ['WHOOSH!', 'ZAP!', 'POOF!'];
/** The cartoon portal for the Weekly MUN: wobbling bubblegum rings with a thick outline, stars and a comic burst word. */
export function ToonWarp() {
  const T = WARP_MS / 1000;
  const rings = ['#FF5FA2', '#7C4DFF', '#2EE6A6', '#FFD60A', '#5B9BEA', '#FF5FA2', '#7C4DFF'];
  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  return (
    <div role="presentation" aria-hidden className="fixed inset-0 z-[300] overflow-hidden">
      <m.div className="absolute inset-0 flex items-center justify-center" initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: ['circle(0% at 50% 50%)', 'circle(150% at 50% 50%)', 'circle(150% at 50% 50%)', 'circle(0% at 50% 50%)'] }} transition={{ duration: T, times: [0, 0.4, 0.64, 1], ease: [0.34, 1.56, 0.64, 1] }}>
        <div className="absolute inset-0 bg-[#2a1760]" />
        {rings.map((c, i) => (
          <m.div key={i} className="absolute rounded-full border-[5px] border-[#111]" style={{ width: `${(rings.length - i) * 26}vmax`, height: `${(rings.length - i) * 26}vmax`, background: c }}
            animate={{ scale: [1, 1.08, 0.94, 1.05, 1], rotate: i % 2 ? [0, 8, -8, 0] : [0, -8, 8, 0] }} transition={{ duration: T, repeat: 0, ease: 'easeInOut', delay: i * 0.02 }} />
        ))}
        <m.div className="absolute h-[18vmin] w-[18vmin] rounded-full border-[6px] border-[#111] bg-[#120a2e]" animate={{ scale: [0.6, 1.25, 1] }} transition={{ duration: 0.6, delay: 0.25 }} />
        {[...Array(10)].map((_, i) => (
          <m.span key={i} className="absolute text-4xl sm:text-6xl" style={{ left: `${8 + ((i * 37) % 84)}%`, top: `${10 + ((i * 53) % 78)}%`, color: i % 2 ? '#FFD60A' : '#fff', WebkitTextStroke: '2px #111' }}
            initial={{ scale: 0, rotate: -40 }} animate={{ scale: [0, 1.4, 1, 0], rotate: [-40, 20, -10, 40] }} transition={{ duration: T * 0.8, delay: 0.1 + i * 0.05 }}>★</m.span>
        ))}
        <m.p className="relative font-extrabold italic text-white" style={{ fontSize: 'clamp(48px,14vw,150px)', WebkitTextStroke: '3px #111', textShadow: '6px 6px 0 #111', paintOrder: 'stroke fill' }}
          initial={{ scale: 0, rotate: -12 }} animate={{ scale: [0, 1.35, 1, 1, 0], rotate: [-12, -6, -8, -8, 6] }} transition={{ duration: T, times: [0.15, 0.35, 0.45, 0.7, 0.85] }}>{word}</m.p>
      </m.div>
    </div>
  );
}
