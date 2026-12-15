import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { conference } from '../data/conference';
import { Logo, Reveal, Eyebrow } from './ui';

// Counts numeric stats up from zero when they scroll into view; text stats render as-is.
function Count({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const n = /^\d+$/.test(value) ? Number(value) : null;
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen || n === null) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(n);
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 900);
      setV(Math.round(n * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, n]);
  return <span ref={ref}>{n === null ? value : String(v).padStart(value.length, '0')}</span>;
}

export function StatGrid() {
  return (
    <section id="overview" aria-label="Conference at a glance" className="border-y border-hairline bg-surface">
      <dl className="mx-auto grid max-w-[1440px] grid-cols-2 lg:grid-cols-4">
        {conference.stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.07} className={`flex flex-col-reverse justify-end px-5 py-10 sm:px-8 lg:px-12 lg:py-14 ${i % 2 ? 'border-l border-hairline' : ''} ${i > 1 ? 'border-t border-hairline lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l lg:border-hairline' : ''}`}>
            <dt className="meta mt-4 text-ink-2">
              {s.label}
              {'note' in s && s.note && <span className="mt-1 block text-accent">{s.note}</span>}
            </dt>
            <dd className="font-serif text-6xl leading-none tracking-display tabular-nums sm:text-7xl"><Count value={s.value} /></dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}

export function Address() {
  const sg = conference.secretaryGeneral;
  return (
    <section data-surface="inverse" aria-labelledby="address-title" className="relative overflow-hidden bg-surface py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12">
        <div className="relative lg:col-span-5 lg:self-start lg:sticky lg:top-28">
          <Logo variant="white" width={360} className="pointer-events-none absolute -left-10 -top-10 -z-0 w-[360px] max-w-none opacity-[0.07]" />
          <Reveal className="relative">
            <Eyebrow>Address from the Secretary-General</Eyebrow>
            <blockquote className="mt-6">
              <p id="address-title" className="font-serif text-4xl italic leading-[1.1] tracking-display sm:text-5xl lg:text-6xl">
                “{sg.quote}”
              </p>
            </blockquote>
            <div className="mt-8 border-t border-hairline pt-5">
              <p className="font-serif text-2xl tracking-display">{sg.name}</p>
              <p className="meta mt-1 text-ink-2">{sg.title}</p>
            </div>
          </Reveal>
        </div>
        <div className="space-y-6 text-[17px] text-ink-2 lg:col-span-6 lg:col-start-7 lg:pt-3">
          {sg.paragraphs.map((p, i) => (
            <Reveal key={i} delay={i * 0.06}>
              <p className={i === 0 ? 'text-ink' : ''}>{p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
