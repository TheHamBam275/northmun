import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, ArrowRight, Gavel, KeyRound, LogOut, Megaphone, ShieldCheck, Users, X } from 'lucide-react';
import { conference } from '../data/conference';
import { login, useStore, type AccessCode, type Role } from '../services/portalStore';
import { EASE, Logo } from '../components/ui';
import { DelegatePortal } from './Delegate';
import { ChairPortal } from './Chair';
import { SecretariatPortal } from './Secretariat';
import { Projector } from './Projector';

const SESSION = 'northmun-session';
const roleName: Record<Role, string> = { delegate: 'Delegate Portal', chair: 'Chair Portal', secretariat: 'Secretariat' };
const DEMO: [string, string][] = [
  ['100001', 'Delegate · United Kingdom · UNSC'],
  ['200001', 'Head Chair · UNSC'],
  ['900001', 'Mustafa Burawi · Secretary-General'],
];

function Credit() {
  return (
    <p className="meta text-ink-2">
      {conference.studioCredit.label} <span className="font-semibold tracking-[0.2em] text-ink">{conference.studioCredit.name}</span>
    </p>
  );
}

function Gate() {
  const cards: [Role, ReactNode, string, string][] = [
    ['delegate', <Users key="d" size={22} strokeWidth={1.5} />, 'Academic / Delegate', 'Read your committee’s resolutions as they change, follow amendments on the floor and send your own to the Dais.'],
    ['chair', <Gavel key="c" size={22} strokeWidth={1.5} />, 'Chair', 'Run the committee from the Dais: review amendments, bring them to the floor, record votes and keep time.'],
    ['secretariat', <ShieldCheck key="s" size={22} strokeWidth={1.5} />, 'Secretariat', 'Oversight of every committee, document approval, conference announcements and access codes.'],
  ];
  return (
    <div data-surface="inverse" className="relative min-h-screen overflow-hidden bg-surface text-ink">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(50% 60% at 50% 0%, rgba(18,96,183,0.3), transparent 70%)' }} />
      <div className="relative mx-auto max-w-[1240px] px-5 py-8 sm:px-8">
        <a href="#top" className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> Back to the public site</a>
        <div className="mt-12 text-center">
          <Logo variant="white" width={84} className="mx-auto" />
          <h1 className="mt-6 text-5xl sm:text-6xl">Conference Portals</h1>
          <p className="mx-auto mt-4 max-w-lg text-ink-2">The live resolution and amendment system for {conference.name}. Choose your portal and sign in with your six-digit access code.</p>
        </div>
        <div className="mt-14 grid gap-px border border-hairline bg-[var(--border-hairline)] md:grid-cols-3">
          {cards.map(([role, icon, title, body], i) => (
            <m.a key={role} href={`#portal-${role}`} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.05 + i * 0.07 }}
              className="group flex flex-col bg-surface p-8 transition-colors hover:bg-surface-elevated sm:p-10">
              <span className="grid h-12 w-12 place-items-center border border-hairline text-accent">{icon}</span>
              <h2 className="mt-8 text-3xl">{title}</h2>
              <p className="mt-3 text-ink-2">{body}</p>
              <span className="mt-auto inline-flex items-center gap-2 pt-10 text-sm font-semibold">
                <span className="link-draw">Sign in</span><ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-1" />
              </span>
            </m.a>
          ))}
        </div>
        <div className="mt-16 flex justify-center"><Credit /></div>
      </div>
    </div>
  );
}

function CodeInput({ onComplete, error }: { onComplete: (code: string) => void; error: number }) {
  const [d, setD] = useState<string[]>(Array(6).fill(''));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { refs.current[0]?.focus(); }, []);
  useEffect(() => { if (error) { setD(Array(6).fill('')); refs.current[0]?.focus(); } }, [error]);
  const fill = (next: string[]) => { setD(next); if (next.every(Boolean)) onComplete(next.join('')); };
  const type = (i: number, v: string) => {
    const ch = v.replace(/\D/g, '').slice(-1);
    const next = [...d]; next[i] = ch; fill(next);
    if (ch && i < 5) refs.current[i + 1]?.focus();
  };
  const key = (i: number, e: KeyboardEvent) => {
    if (e.key === 'Backspace' && !d[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };
  const paste = (e: ClipboardEvent) => {
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!p) return;
    e.preventDefault();
    fill(Array.from({ length: 6 }, (_, i) => p[i] ?? ''));
    refs.current[Math.min(p.length, 5)]?.focus();
  };
  return (
    <m.div key={error} animate={error ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }} className="flex justify-center gap-1.5 sm:gap-2" role="group" aria-label="Six-digit access code">
      {d.map((v, i) => (
        <input key={i} ref={(el) => (refs.current[i] = el)} value={v} inputMode="numeric" autoComplete="one-time-code" maxLength={2}
          aria-label={`Digit ${i + 1}`} onChange={(e) => type(i, e.target.value)} onKeyDown={(e) => key(i, e)} onPaste={paste} onFocus={(e) => e.target.select()}
          className={`h-12 w-10 border bg-surface-elevated text-center font-mono text-xl text-ink sm:h-16 sm:w-12 sm:text-2xl ${error ? 'border-[var(--diff-strike-ink)]' : 'border-hairline focus:border-accent'}`} />
      ))}
    </m.div>
  );
}

function Login({ role, onIn }: { role: Role; onIn: (c: AccessCode) => void }) {
  const [err, setErr] = useState('');
  const [n, setN] = useState(0);
  const [tray, setTray] = useState(false);
  const tryCode = async (code: string) => {
    const c = await login(code);
    if (!c) { setErr('That code is not recognised or has been revoked.'); setN((x) => x + 1); return; }
    onIn(c);
  };
  return (
    <div data-surface="inverse" className="grid min-h-screen place-items-center bg-surface px-5 py-10 text-ink">
      <div className="w-full max-w-md">
        <a href="#portal" className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> All portals</a>
        <div className="mt-6 border border-hairline bg-surface-elevated px-5 py-8 text-center sm:p-10">
          <Logo variant="white" width={64} className="mx-auto" />
          <h1 className="mt-5 text-4xl">{roleName[role]}</h1>
          <p className="mt-2 text-ink-2">Enter your six-digit access code.</p>
          <div className="mt-8"><CodeInput onComplete={tryCode} error={n} /></div>
          <p role="alert" className="mt-3 min-h-[1.5em] text-sm text-[var(--diff-strike-ink)]">{err}</p>
          <div className="mt-4 border-t border-hairline pt-4 text-left">
            <button onClick={() => setTray((t) => !t)} aria-expanded={tray} className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink">
              <KeyRound size={14} aria-hidden /> Demo access codes
            </button>
            <AnimatePresence initial={false}>
              {tray && (
                <m.ul initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mt-3 space-y-1">
                  {DEMO.map(([code, label]) => (
                    <li key={code}>
                      <button onClick={() => tryCode(code)} className="flex w-full items-center justify-between gap-3 border border-hairline px-3 py-2.5 text-left text-sm hover:border-ink">
                        <span>{label}</span><span className="font-mono tracking-[0.2em] text-accent">{code}</span>
                      </button>
                    </li>
                  ))}
                </m.ul>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

function Banner({ seen, onDismiss }: { seen: string[]; onDismiss: (id: string) => void }) {
  const b = useStore().broadcasts.find((x) => !seen.includes(x.id));
  return (
    <AnimatePresence>
      {b && (
        <m.div key={b.id} role="status" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3, ease: EASE }}
          className="mb-6 flex items-start gap-3 border border-accent bg-surface-elevated p-4">
          <Megaphone size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
          <div className="flex-1"><p className="font-semibold">{b.title}</p>{b.body && <p className="text-sm text-ink-2">{b.body}</p>}</div>
          <button onClick={() => onDismiss(b.id)} aria-label="Dismiss announcement" className="text-ink-2 hover:text-ink"><X size={16} /></button>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export default function Portal({ route }: { route: string }) {
  const st = useStore();
  const [code, setCode] = useState<string | null>(() => { try { return sessionStorage.getItem(SESSION); } catch { return null; } });
  const me = st.codes.find((c) => c.code === code && c.active) ?? null;
  const [seen, setSeen] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  const signIn = (c: AccessCode) => {
    try { sessionStorage.setItem(SESSION, c.code); } catch { /* memory only */ }
    setCode(c.code);
    if (`portal-${c.role}` !== route) location.hash = `portal-${c.role}`;
  };
  const signOut = () => { try { sessionStorage.removeItem(SESSION); } catch { /* ignore */ } setCode(null); location.hash = 'portal'; };

  if (route.startsWith('projector-')) {
    const back = me ? `#portal-${me.role}` : '#portal';
    return <Projector committee={route.slice(10).toUpperCase()} back={back} />;
  }
  const role = route.slice(7) as Role;
  if (!['delegate', 'chair', 'secretariat'].includes(role)) return <Gate />;
  if (!me || me.role !== role) return <Login role={role} onIn={signIn} />;

  return (
    <div className="min-h-screen bg-surface text-ink" data-surface="paper">
      <header data-surface="inverse" className="sticky top-0 z-30 border-b border-hairline bg-surface">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
          <a href="#portal" className="flex items-center gap-3" aria-label="All portals">
            <Logo variant="white" width={36} />
            <span className="hidden font-serif text-xl tracking-display sm:inline">NORTHMUN I</span>
          </a>
          <span className="meta border border-hairline px-2 py-1 text-ink-2">{roleName[me.role]}</span>
          <span className="ml-auto hidden text-right text-sm md:block"><span className="block">{me.name}</span><span className="meta text-ink-2">{me.committee ?? 'All committees'}</span></span>
          <a href="#top" className="meta hidden text-ink-2 hover:text-ink sm:inline">Public site</a>
          <button onClick={signOut} className="meta inline-flex items-center gap-2 border border-hairline px-3 py-2 hover:border-ink max-md:ml-auto"><LogOut size={14} aria-hidden /> Sign out</button>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
        {me.role !== 'secretariat' && <Banner seen={seen} onDismiss={(id) => setSeen((s) => [...s, id])} />}
        {me.role === 'delegate' && <DelegatePortal me={me} flash={setToast} />}
        {me.role === 'chair' && <ChairPortal me={me} flash={setToast} />}
        {me.role === 'secretariat' && <SecretariatPortal me={me} />}
      </main>
      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-2 px-4 py-5 sm:px-6"><p className="meta text-ink-2">{conference.name} · Resolution Management System</p><Credit /></div>
      </footer>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <m.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.25, ease: EASE }}
              className="pointer-events-auto bg-[#0a0b0d] px-5 py-3 text-sm text-white shadow-xl">{toast}</m.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
