import { useEffect, useRef } from 'react';
import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/** Letters lift and swell toward the mouse, strongest directly beneath it. Mouse only, off for reduced motion. */
export function LeanText({ text }: { text: string }) {
  const els = useRef<(HTMLSpanElement | null)[]>([]);
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const lift = () => 0.2 * parseFloat(getComputedStyle(els.current[0] ?? document.body).fontSize); // scales with the type so small screens are not cut either
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => els.current.forEach((el) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const k = Math.max(0, 1 - Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) / 240);
        el.style.transform = `translateY(${-lift() * k}px) scale(${1 + 0.16 * k})`;
      }));
    };
    addEventListener('pointermove', move);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {[...text].map((ch, i) => (
          <span key={i} ref={(el) => (els.current[i] = el)} className="inline-block whitespace-pre transition-transform duration-300 ease-brand">{ch}</span>
        ))}
      </span>
    </>
  );
}

/** Big outlined type that slides sideways as the page scrolls, the opposite way to the blue ticker. */
export function OutlineBand() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const x = useTransform(scrollYProgress, [0, 1], ['0%', '-35%']);
  const word = 'NORTHMUN I · NEWCASTLE · 2027 · ';
  return (
    <div aria-hidden className="overflow-hidden bg-surface py-6 sm:py-10">
      <m.div style={{ x: reduce ? 0 : x }} className="flex w-max whitespace-nowrap font-sans text-[clamp(4rem,14vw,12rem)] font-extrabold leading-none tracking-[-0.04em]">
        {[0, 1, 2].map((i) => <span key={i} className="pr-8 text-transparent [-webkit-text-stroke:1.5px_var(--ink-primary)]">{word}</span>)}
      </m.div>
    </div>
  );
}
