import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { committees, type Committee, type DifficultyTier } from '../data/conference';
import { EASE, SectionHead, useDialog } from './ui';

const tierDots: Record<DifficultyTier, number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };

function TierBadge({ tier }: { tier: DifficultyTier }) {
  return (
    <span className="meta inline-flex items-center gap-2 border border-hairline px-2.5 py-1 text-ink-2">
      <span aria-hidden className="flex gap-0.5">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`h-1.5 w-1.5 rounded-full ${n <= tierDots[tier] ? 'bg-accent' : 'bg-ink/20'}`} />
        ))}
      </span>
      {tier}
    </span>
  );
}

function Dossier({ c, onClose }: { c: Committee; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(onClose, ref);
  return (
    <div className="fixed inset-0 z-50">
      <m.div
        className="absolute inset-0 bg-black/60"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
      />
      <m.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dossier-title"
        data-surface="inverse"
        className="absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col overflow-y-auto border-l border-hairline bg-surface"
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 34, stiffness: 320 }}
      >
        <div className="flex items-center justify-between border-b border-hairline px-6 py-5 sm:px-8">
          <p className="meta text-accent">{c.code}</p>
          <button onClick={onClose} aria-label="Close committee dossier" className="grid h-10 w-10 place-items-center text-ink-2 transition-colors hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <div className="space-y-9 px-6 py-8 sm:px-8">
          <div>
            <h3 id="dossier-title" className="text-4xl leading-[1.05]">{c.title}</h3>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <TierBadge tier={c.tier} />
              <span className="meta text-ink-2">{c.delegation}</span>
            </div>
          </div>
          <p className="text-ink-2">{c.brief}</p>
          <section aria-labelledby="agenda-h">
            <h4 id="agenda-h" className="meta text-ink-2">Agenda overview</h4>
            <ol className="mt-3 divide-y divide-[var(--border-hairline)] border-y border-hairline">
              {c.agenda.map((a, i) => (
                <li key={a} className="flex gap-4 py-3">
                  <span className="font-mono text-sm text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  <span>{a}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm text-ink-2">Topics may be refined before the Background Guides are released.</p>
          </section>
          <section aria-labelledby="dais-h">
            <h4 id="dais-h" className="meta text-ink-2">Dais</h4>
            <ul className="mt-3 space-y-2">
              {c.dais.map((d) => <li key={d} className="font-mono text-sm">{d}</li>)}
            </ul>
          </section>
          <p className="meta inline-flex items-center gap-2 border border-accent px-3 py-2 text-accent">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Background Guide · Releasing Soon
          </p>
        </div>
      </m.div>
    </div>
  );
}

export function Committees() {
  const [open, setOpen] = useState<Committee | null>(null);
  // Paper fold: the grid starts as one square (DISC). Each panel then swings open on the edge
  // it shares with the panel before it, like a folded sheet being opened out.
  const deck = useRef<HTMLUListElement>(null);
  const seen = useInView(deck, { once: true, amount: 0.3 });
  const reduce = useReducedMotion();
  const n = committees.length;
  // Which edge each panel hinges on, matching the grid layout at this width. Read once on first
  // render so the folded state is in the initial styles, before the motion features load.
  const [hinges] = useState<('x' | 'y' | null)[]>(() => {
    const w = window.innerWidth;
    return w >= 1024 ? [null, 'y', 'y', 'x', 'y'] : w >= 640 ? [null, 'y', 'x', 'y', 'x'] : [null, 'x', 'x', 'x', 'x'];
  });
  const [go, setGo] = useState(false);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (reduce) { setGo(true); setSettled(true); return; }
    if (!seen) return;
    const a = setTimeout(() => setGo(true), 500);
    const b = setTimeout(() => setSettled(true), 500 + (n - 1) * 380 + 800);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [seen, reduce, n]);
  const folded = (i: number) => (hinges[i] === 'y' ? { rotateY: -180 } : hinges[i] === 'x' ? { rotateX: 180 } : {});

  return (
    <section id="committees" aria-labelledby="committees-title" className="bg-surface py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <SectionHead id="committees-title" eyebrow="Committees" title="Choose your committee.">
          Five committees, from a first General Assembly to a live crisis. Select one to read its brief.
        </SectionHead>

        <ul
          ref={deck}
          className={`mt-14 grid gap-px border sm:grid-cols-2 lg:grid-cols-6 ${settled ? 'border-hairline bg-[var(--border-hairline)]' : 'border-transparent'}`}
        >
          {committees.map((c, i) => (
            <m.li
              key={c.code}
              initial={reduce ? false : folded(i)}
              animate={go ? { rotateX: 0, rotateY: 0 } : folded(i)}
              transition={{ duration: 0.8, ease: EASE, delay: go ? Math.max(0, i - 1) * 0.38 : 0 }}
              style={{
                transformPerspective: 1600,
                transformOrigin: hinges[i] === 'x' ? 'top center' : 'left center',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              className={`relative bg-surface ${settled ? '' : 'ring-1 ring-inset ring-[var(--border-hairline)]'} ${i < 3 ? 'lg:col-span-2' : 'lg:col-span-3'} ${i === 4 ? 'sm:col-span-2 lg:col-span-3' : ''}`}
            >
              {/* the crease shadow fades as each panel flattens */}
              {!settled && i > 0 && (
                <m.span aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-[#0a0b0d]"
                  initial={{ opacity: 0.35 }} animate={{ opacity: go ? 0 : 0.35 }}
                  transition={{ duration: 0.8, ease: EASE, delay: Math.max(0, i - 1) * 0.38 }} />
              )}
              <button
                onClick={() => setOpen(c)}
                aria-haspopup="dialog"
                onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`); }}
                className="spot group relative flex h-full w-full flex-col justify-between overflow-hidden p-5 sm:min-h-[300px] sm:p-7 text-left transition-colors duration-500 hover:bg-surface-elevated"
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-500 ease-brand group-hover:scale-x-100" />
                <div>
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-2xl tracking-tight sm:text-3xl transition-colors duration-300 group-hover:text-accent">{c.code}</span>
                    <ArrowUpRight size={20} aria-hidden className="text-ink-2 transition-transform duration-300 ease-brand group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent" />
                  </div>
                  <h3 className="mt-4 text-xl leading-tight sm:mt-6 sm:text-2xl">{c.title}</h3>
                  <p className="mt-3 text-[15px] text-ink-2">{c.topic}</p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-hairline pt-4 sm:mt-8">
                  <TierBadge tier={c.tier} />
                  <span className="meta text-ink-2">{c.delegation}</span>
                </div>
              </button>
            </m.li>
          ))}
        </ul>
      </div>

      <AnimatePresence>{open && <Dossier c={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
