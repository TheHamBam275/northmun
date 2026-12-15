import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Hemicycle } from './Hemicycle';
import { LeanText } from './Flourish';
import { Magnetic } from './Magnetic';
import { conference } from '../data/conference';
import { Button, Logo } from './ui';

const target = new Date(conference.startsAt).getTime();

function Countdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((target - now) / 1000));
  const cells: [string, number][] = [
    ['Days', Math.floor(s / 86400)],
    ['Hours', Math.floor((s % 86400) / 3600)],
    ['Minutes', Math.floor((s % 3600) / 60)],
  ];
  return (
    <div className="fade-in">
      <p className="meta text-ink-2">Opening ceremony in</p>
      <p className="sr-only">Conference opens {conference.dateLabel}.</p>
      <dl aria-hidden className="mt-4 grid max-w-lg grid-cols-3 border-y border-hairline">
        {cells.map(([label, v], i) => (
          <div key={label} className={`flex flex-col-reverse py-4 pl-4 ${i ? 'border-l border-hairline' : 'pl-0'}`}>
            
            <dt className="meta mt-1 text-ink-2">{label}</dt>
            <dd className="relative h-[1.1em] overflow-hidden font-mono text-4xl font-medium tabular-nums sm:text-6xl" style={{ fontVariantNumeric: 'tabular-nums' }}>
              <AnimatePresence initial={false} mode="popLayout">
                <m.span key={v} className="block" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                  {String(v).padStart(2, '0')}
                </m.span>
              </AnimatePresence>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Hero() {
  const { hero } = conference;
  // Leaving the hero: the headline drifts up and dims while the chamber lags behind, giving depth.
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const headY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const headO = useTransform(scrollYProgress, [0, 0.7], [1, reduce ? 1 : 0.15]);
  const chamberY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);
  return (
    <section ref={ref} id="top" data-surface="inverse" aria-labelledby="hero-title" className="relative overflow-hidden bg-surface">
      {/* Lighting + architectural hairline grid: pure CSS/SVG, zero image weight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 50% at 88% 8%, rgba(18,96,183,0.30), transparent 70%), radial-gradient(40% 35% at 5% 100%, rgba(91,155,234,0.10), transparent 70%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'linear-gradient(to right, var(--border-hairline) 1px, transparent 1px)',
          backgroundSize: '12.5% 100%',
          maskImage: 'linear-gradient(to bottom, #000, transparent 85%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000, transparent 85%)',
        }}
      />

      <div className="relative mx-auto max-w-[1440px] px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40 lg:px-12">
        <p className="meta fade-in flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-2">
          <Logo variant="white" width={36} />
          <span className="hidden sm:inline">INAUGURAL EDITION · NORTHUMBRIA UNIVERSITY · NEWCASTLE UPON TYNE · 23–25 APRIL 2027</span>
          <span className="sm:hidden">Inaugural Edition<br />23–25 April 2027 · Newcastle</span>
        </p>

        <m.div style={{ y: headY }}>
        <m.div style={{ opacity: headO }}>
        <h1 id="hero-title" className="mt-10 max-w-[1240px] text-[clamp(2.6rem,8vw,7rem)] leading-[0.98]">
          {hero.lines.map((line, i) => (
            <span key={line} className="mask block">
              <span className={`rise ${i === 0 ? 'font-sans font-extrabold tracking-[-0.04em] text-accent' : ''}`} style={{ ['--i' as string]: i }}>{i === 0 ? <LeanText text={line} /> : line}</span>
            </span>
          ))}
        </h1>

        <p className="fade-in mt-8 max-w-xl text-base text-ink-2 sm:text-[17px]"><span className="text-ink">{hero.tagline}</span> {hero.statement}</p>

        </m.div>
        <div className="fade-in mt-10 grid gap-3 sm:flex sm:flex-wrap">
          <Magnetic><Button href="#apply">Apply for NORTHMUN I</Button></Magnetic>
          <Magnetic><Button variant="line" href="#committees">Explore Committees</Button></Magnetic>
        </div>
        </m.div>

        <m.div style={{ y: chamberY }} className="mx-auto mt-14 max-w-[560px] xl:absolute xl:right-12 xl:top-[210px] xl:mt-0 xl:w-[36%] xl:max-w-[620px] 2xl:w-[40%]">
          <Hemicycle />
        </m.div>

        <div className="mt-14 sm:mt-16"><Countdown /></div>
      </div>
    </section>
  );
}
