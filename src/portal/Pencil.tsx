import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';

/** Writes the line letter by letter like a pencil, slips on the month, rubs it out and writes it properly. Starts when scrolled into view. */
const FULL = 'Opens 23 April 2027';
const WRONG = 'Opens 23 Aprol';
export function PencilText({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) { setText(FULL); return; }
    let dead = false; const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)));
    const run = async () => {
      setBusy(true);
      for (let i = 1; i <= WRONG.length && !dead; i++) { setText(WRONG.slice(0, i)); await wait(70 + Math.random() * 60); }
      await wait(650);                                            // notices the slip
      for (let i = WRONG.length - 1; i >= 'Opens 23 Apr'.length && !dead; i--) { setText(WRONG.slice(0, i)); await wait(110); } // rubs it out
      await wait(280);
      for (let i = 'Opens 23 Apr'.length + 1; i <= FULL.length && !dead; i++) { setText(FULL.slice(0, i)); await wait(75 + Math.random() * 60); }
      setBusy(false);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.6 });
    io.observe(el);
    return () => { dead = true; io.disconnect(); timers.forEach(clearTimeout); };
  }, []);
  return (
    <span ref={ref} className={`relative inline-block whitespace-nowrap ${className}`} aria-label={FULL}>
      <span aria-hidden className="invisible">{FULL}</span>
      <span aria-hidden className="absolute inset-0 text-left">
        {text}
        <Pencil size={13} strokeWidth={2.4} className={`ml-0.5 inline -translate-y-[3px] ${busy ? 'animate-[pencil_.22s_ease-in-out_infinite]' : 'opacity-0'}`} />
      </span>
    </span>
  );
}
