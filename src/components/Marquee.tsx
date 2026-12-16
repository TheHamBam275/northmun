import { useRef } from 'react';
import { m, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';

const ITEMS = ['Up to 135 delegates', 'Four committees', 'Four levels', 'Newcastle upon Tyne', '23–25 April 2027', 'Northumbria University'];

/** A news-ticker band. It drifts on its own, speeds up with scroll speed and reverses when you scroll back up. */
export function Marquee() {
  const reduce = useReducedMotion();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(vel, [-1500, 0, 1500], [-5, 0, 5], { clamp: false });
  const skew = useTransform(vel, [-1500, 0, 1500], [-8, 0, 8]);
  const dir = useRef(1);
  const x = useTransform(base, (v) => `${((v % 50) - 50) % 50}%`);
  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const f = factor.get();
    if (f < 0) dir.current = -1; else if (f > 0) dir.current = 1;
    base.set(base.get() + dir.current * -2.2 * (delta / 1000) * (1 + Math.abs(f)));
  });
  const row = ITEMS.map((t) => <span key={t} className="flex items-center gap-8 pr-8">{t}<span aria-hidden className="h-2 w-2 rotate-45 bg-white/60" /></span>);
  return (
    <div aria-hidden className="overflow-hidden border-y border-[rgba(255,255,255,0.15)] bg-[#1260b7] py-5 text-white">
      <m.div style={{ x, skewX: skew }} className="flex w-max whitespace-nowrap font-serif text-3xl tracking-display sm:text-5xl">
        <div className="flex">{row}</div><div className="flex">{row}</div>
      </m.div>
    </div>
  );
}
