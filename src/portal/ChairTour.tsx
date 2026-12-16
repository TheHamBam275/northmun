import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { EASE } from '../components/ui';
import { isWeekly } from './kit';

const KEY = 'northmun-chair-tour-v2'; // bumped so every Chair sees the tour again after new features
type Tab = 'queue' | 'res' | 'motions' | 'roll' | 'prog' | 'tools';
// Short on purpose: a label on the arrow says what to look at, one line says why.
const STEPS: { title: string; label?: string; body: string; target?: string; tab?: Tab }[] = [
  { title: 'Chair tour', body: 'A quick tour. Arrows show you where to look.' },
  { title: 'Floor status', label: 'Tap one of these', body: 'Your whole committee sees the change.', target: 'floor' },
  { title: 'Caucuses', label: 'Moderated or Unmoderated', body: 'Enter who moved it, the topic and the time. Everyone votes, and if it passes the clock starts.', target: 'floor' },
  { title: 'Queue', label: 'Amendments arrive here', body: 'Approve one, then bring it to the floor.', target: 'tab-queue', tab: 'queue' },
  { title: 'Resolutions', label: 'Your drafts live here', body: 'Edit, send to the Secretariat, then bring to the floor.', target: 'tab-res', tab: 'res' },
  { title: 'Motions', label: 'Delegates raise motions here', body: 'Put one to a vote, or dismiss it. A passed caucus starts by itself.', target: 'tab-motions', tab: 'motions' },
  { title: 'Roll call', label: 'Who is here', body: 'See who is signed in and mark Present, Present and voting, or Absent.', target: 'tab-roll', tab: 'roll' },
  { title: 'Programme', label: 'What every committee is doing', body: 'Tap Change on your cards to update yours.', target: 'tab-prog', tab: 'prog' },
  { title: "Speakers' list", label: 'Your full speakers list', body: 'Type a few letters and the country fills in. Next speaker resets the clock.', target: 'tab-tools', tab: 'tools' },
  { title: 'Clock', label: 'Set any time here', body: 'Type minutes and seconds, then Set time. Phone: it sits above the speakers list.', target: 'timer', tab: 'tools' },
  { title: 'Projector', label: 'Tap to put it on the big screen', body: 'Shows the live resolution and clock to the room.', target: 'projector' },
];

export function useTour() {
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem(KEY); } catch { return false; } });
  const close = useCallback(() => { try { localStorage.setItem(KEY, '1'); } catch { /* per-session only */ } setOpen(false); }, []);
  return { open, close, replay: () => setOpen(true) };
}

type Box = { top: number; left: number; width: number; height: number };

/** Dims the page, cuts a glowing window round the real control and points an arrow at it. Works on phones. */
export function ChairTour({ open, onClose, setTab }: { open: boolean; onClose: () => void; setTab: (t: Tab) => void }) {
  const reduce = useReducedMotion();
  const steps = isWeekly() ? STEPS.filter((x) => x.target !== 'tab-prog').map((x) => (x.target === 'tab-res' ? { ...x, body: 'Write one, publish it, then bring it to the floor.' } : x)) : STEPS;
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const s = steps[i];

  useEffect(() => { if (open) setI(0); }, [open]);

  useEffect(() => {
    if (!open) return;
    if (s.tab) setTab(s.tab);
    setBox(null);
    let raf = 0, el: HTMLElement | undefined, tries = 0;
    const find = () => [...document.querySelectorAll<HTMLElement>(`[data-tour="${s.target}"]`)].find((e) => e.offsetParent !== null);
    const start = setTimeout(() => {
      el = s.target ? find() : undefined;
      if (el) {
        const r = el.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top - window.innerHeight * 0.3, behavior: reduce ? 'auto' : 'smooth' });
      }
      const loop = () => {
        if (el && !el.isConnected && tries++ < 30) el = find();
        const r = el?.getBoundingClientRect();
        setBox((b) => {
          if (!r) return b ? null : b;
          const n = { top: r.top, left: r.left, width: r.width, height: r.height };
          return b && b.top === n.top && b.left === n.left && b.width === n.width && b.height === n.height ? b : n;
        });
        raf = requestAnimationFrame(loop);
      };
      loop();
    }, 120);
    return () => { clearTimeout(start); cancelAnimationFrame(raf); };
  }, [open, i, s.tab, s.target, setTab, reduce]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);

  const last = i === steps.length - 1;
  const vw = typeof window === 'undefined' ? 390 : window.innerWidth;
  const pad = 6;
  const below = !!box && box.top < 130; // not enough room above: point up from underneath
  const cx = box ? Math.min(Math.max(box.left + box.width / 2, 90), vw - 90) : 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          {box ? (
            <m.div key="spot" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="pointer-events-none fixed z-[65] rounded-sm border-2 border-[#5B9BEA]"
              style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2, boxShadow: '0 0 0 100vmax rgba(5,6,8,0.7), 0 0 24px 2px rgba(91,155,234,.7)' }} />
          ) : (
            <m.div key="dim" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none fixed inset-0 z-[65] bg-[#050608]/70" />
          )}

          {box && s.label && (
            <m.div key={`arrow-${i}`} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="pointer-events-none fixed z-[66] flex w-max max-w-[240px] -translate-x-1/2 flex-col items-center gap-1"
              style={below ? { top: box.top + box.height + pad + 6, left: cx } : { top: box.top - pad - 6, left: cx, transform: 'translate(-50%, -100%)' }}>
              {below && <Bob up reduce={!!reduce} />}
              <span className="bg-[#5B9BEA] px-3 py-1.5 text-center text-sm font-semibold text-[#06121f] shadow-lg">{s.label}</span>
              {!below && <Bob reduce={!!reduce} />}
            </m.div>
          )}

          <m.div
            key="card" role="dialog" aria-label="Chair portal tutorial"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.3, ease: EASE }}
            className="fixed inset-x-3 bottom-3 z-[70] border border-white/15 bg-[#0a0b0d] p-4 text-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[360px]"
          >
            <div className="flex items-center justify-between">
              <p className="meta text-[#5B9BEA]">{i + 1} / {steps.length}</p>
              <button onClick={onClose} className="meta min-h-[36px] px-2 text-white/70 hover:text-white">Skip tutorial</button>
            </div>
            <h3 className="font-serif text-2xl">{s.title}</h3>
            <p className="mt-1 text-[15px] text-white/80">{s.body}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setI(i - 1)} disabled={!i} className="meta min-h-[44px] border border-white/25 px-4 py-3 text-white disabled:opacity-30">Back</button>
              <button onClick={() => (last ? onClose() : setI(i + 1))} className="meta min-h-[44px] bg-white px-4 py-3 text-[#0a0b0d] hover:bg-white/90">{last ? 'Finish' : 'Next'}</button>
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Bob({ up, reduce }: { up?: boolean; reduce: boolean }) {
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <m.span animate={reduce ? {} : { y: up ? [0, -8, 0] : [0, 8, 0] }} transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}>
      <Icon size={34} strokeWidth={3} className="text-[#5B9BEA] drop-shadow-[0_0_6px_rgba(91,155,234,.9)]" aria-hidden />
    </m.span>
  );
}
