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

/** Option two (Saturday): the timetable opens like a portal. A ring spins up, a circle of light widens, and the entries
 *  are pulled out of the vortex one after another, spinning into place. */
function PortalRows({ day }: { day: Day }) {
  const still = !!useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -25% 0px' });
  const go = seen || still;
  return (
    <ol ref={ref} className="relative mt-8">
      {!still && (
        <>
          <m.span aria-hidden className="pointer-events-none absolute left-1/2 top-0 z-10 -ml-[130px] h-[260px] w-[260px] rounded-full"
            style={{ filter: 'drop-shadow(0 0 16px #5B9BEA)', background: 'conic-gradient(from 0deg, transparent 0 15%, #5B9BEA 30%, transparent 45%, #1260B7 65%, transparent 80%, #5B9BEA 95%, transparent)', WebkitMask: 'radial-gradient(circle, transparent 44%, #000 47%, #000 70%, transparent 73%)', mask: 'radial-gradient(circle, transparent 44%, #000 47%, #000 70%, transparent 73%)' }}
            initial={{ opacity: 0, scale: 0.1, rotate: 0 }}
            animate={go ? { opacity: [0, 1, 1, 0], scale: [0.1, 1.1, 1.7, 2.4], rotate: 540 } : {}}
            transition={{ duration: 2.2, ease: EASE, times: [0, 0.3, 0.7, 1] }} />
          {[0, 1, 2].map((k) => (
            <m.span key={k} aria-hidden className="pointer-events-none absolute left-1/2 top-[130px] z-10 h-2 w-2 -ml-1 rounded-full bg-accent"
              initial={{ opacity: 0 }}
              animate={go ? { opacity: [0, 1, 0], x: [0, Math.cos(k * 2.1) * 120, 0], y: [-130, Math.sin(k * 2.1) * 120 - 130, -130], scale: [0.4, 1.4, 0.2] } : {}}
              transition={{ duration: 1.4, delay: 0.15 * k, ease: 'easeInOut' }} />
          ))}
        </>
      )}
      <m.div
        initial={still ? false : { clipPath: 'circle(0% at 50% 0%)' }}
        animate={go ? { clipPath: 'circle(150% at 50% 0%)' } : {}}
        transition={{ duration: 1.7, ease: EASE, delay: 0.45 }}>
        <m.span aria-hidden className="absolute bottom-3 left-[7px] top-3 w-px origin-top bg-[var(--border-hairline)] md:left-[151px]"
          initial={{ scaleY: 0 }} animate={go ? { scaleY: 1 } : {}} transition={{ duration: 1.4, ease: EASE, delay: 0.5 }} />
        {day.rows.map((r, i) => (
          <m.li key={r.time + r.title}
            initial={still ? false : { opacity: 0, rotate: -18, scale: 0.55, x: -90, y: -40 }}
            animate={go ? { opacity: 1, rotate: 0, scale: 1, x: 0, y: 0 } : {}}
            transition={{ type: 'spring', stiffness: 70, damping: 15, delay: 0.7 + i * 0.13 }}
            style={{ transformOrigin: '50% 0%' }}
            className="relative grid gap-x-10 gap-y-1 pb-8 pl-8 last:pb-0 sm:pb-10 md:grid-cols-[120px_1fr] md:pl-0">
            <span aria-hidden className="absolute left-0 top-2 h-[15px] w-[15px] rounded-full border border-accent bg-surface md:left-[144px]">
              <span className="absolute inset-[4px] rounded-full bg-accent" />
            </span>
            <m.time className="font-mono text-2xl tabular-nums md:text-right" style={{ fontVariantNumeric: 'tabular-nums' }}
              initial={still ? false : { rotateX: -90, opacity: 0 }} animate={go ? { rotateX: 0, opacity: 1 } : {}}
              transition={{ duration: 0.8, ease: EASE, delay: 1 + i * 0.13 }}>{r.time}</m.time>
            <div className="md:pl-10">
              <h3 className="text-2xl leading-tight sm:text-3xl">{r.title}</h3>
              <p className="mt-1 text-ink-2">{r.detail}</p>
              {(r.place || r.dress) && (
                <p className="meta mt-3 flex flex-wrap gap-x-5 gap-y-1 text-ink-2">
                  {r.place && <span className="inline-flex items-center gap-1.5"><MapPin size={12} aria-hidden />{r.place}</span>}
                  {r.dress && <span className="inline-flex items-center gap-1.5 text-accent"><Shirt size={12} aria-hidden />{r.dress}</span>}
                </p>
              )}
            </div>
          </m.li>
        ))}
      </m.div>
    </ol>
  );
}

function Rows({ day }: { day: Day }) {
  if (day.id === 'd2') return <PortalRows day={day} />;
  return (
    <ol className="relative mt-8">
      <m.span aria-hidden className="absolute bottom-3 left-[7px] top-3 w-px origin-top bg-[var(--border-hairline)] md:left-[151px]"
        initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, margin: '0px 0px -10% 0px' }} transition={{ duration: 1.6, ease: EASE }} />
      {day.rows.map((r) => <TypedRow key={r.time + r.title} r={r} />)}
    </ol>
  );
}
