import { m } from 'framer-motion';
import { EASE } from './ui';

const TAPE = 'Caution · Portal · Caution · Portal · Caution · Portal · Caution · Portal · ';
export const WARP_MS = 1500;
/** The swap point: the page underneath changes while the portal fully covers the screen. */
export const WARP_SWAP = 620;

/** Full-screen cartoony portal: caution tape rolls in from both sides in an X, then rolls out the other way while the page changes underneath. */
export function PortalWarp() {
  const T = WARP_MS / 1000;
  const tape = (dir: 1 | -1, rot: number) => (
    <m.div aria-hidden initial={{ x: `${-110 * dir}%` }} animate={{ x: [`${-110 * dir}%`, '0%', '0%', `${110 * dir}%`] }} transition={{ duration: T, times: [0, 0.3, 0.7, 1], ease: EASE }}
      style={{ rotate: rot, boxShadow: '0 6px 0 rgba(0,0,0,.45)' }}
      className="absolute left-[-10%] top-1/2 -mt-9 flex h-[72px] w-[120%] items-center overflow-hidden whitespace-nowrap border-y-4 border-[#111] bg-[#FFD60A] text-2xl font-extrabold uppercase tracking-[0.3em] text-[#111] sm:h-20">
      <span className="flex shrink-0 animate-[tape_6s_linear_infinite]" style={{ animationDirection: dir === 1 ? 'normal' : 'reverse' }}>{TAPE.repeat(4)}</span>
      <span className="flex shrink-0 animate-[tape_6s_linear_infinite]" style={{ animationDirection: dir === 1 ? 'normal' : 'reverse' }}>{TAPE.repeat(4)}</span>
    </m.div>
  );
  return (
    <div role="presentation" aria-hidden className="fixed inset-0 z-[300] overflow-hidden">
      {tape(1, -9)}
      {tape(-1, 9)}
    </div>
  );
}
