import { m } from 'framer-motion';
import { EASE } from './ui';

const TAPE = 'Caution · Portal · Caution · Portal · Caution · Portal · Caution · Portal · ';
export const WARP_MS = 1500;
/** The swap point: the page underneath changes while the portal fully covers the screen. */
export const WARP_SWAP = 620;

/** Full-screen cartoony portal: caution tape rolls in from both sides in an X, then rolls out the other way while the page changes underneath. */
export function PortalWarp() {
  const T = WARP_MS / 1000;
  // Each tape runs corner to corner: top-left to bottom-right, and top-right to bottom-left.
  const W = window.innerWidth, H = window.innerHeight, ang = (Math.atan2(H, W) * 180) / Math.PI, len = Math.hypot(W, H) + 200;
  const tape = (dir: 1 | -1) => (
    <div aria-hidden className="absolute left-1/2 top-1/2" style={{ width: len, height: 72, marginLeft: -len / 2, marginTop: -36, transform: `rotate(${dir * ang}deg)` }}>
      <m.div initial={{ x: -dir * len }} animate={{ x: [-dir * len, 0, 0, dir * len] }} transition={{ duration: T, times: [0, 0.3, 0.7, 1], ease: EASE }}
        style={{ boxShadow: '0 6px 0 rgba(0,0,0,.45)' }}
        className="flex h-full w-full items-center overflow-hidden whitespace-nowrap border-y-4 border-[#111] bg-[#FFD60A] text-2xl font-extrabold uppercase tracking-[0.3em] text-[#111]">
        <span className="flex shrink-0 animate-[tape_6s_linear_infinite]" style={{ animationDirection: dir === 1 ? 'normal' : 'reverse' }}>{TAPE.repeat(4)}</span>
        <span className="flex shrink-0 animate-[tape_6s_linear_infinite]" style={{ animationDirection: dir === 1 ? 'normal' : 'reverse' }}>{TAPE.repeat(4)}</span>
      </m.div>
    </div>
  );
  return (
    <div role="presentation" aria-hidden className="fixed inset-0 z-[300] overflow-hidden">
      {tape(1)}
      {tape(-1)}
    </div>
  );
}
