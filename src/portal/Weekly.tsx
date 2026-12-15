import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, ArrowRight, Copy, Gavel, LogOut, Plus, Trash2, Users, X } from 'lucide-react';
import { EASE, Logo } from '../components/ui';
import type { Committee } from '../data/conference';
import { CONF_KEY, emptyState, useScope, type AccessCode } from '../services/portalStore';
import {
  G20, UNSC, assign, codeOf, createSession, currentId, joinSession, register, removeMember, roleOf, setCommittees, signIn, signInChair, signOut, useWeekly,
  type Account, type WCommittee, type WRole, type WSession,
} from '../services/weeklyStore';
import { ChairPortal } from './Chair';
import { DelegatePortal } from './Delegate';
import { Projector } from './Projector';
import { Drawer, Field, btnLine, btnSolid, inputCls, setScopeInfo } from './kit';

void CONF_KEY;
const ROOM = 'northmun-weekly-room';
const getRoom = () => { try { return sessionStorage.getItem(ROOM); } catch { return null; } };
const setRoom = (c: string | null) => { try { c ? sessionStorage.setItem(ROOM, c) : sessionStorage.removeItem(ROOM); } catch { /* memory only */ } };

const toCommittee = (c: WCommittee): Committee => ({
  code: c.code, title: c.title, tier: 'Intermediate', topic: c.topic ?? '', delegation: `${c.countries.length} delegations`,
  brief: c.topic ?? '', agenda: [c.topic || 'Topic set by the Chair'], dais: [], countries: c.countries,
});

function Shell({ acct, onOut, children, toast }: { acct?: Account; onOut?: () => void; children: React.ReactNode; toast?: string }) {
  return (
    <div className="min-h-screen bg-surface text-ink" data-surface="paper">
      <header data-surface="inverse" className="sticky top-0 z-30 border-b border-hairline bg-surface">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
          <a href="#portal" className="flex items-center gap-3" aria-label="All portals"><Logo variant="white" width={36} /><span className="hidden font-serif text-xl tracking-display sm:inline">NORTHMUN</span></a>
          <span className="meta border border-hairline px-2 py-1 text-ink-2">Weekly MUN</span>
          {acct && <span className="ml-auto hidden text-sm md:block">{acct.name}</span>}
          {acct && <button onClick={onOut} className="meta inline-flex items-center gap-2 border border-hairline px-3 py-2 hover:border-ink max-md:ml-auto"><LogOut size={14} aria-hidden /> Sign out</button>}
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
        <AnimatePresence>{toast && <m.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className="bg-[#0a0b0d] px-5 py-3 text-sm text-white shadow-xl">{toast}</m.p>}</AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- account ---------- */
function ChairAuth({ onIn }: { onIn: () => void }) {
  const [err, setErr] = useState('');
  const go = async (v: string) => { const r = await signInChair(v); if (r) setErr(r); else onIn(); };
  return (
    <div data-surface="inverse" className="grid min-h-screen place-items-center bg-surface px-5 py-10 text-ink">
      <div className="w-full max-w-md">
        <a href="#weekly" className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> Weekly MUN</a>
        <div className="mt-6 border border-hairline bg-surface-elevated px-5 py-8 text-center sm:p-10">
          <Logo variant="white" width={64} className="mx-auto" />
          <h1 className="mt-5 text-4xl">Chair portal</h1>
          <p className="mt-1 text-ink-2">Weekly MUN. Enter your six-digit chair code.</p>
          <input autoFocus inputMode="numeric" maxLength={6} aria-label="Six-digit chair code" className={`${inputCls} mt-8 text-center font-mono text-2xl tracking-[0.5em]`}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = v; setErr(''); if (v.length === 6) void go(v); }} />
          <p role="alert" className="mt-3 min-h-[1.5em] text-sm text-[var(--diff-strike-ink)]">{err}</p>
        </div>
      </div>
    </div>
  );
}

function Auth({ role, onIn }: { role: WRole; onIn: () => void }) {
  const [mode, setMode] = useState<'in' | 'new'>('in');
  const [name, setName] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const r = mode === 'in' ? await signIn(name, pw, role) : await register(name, pw, role);
    setBusy(false);
    if (r) setErr(r); else onIn();
  };
  return (
    <div data-surface="inverse" className="grid min-h-screen place-items-center bg-surface px-5 py-10 text-ink">
      <div className="w-full max-w-md">
        <a href="#weekly" className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> Weekly MUN</a>
        <form onSubmit={go} className="mt-6 border border-hairline bg-surface-elevated px-5 py-8 sm:p-10">
          <Logo variant="white" width={64} className="mx-auto" />
          <h1 className="mt-5 text-center text-4xl">{role === 'chair' ? 'Chair portal' : 'Delegate portal'}</h1>
          <p className="mt-1 text-center text-ink-2">Weekly MUN</p>
          <div role="tablist" className="mt-6 grid grid-cols-2 border border-hairline">
            {([['in', 'Sign in'], ['new', 'Create account']] as const).map(([id, l]) => (
              <button type="button" key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setErr(''); }} className={`meta py-3 ${mode === id ? 'bg-cta text-cta-ink' : 'text-ink-2'}`}>{l}</button>
            ))}
          </div>
          <div className="mt-6 space-y-4">
            <Field label="Full name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></Field>
            <Field label="Password" hint={mode === 'new' ? 'At least 6 characters.' : undefined}><input type="password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required /></Field>
          </div>
          <p role="alert" className="mt-3 min-h-[1.5em] text-sm text-[var(--diff-strike-ink)]">{err}</p>
          <button disabled={busy} className={`${btnSolid} mt-2 w-full py-3.5`}>{mode === 'in' ? 'Sign in' : 'Create my account'}</button>
        </form>
      </div>
    </div>
  );
}

/* ---------- committees + countries ---------- */
const PRESETS: [string, string, string][] = [['UNSC', 'United Nations Security Council', ''], ['UNDP', 'United Nations Development Programme', ''], ['HOC', 'House of Commons', ''], ['G20', 'G20 Summit', '']];

export function CommitteesEditor({ value, onChange }: { value: WCommittee[]; onChange: (v: WCommittee[]) => void }) {
  const [custom, setCustom] = useState<Record<string, string>>({});
  const upd = (code: string, f: (c: WCommittee) => WCommittee) => onChange(value.map((c) => (c.code === code ? f(c) : c)));
  const addMany = (code: string, list: string[]) => upd(code, (c) => ({ ...c, countries: [...c.countries, ...list.filter((x) => !c.countries.some((y) => y.toLowerCase() === x.toLowerCase()))] }));
  const add = (title: string, fixed?: string) => {
    const taken = value.map((c) => c.code);
    onChange([...value, { code: fixed && !taken.includes(fixed) ? fixed : codeOf(title, taken), title, countries: [] }]);
  };
  return (
    <div className="space-y-5">
      {value.map((c) => (
        <section key={c.code} className="border border-hairline bg-surface-elevated p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-accent">{c.code}</span>
            <input aria-label="Committee name" className={inputCls} value={c.title} onChange={(e) => upd(c.code, (x) => ({ ...x, title: e.target.value }))} />
            <button onClick={() => onChange(value.filter((x) => x.code !== c.code))} aria-label={`Remove ${c.title}`} className={btnLine}><Trash2 size={14} /></button>
          </div>
          <input aria-label="Topic" placeholder="Topic or agenda (optional)" className={`${inputCls} mt-2`} value={c.topic ?? ''} onChange={(e) => upd(c.code, (x) => ({ ...x, topic: e.target.value }))} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button onClick={() => addMany(c.code, UNSC)} className={btnLine}><Plus size={14} aria-hidden /> All Security Council countries</button>
            <button onClick={() => addMany(c.code, G20)} className={btnLine}><Plus size={14} aria-hidden /> All G20</button>
            {c.countries.length > 0 && <button onClick={() => upd(c.code, (x) => ({ ...x, countries: [] }))} className={btnLine}>Clear</button>}
          </div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = (custom[c.code] ?? '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean); if (v.length) addMany(c.code, v); setCustom({ ...custom, [c.code]: '' }); }}>
            <input aria-label="Add custom countries" placeholder="Add a country (or several, separated by commas)" className={inputCls} value={custom[c.code] ?? ''} onChange={(e) => setCustom({ ...custom, [c.code]: e.target.value })} />
            <button className={btnSolid}>Add</button>
          </form>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`${c.title} countries`}>
            {c.countries.map((x) => (
              <li key={x} className="inline-flex items-center gap-1 border border-hairline bg-surface px-2 py-1 text-sm">
                {x}<button onClick={() => upd(c.code, (cc) => ({ ...cc, countries: cc.countries.filter((y) => y !== x) }))} aria-label={`Remove ${x}`} className="text-ink-2 hover:text-ink"><X size={12} /></button>
              </li>
            ))}
            {!c.countries.length && <li className="text-sm text-ink-2">No countries yet.</li>}
          </ul>
          <p className="meta mt-2 text-ink-2">{c.countries.length} countries</p>
        </section>
      ))}
      <div>
        <p className="meta text-ink-2">Add a committee</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESETS.map(([code, title]) => <button key={code} onClick={() => add(title, code)} className={btnLine}><Plus size={14} aria-hidden /> {title}</button>)}
          <button onClick={() => add('Custom committee')} className={btnLine}><Plus size={14} aria-hidden /> Custom committee</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- home ---------- */
function Home({ acct, open, toast }: { acct: Account; open: (code: string) => void; toast: (m: string) => void }) {
  const w = useWeekly();
  const [code, setCode] = useState(''); const [err, setErr] = useState('');
  const [view, setView] = useState<'home' | 'build'>('home');
  const [title, setTitle] = useState(''); const [cs, setCs] = useState<WCommittee[]>([]);
  const chair = roleOf(acct) === 'chair';
  const mine = w.sessions.filter((s) => s.hostId === acct.id || s.members.some((x) => x.accountId === acct.id)).sort((a, b) => b.createdAt - a.createdAt);
  const join = async (e: FormEvent) => { e.preventDefault(); const r = await joinSession(code, acct); if (r) setErr(r); else open(code.trim()); };
  const make = () => {
    if (!cs.length) { setErr('Add at least one committee first.'); return; }
    const c = createSession(acct.id, title, cs); toast(`Session ${c} created. Share this code with your delegates.`); open(c);
  };
  if (view === 'build') {
    return (
      <div className="mx-auto max-w-3xl">
        <button onClick={() => { setView('home'); setErr(''); }} className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> Back</button>
        <h1 className="mt-4 text-4xl">Host a session</h1>
        <p className="mt-2 text-ink-2">Name it, choose the committees and fill them with countries. You can change all of this later.</p>
        <div className="mt-6"><Field label="Session name"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 12 · Tuesday lunch" /></Field></div>
        <div className="mt-6"><CommitteesEditor value={cs} onChange={setCs} /></div>
        <p role="alert" className="mt-3 min-h-[1.5em] text-sm text-[var(--diff-strike-ink)]">{err}</p>
        <button onClick={make} className={`${btnSolid} mt-2 w-full py-3.5`}>Create session and get the code</button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-4xl sm:text-5xl">Welcome, {acct.name.split(' ')[0]}.</h1>
      <div className={`mt-8 grid gap-px border border-hairline bg-[var(--border-hairline)] ${chair ? '' : 'mx-auto max-w-xl'}`}>
        {!chair && <form onSubmit={join} className="bg-surface-elevated p-6 sm:p-8">
          <h2 className="text-3xl">Join a session</h2>
          <p className="mt-2 text-ink-2">Enter the six-digit code from your chair. They will then give you a country.</p>
          <input inputMode="numeric" maxLength={6} aria-label="Session code" placeholder="000000" className={`${inputCls} mt-5 text-center font-mono text-2xl tracking-[0.4em]`} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(''); }} />
          <p role="alert" className="mt-2 min-h-[1.5em] text-sm text-[var(--diff-strike-ink)]">{err}</p>
          <button disabled={code.length !== 6} className={`${btnSolid} mt-1 w-full py-3.5`}>Join</button>
        </form>}
        {chair && <div className="bg-surface-elevated p-6 sm:p-8">
          <h2 className="text-3xl">Host a session</h2>
          <p className="mt-2 text-ink-2">Pick the committees and countries, get a code and run the room as the Chair.</p>
          <button onClick={() => setView('build')} className={`${btnSolid} mt-8 w-full py-3.5`}><Plus size={14} aria-hidden /> Create a session</button>
        </div>}
      </div>
      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="meta text-ink-2">Your sessions</h2>
          <ul className="mt-3 divide-y divide-[var(--border-hairline)] border border-hairline">
            {mine.map((s) => {
              const host = s.hostId === acct.id; const me = s.members.find((x) => x.accountId === acct.id);
              return (
                <li key={s.code}>
                  <button onClick={() => open(s.code)} className="flex w-full items-center justify-between gap-3 bg-surface-elevated px-4 py-3.5 text-left hover:bg-surface">
                    <span><span className="block font-semibold">{s.name}</span><span className="meta text-ink-2">{host ? 'Chair' : me?.country ? `${me.country} · ${me.committee}` : 'Waiting for a country'}</span></span>
                    <span className="font-mono tracking-[0.2em] text-accent">{s.code}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------- room ---------- */
function People({ s, onClose }: { s: WSession; onClose: () => void }) {
  const taken = new Set(s.members.filter((x) => x.country).map((x) => `${x.committee}|${x.country}`));
  return (
    <Drawer title="Delegates" onClose={onClose}>
      <div className="p-5">
        <p className="text-ink-2">Share code <span className="font-mono text-accent">{s.code}</span>. Pick a country for each delegate who has joined.</p>
        {!s.members.length && <p className="mt-8 text-center text-ink-2">Nobody has joined yet.</p>}
        <ul className="mt-5 space-y-3">
          {s.members.map((x) => (
            <li key={x.accountId} className="border border-hairline bg-surface-elevated p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{x.name}</span>
                <button onClick={() => removeMember(s.code, x.accountId)} aria-label={`Remove ${x.name}`} className="text-ink-2 hover:text-ink"><X size={14} /></button>
              </div>
              <select aria-label={`Country for ${x.name}`} className={`${inputCls} mt-2`} value={x.country ? `${x.committee}|${x.country}` : ''}
                onChange={(e) => { const [c, ...r] = e.target.value.split('|'); e.target.value ? assign(s.code, x.accountId, c, r.join('|')) : assign(s.code, x.accountId); }}>
                <option value="">Not assigned</option>
                {s.committees.map((c) => (
                  <optgroup key={c.code} label={`${c.code} · ${c.title}`}>
                    {c.countries.filter((k) => !taken.has(`${c.code}|${k}`) || (x.committee === c.code && x.country === k)).map((k) => <option key={k} value={`${c.code}|${k}`}>{k}</option>)}
                  </optgroup>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </div>
    </Drawer>
  );
}

function HostRoom({ s, acct, flash }: { s: WSession; acct: Account; flash: (m: string) => void }) {
  const [com, setCom] = useState(s.committees[0]?.code);
  const [drawer, setDrawer] = useState<'people' | 'setup' | null>(null);
  const waiting = s.members.filter((x) => !x.country).length;
  const active = s.committees.find((c) => c.code === com) ?? s.committees[0];
  const apply = (v: WCommittee[]) => {
    setCommittees(s.code, v);
    s.members.forEach((x) => { if (x.country && !v.find((c) => c.code === x.committee)?.countries.includes(x.country)) assign(s.code, x.accountId); });
  };
  const me: AccessCode | null = active ? { code: 'host', role: 'chair', name: acct.name, committee: active.code, active: true } : null;
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2 border border-hairline bg-surface-elevated p-3">
        <div className="mr-auto min-w-0"><p className="truncate font-semibold">{s.name}</p><p className="meta text-ink-2">Session code <span className="font-mono tracking-[0.2em] text-accent">{s.code}</span></p></div>
        <button onClick={() => { navigator.clipboard?.writeText(s.code).catch(() => undefined); flash('Code copied.'); }} className={btnLine}><Copy size={14} aria-hidden /> Copy code</button>
        <button onClick={() => setDrawer('people')} className={btnSolid}><Users size={14} aria-hidden /> Delegates ({s.members.length}){waiting ? ` · ${waiting} waiting` : ''}</button>
        <button onClick={() => setDrawer('setup')} className={btnLine}>Committees &amp; countries</button>
      </div>
      {s.committees.length > 1 && (
        <div role="tablist" aria-label="Committees" className="mb-5 flex gap-1 overflow-x-auto">
          {s.committees.map((c) => <button key={c.code} role="tab" aria-selected={c.code === active?.code} onClick={() => setCom(c.code)} className={`meta whitespace-nowrap border px-3 py-2 ${c.code === active?.code ? 'border-ink bg-cta text-cta-ink' : 'border-hairline text-ink-2 hover:text-ink'}`}>{c.code}</button>)}
        </div>
      )}
      {me ? <ChairPortal key={me.committee} me={me} flash={flash} /> : <p className="py-16 text-center text-ink-2">This session has no committees. Add one under Committees &amp; countries.</p>}
      <AnimatePresence>
        {drawer === 'people' && <People s={s} onClose={() => setDrawer(null)} />}
        {drawer === 'setup' && <Drawer wide title="Committees & countries" onClose={() => setDrawer(null)}><div className="p-5"><CommitteesEditor value={s.committees} onChange={apply} /></div></Drawer>}
      </AnimatePresence>
    </div>
  );
}

function DelegateRoom({ s, acct, flash }: { s: WSession; acct: Account; flash: (m: string) => void }) {
  const me = s.members.find((x) => x.accountId === acct.id);
  if (!me?.country || !me.committee) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-4xl">You are in {s.name}.</h1>
        <p className="mt-4 text-ink-2">Waiting for the chair to give you a country. This page updates on its own.</p>
        <p className="meta mt-6 text-ink-2">Session code <span className="font-mono tracking-[0.2em] text-accent">{s.code}</span></p>
      </div>
    );
  }
  const as: AccessCode = { code: 'weekly', role: 'delegate', name: acct.name, committee: me.committee, delegation: me.country, active: true };
  return (
    <div>
      <p className="mb-5 meta text-ink-2">{s.name} · {me.committee} · you represent <span className="text-ink">{me.country}</span></p>
      <DelegatePortal me={as} flash={flash} />
    </div>
  );
}

function Room({ s, acct, back, flash }: { s: WSession; acct: Account; back: () => void; flash: (m: string) => void }) {
  // Point the shared portal store at this session's own data before any child reads it.
  useScope(`northmun-weekly-s-${s.code}`, emptyState);
  setScopeInfo(s.committees.map(toCommittee), true);
  return (
    <div>
      <button onClick={back} className="meta mb-4 inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> My sessions</button>
      {s.hostId === acct.id ? <HostRoom s={s} acct={acct} flash={flash} /> : <DelegateRoom s={s} acct={acct} flash={flash} />}
    </div>
  );
}

function WeeklyStart() {
  const cards: [string, string, string, React.ReactNode][] = [
    ['#weekly-chair', 'Chair portal', 'Sign in with your chair code, pick the committees and countries, and run the room.', <Gavel key="g" size={22} strokeWidth={1.5} />],
    ['#weekly-delegate', 'Delegate portal', 'Create an account, join a session with the code from your Chair and vote.', <Users key="u" size={22} strokeWidth={1.5} />],
  ];
  return (
    <div data-surface="inverse" className="grid min-h-screen place-items-center bg-surface px-5 py-10 text-ink">
      <div className="w-full max-w-3xl">
        <a href="#portal" className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft size={14} aria-hidden /> All portals</a>
        <h1 className="mt-8 text-center text-5xl">Weekly MUN</h1>
        <div className="mt-10 grid gap-px border border-hairline bg-[var(--border-hairline)] md:grid-cols-2">
          {cards.map(([href, title, body, icon]) => (
            <a key={href} href={href} className="group flex flex-col bg-surface p-8 transition-colors hover:bg-surface-elevated">
              <span className="grid h-12 w-12 place-items-center border border-hairline text-accent">{icon}</span>
              <h2 className="mt-6 text-3xl">{title}</h2><p className="mt-3 text-ink-2">{body}</p>
              <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold"><span className="link-draw">Sign in</span><ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-1" /></span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Weekly({ route }: { route: string }) {
  const w = useWeekly();
  const [uid, setUid] = useState(currentId());
  const [room, setR] = useState(getRoom());
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);
  const acct = w.accounts.find((a) => a.id === uid);
  const s = w.sessions.find((x) => x.code === room);
  const open = (c: string | null) => { setRoom(c); setR(c); };

  if (!acct) {
    if (route === 'weekly-chair') return <ChairAuth onIn={() => setUid(currentId())} />;
    if (route === 'weekly-delegate') return <Auth role="delegate" onIn={() => setUid(currentId())} />;
    return <WeeklyStart />;
  }
  if (route.startsWith('weekly-projector-') && s) {
    useScope(`northmun-weekly-s-${s.code}`, emptyState);
    setScopeInfo(s.committees.map(toCommittee), true);
    return <Projector committee={route.slice(17).toUpperCase()} back="#weekly" />;
  }
  return (
    <Shell acct={acct} onOut={() => { signOut(); open(null); setUid(null); }} toast={toast}>
      {s ? <Room s={s} acct={acct} back={() => open(null)} flash={setToast} /> : <Home acct={acct} open={open} toast={setToast} />}
    </Shell>
  );
}
