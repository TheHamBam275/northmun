import { useEffect, useRef, useState } from 'react';

/** Writes the line letter by letter like a pencil, slips on the month, rubs it out and writes it properly. Starts when scrolled into view. */
const FULL = 'Opens 23 April 2027';
const WRONG = 'Opens 23 Aprol';
export function PencilText({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'idle' | 'write' | 'erase'>('idle');
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) { setText(FULL); return; }
    let dead = false; const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)));
    const run = async () => {
      setMode('write');
      for (let i = 1; i <= WRONG.length && !dead; i++) { setText(WRONG.slice(0, i)); await wait(28 + Math.random() * 30); }
      await wait(320);                                            // notices the slip
      setMode('erase');                                           // flips the pencil: pink end down
      await wait(300);
      for (let i = WRONG.length - 1; i >= 'Opens 23 Apr'.length && !dead; i--) { setText(WRONG.slice(0, i)); await wait(85); } // rubs it out
      await wait(120);
      setMode('write');
      await wait(280);
      for (let i = 'Opens 23 Apr'.length + 1; i <= FULL.length && !dead; i++) { setText(FULL.slice(0, i)); await wait(28 + Math.random() * 30); }
      setMode('idle');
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
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden className={`ml-0.5 inline-block align-[-8px] transition-[transform,opacity] duration-300 ${mode === 'idle' ? 'opacity-0' : mode === 'erase' ? 'rotate-180 animate-[rub_.17s_ease-in-out_infinite]' : 'animate-[pencil_.16s_ease-in-out_infinite]'}`} style={{ transformOrigin: '2px 22px' }}>
          <path d="M2 22l1.6-5.2L16 4.4l3.6 3.6L7.2 20.4z" fill="#FFD60A" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M2 22l1.6-5.2 3.6 3.6z" fill="#F4F0E4" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M16 4.4l1.9-1.9a1.4 1.4 0 012 0l1.6 1.6a1.4 1.4 0 010 2L19.6 8z" fill="#FF8FB1" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M15.2 5.2l3.6 3.6" stroke="#111" strokeWidth="1.6" />
        </svg>
      </span>
    </span>
  );
}
