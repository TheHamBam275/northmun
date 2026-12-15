import { useRef } from 'react';
import { m, useScroll, useTransform, useReducedMotion, type MotionValue } from 'framer-motion';

const TEXT = 'Model UN is not won by the loudest voice in the room. It is won by the delegate who brings rivals to the same page. For three days in April, that room is in Newcastle.';
const KEY = new Set(['rivals', 'same', 'page.', 'Newcastle.']);

function Word({ w, i, n, p }: { w: string; i: number; n: number; p: MotionValue<number> }) {
  // Unlit words stay above 3:1 contrast (large text), so the line is always readable.
  const opacity = useTransform(p, [i / n, (i + 1) / n], [KEY.has(w) ? 0.8 : 0.46, 1]);
  return <m.span style={{ opacity }} className={KEY.has(w) ? 'text-accent' : ''}>{w} </m.span>;
}

/** Words light up one by one as the reader scrolls through, so the line is read at scroll pace. */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = TEXT.split(' ');
  return (
    <section aria-label="Why NORTHMUN" className="bg-surface py-24 sm:py-36">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-12">
        <p className="meta text-accent">Why NORTHMUN</p>
        <p ref={ref} className="mt-8 font-serif text-[clamp(2rem,5vw,4.6rem)] leading-[1.08] tracking-display">
          {reduce ? TEXT : <>
            <span className="sr-only">{TEXT}</span>
            <span aria-hidden>{words.map((w, i) => <Word key={i} w={w} i={i} n={words.length} p={scrollYProgress} />)}</span>
          </>}
        </p>
      </div>
    </section>
  );
}
