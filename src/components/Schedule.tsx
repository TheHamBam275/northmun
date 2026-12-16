import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, m, useInView, useReducedMotion } from 'framer-motion';
import { MapPin, Shirt } from 'lucide-react';
import { schedule } from '../data/conference';
import { EASE, SectionHead } from './ui';

export function Schedule() {
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const day = schedule[i];

  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const n = (i + d + schedule.length) % schedule.length;
    setI(n);
    tabs.current[n]?.focus();
  };

  return (
    <section id="schedule" data-surface="inverse" aria-labelledby="schedule-title" className="bg-surface py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <SectionHead id="schedule-title" eyebrow="Schedule" title="Three days in Newcastle.">
          A provisional programme. Rooms and exact times will be confirmed closer to the conference.
        </SectionHead>

        <div role="tablist" aria-label="Conference days" onKeyDown={onKey} className="mt-12 grid grid-cols-3 gap-px border border-hairline bg-[var(--border-hairline)] sm:mt-14">
          {schedule.map((d, n) => {
            const on = i === n;
            return (
              <button
                key={d.id}
                ref={(el) => (tabs.current[n] = el)}
                role="tab"
                id={`tab-${d.id}`}
                aria-selected={on}
                aria-controls={`panel-${d.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setI(n)}
                className="group relative flex flex-col bg-surface px-3 py-5 text-left sm:px-6 sm:py-7 md:px-8 md:py-9 transition-colors duration-300 hover:bg-surface-elevated sm:px-8 sm:py-9"
              >
                {on && <m.span layoutId="day-card" className="absolute inset-0 bg-surface-elevated" transition={{ duration: 0.45, ease: EASE }} />}
                {on && <m.span layoutId="day-bar" className="absolute inset-x-0 top-0 h-[3px] bg-accent" transition={{ duration: 0.45, ease: EASE }} />}
                <span className="relative block">
                  <span className={`meta transition-colors ${on ? 'text-accent' : 'text-ink-2'}`}>{d.day}</span>
                  <span className={`mt-2 block font-serif text-3xl leading-none tracking-display transition-colors sm:mt-3 sm:text-4xl lg:text-5xl ${on ? 'text-ink' : 'text-ink-2 group-hover:text-ink'}`}>
                    <span className="md:hidden">{d.weekday.slice(0, 3)}</span><span className="hidden md:inline">{d.weekday}</span>
                  </span>
                  <span className="mt-2 block font-mono text-sm tabular-nums text-ink-2 sm:text-lg">{d.date}</span>
                  <span className="mt-4 hidden text-[15px] text-ink-2 md:block">{d.summary}</span>
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={day.id}
            role="tabpanel"
            id={`panel-${day.id}`}
            aria-labelledby={`tab-${day.id}`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-12"
          >
            <p className="mb-4 font-serif text-2xl leading-snug md:hidden">{day.summary}</p>
            <p className="meta flex items-center gap-2 text-ink-2">
              <Shirt size={14} aria-hidden className="text-accent" /> Dress code: <span className="text-ink">{day.dress}</span>
            </p>

            <Rows day={day} />
          </m.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

type Day = (typeof schedule)[number];

const CPS = 70; // typing speed, characters per second

/** Option one: written letter by letter in real time. Each entry starts only when it has scrolled into view. */
function TypedRow({ r }: { r: Day['rows'][number] }) {
  const still = !!useReducedMotion();
  const ref = useRef<HTMLLIElement>(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -18% 0px' });
  const fields = [r.time, r.title, r.detail, r.place ?? '', r.dress ?? ''];
  const total = fields.reduce((a, f) => a + f.length, 0);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    let raf = 0, t0 = 0;
    const tick = (t: number) => {
      t0 ||= t;
      const c = Math.min(total, Math.floor(((t - t0) / 1000) * CPS));
      setN(c);
      if (c < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, still, total]);

  const c = still ? total : n;
  let used = 0;
  const T = (f: string) => {
    if (!f) return null;
    const start = used;
    used += f.length;
    const k = Math.max(0, Math.min(f.length, c - start));
    const live = seen && c >= start && c < start + f.length;
    return (
      <>
        <span className="sr-only">{f}</span>
        <span aria-hidden>
          {f.slice(0, k)}
          {live && <span className="ml-px inline-block h-[0.9em] w-[2px] translate-y-[0.1em] animate-pulse bg-accent" />}
          <span className="opacity-0">{f.slice(k)}</span>
        </span>
      </>
    );
  };
  const metaOn = c >= r.time.length + r.title.length + r.detail.length;
  return (
    <li ref={ref} className="relative grid gap-x-10 gap-y-1 pb-8 pl-8 last:pb-0 sm:pb-10 md:grid-cols-[120px_1fr] md:pl-0">
      <span aria-hidden className={`absolute left-0 top-2 h-[15px] w-[15px] rounded-full border border-accent bg-surface transition-transform duration-300 md:left-[144px] ${seen || still ? 'scale-100' : 'scale-0'}`}>
        <span className="absolute inset-[4px] rounded-full bg-accent" />
      </span>
      <time className="font-mono text-2xl tabular-nums md:text-right" style={{ fontVariantNumeric: 'tabular-nums' }}>{T(r.time)}</time>
      <div className="md:pl-10">
        <h3 className="text-2xl leading-tight sm:text-3xl">{T(r.title)}</h3>
        <p className="mt-1 text-ink-2">{T(r.detail)}</p>
        {(r.place || r.dress) && (
          <p className={`meta mt-3 flex flex-wrap gap-x-5 gap-y-1 text-ink-2 ${metaOn ? '' : '[&_svg]:opacity-0'}`}>
            {r.place && <span className="inline-flex items-center gap-1.5"><MapPin size={12} aria-hidden />{T(r.place)}</span>}
            {r.dress && <span className="inline-flex items-center gap-1.5 text-accent"><Shirt size={12} aria-hidden />{T(r.dress)}</span>}
          </p>
        )}
      </div>
    </li>
  );
}

function Rows({ day }: { day: Day }) {
  return (
    <ol className="relative mt-8">
      <m.span aria-hidden className="absolute bottom-3 left-[7px] top-3 w-px origin-top bg-[var(--border-hairline)] md:left-[151px]"
        initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, margin: '0px 0px -10% 0px' }} transition={{ duration: 1.6, ease: EASE }} />
      {day.rows.map((r) => <TypedRow key={r.time + r.title} r={r} />)}
    </ol>
  );
}
