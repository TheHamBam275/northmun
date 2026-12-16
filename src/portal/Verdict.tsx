import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { EASE } from '../components/ui';
import { tally, useStore, type AccessCode } from '../services/portalStore';

/** A big stamp that lands on every screen in the committee when a vote closes. */
export function Verdict({ me }: { me: AccessCode }) {
  const b = useStore().ballots?.[me.committee ?? ''];
  const seen = useRef<number | undefined>(b?.closedAt); // votes already closed when the page opened stay quiet
  const [show, setShow] = useState<{ ok: boolean; line: string; subject: string } | null>(null);
  useEffect(() => {
    if (!b || b.open || !b.closedAt || b.closedAt === seen.current) return;
    seen.current = b.closedAt;
    const t = tally(b);
    setShow({ ok: t.for > t.against, line: `${t.for} in favour · ${t.against} against · ${t.abstain} abstaining`, subject: b.subject.split(' · ')[0] });
    const id = setTimeout(() => setShow(null), 3200);
    return () => clearTimeout(id);
  }, [b]);
  return (
    <AnimatePresence>
      {show && (
        <m.div key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShow(null)} role="status"
          className="fixed inset-0 z-[70] grid cursor-pointer place-items-center bg-black/60 px-4 backdrop-blur-sm">
          <m.div initial={{ scale: 2.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 18 }}
            className={`border-[6px] px-8 py-5 text-center ${show.ok ? 'border-[#2f9e5b] text-[#2f9e5b]' : 'border-[#d6453d] text-[#d6453d]'} bg-[#0a0b0d]`}>
            <p className="meta">{show.subject}</p>
            <p className="font-display text-6xl uppercase tracking-wide sm:text-8xl">{show.ok ? 'Passed' : 'Failed'}</p>
            <p className="meta mt-1 text-ink-2">{show.line}</p>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/** Shows when the device loses its connection, so nobody keeps voting into the void. */
export function OfflineBadge() {
  const [off, setOff] = useState(() => !navigator.onLine);
  useEffect(() => {
    const a = () => setOff(true), b = () => setOff(false);
    window.addEventListener('offline', a); window.addEventListener('online', b);
    return () => { window.removeEventListener('offline', a); window.removeEventListener('online', b); };
  }, []);
  return (
    <AnimatePresence>
      {off && (
        <m.p initial={{ y: -40 }} animate={{ y: 0 }} exit={{ y: -40 }} transition={{ duration: 0.3, ease: EASE }} role="alert"
          className="fixed left-1/2 top-3 z-[80] flex -translate-x-1/2 items-center gap-2 bg-[#d6453d] px-4 py-2 text-sm text-white shadow-xl"><WifiOff size={14} aria-hidden /> Offline. Reconnecting…</m.p>
      )}
    </AnimatePresence>
  );
}

/** When the Chair changes the floor (caucus, voting, suspension), a band sweeps across every delegate's screen. */
export function FloorChange({ me }: { me: AccessCode }) {
  const now = useStore().sessions?.[me.committee ?? ''];
  const last = useRef(now);
  const [show, setShow] = useState('');
  useEffect(() => {
    if (!now || now === last.current) return;
    last.current = now;
    setShow(now);
    const id = setTimeout(() => setShow(''), 2200);
    return () => clearTimeout(id);
  }, [now]);
  return (
    <AnimatePresence>
      {show && (
        <m.div key={show} role="status" className="pointer-events-none fixed inset-x-0 top-1/3 z-[65] overflow-hidden"
          initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} exit={{ clipPath: 'inset(0 0 0 100%)' }} transition={{ duration: 0.45, ease: EASE }}>
          <div className="bg-accent py-5 text-center text-white shadow-2xl">
            <p className="meta opacity-80">The floor is now</p>
            <p className="font-display text-4xl sm:text-6xl">{show}</p>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
