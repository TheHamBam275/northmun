import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Check, Hand, Plus, X } from 'lucide-react';
import { COUNTRIES, flagCode, resolve, suggest } from '../data/countries';
import { MP_NAMES, mpInfo } from '../data/mps';
import { MOTIONS } from '../data/motions';
import {
  answerMotion, answerSpeak, closeRoll, isOnline, markRoll, motionText, openBallot, openRoll, ping, raiseMotion, requestToSpeak, setSpeakers, setTimer, useStore,
  type AccessCode, type RollMark,
} from '../services/portalStore';
import { EASE } from '../components/ui';
import { Pill, btnLine, btnSolid, committeeOf, inputCls } from './kit';
import { rosterOf } from './Vote';

/** A small flag image after a country name (flag emoji do not draw on Windows, so these are images). Hidden if the country has none. */
export function Flag({ name, className = '' }: { name: string; className?: string }) {
  const mp = mpInfo(name);
  if (mp) return <span className="ml-2 text-sm font-normal normal-case text-ink-2">{mp.party} · {mp.constituency}</span>;
  const c = flagCode(name);
  if (!c) return null;
  return <img src={`https://flagcdn.com/w40/${c}.png`} srcSet={`https://flagcdn.com/w80/${c}.png 2x`} width={24} height={18} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} className={`inline-block h-[18px] w-6 border border-black/20 object-cover ${className}`} />;
}

/** Countries the committee can draw on: its own list (weekly) or every UN member (conference). */
export const poolOf = (committee: string) => { const cs = committeeOf(committee)?.countries; return cs?.length ? cs : committee === 'HOC' ? MP_NAMES : cs ?? COUNTRIES; };

/**
 * A text box that guesses the country as you type ("fra" → France).
 * multi: comma-separated list (submitters); otherwise a single country, picked into onPick.
 */
export function CountryInput({ value, onChange, pool, multi, onPick, placeholder, label }: {
  value: string; onChange: (v: string) => void; pool: string[]; multi?: boolean; onPick?: (c: string) => void; placeholder?: string; label?: string;
}) {
  const [hi, setHi] = useState(0);
  const [focus, setFocus] = useState(false);
  const cut = multi ? value.lastIndexOf(',') + 1 : 0;
  const token = value.slice(cut).trim();
  const taken = multi ? value.split(',').map((x) => x.trim().toLowerCase()) : [];
  const opts = useMemo(() => suggest(token, pool, 8).filter((c) => !taken.includes(c.toLowerCase())).slice(0, 6), [token, pool, value]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = focus && opts.length > 0 && !(opts.length === 1 && opts[0].toLowerCase() === token.toLowerCase());
  useEffect(() => setHi(0), [token]);
  // Leaving the box turns "fra" into France when only one country fits; anything else stays as typed.
  const tidy = () => {
    setFocus(false);
    if (onPick) return;
    const parts = value.split(',').map((x) => x.trim()).filter(Boolean).map((x) => resolve(x, pool) ?? x);
    const next = multi ? parts.join(', ') : parts[0] ?? '';
    if (next !== value.trim()) onChange(next);
  };
  const pick = (c: string) => {
    if (onPick) { onPick(c); onChange(''); }
    else onChange(multi ? `${value.slice(0, cut)}${cut ? ' ' : ''}${c}, ` : c);
    setHi(0);
  };
  return (
    <div className="relative">
      <input value={value} placeholder={placeholder} aria-label={label} autoComplete="off" className={inputCls}
        onChange={(e) => { onChange(e.target.value); setHi(0); }} onFocus={() => setFocus(true)} onBlur={() => setTimeout(tidy, 120)}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === 'Escape') { e.preventDefault(); setFocus(false); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % opts.length); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h + opts.length - 1) % opts.length); }
          else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(opts[hi] ?? opts[0]); }
        }} />
      {open && (
        <ul role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-auto border border-ink bg-surface-elevated shadow-lg">
          {opts.map((c, i) => (
            <li key={c} role="option" aria-selected={i === hi}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); pick(c); }} className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-[15px] ${i === hi ? 'bg-[var(--border-hairline)]' : 'hover:bg-[var(--border-hairline)]'}`}>{mpInfo(c) ? <span>{c}<span className="block text-xs text-ink-2">{mpInfo(c)!.party} · {mpInfo(c)!.constituency}</span></span> : <><Flag name={c} />{c}</>}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Chair: speakers' list ---------- */

export function Speakers({ committee, who, big = false }: { committee: string; who: string; big?: boolean }) {
  const st = useStore();
  const q = st.speakers[committee] ?? [];
  const req = st.speakReq?.[committee] ?? [];
  const [v, setV] = useState('');
  const add = (c: string) => { c = c.trim(); if (c && !q.includes(c)) setSpeakers(committee, [...q, c]); };
  const submit = (e: FormEvent) => { e.preventDefault(); const g = resolve(v, poolOf(committee)) ?? resolve(v); if (g) { add(g); setV(''); } };
  const next = () => {
    setSpeakers(committee, q.slice(1));
    const t = st.timers[committee];
    if (st.sessions[committee] === 'Moderated Caucus' && t) {
      // each speaker gets the full speaking time again, started straight away
      setTimer(committee, { ...t, endsAt: Date.now() + t.duration, left: t.duration });
    }
  };
  return (
    <section data-tour={big ? undefined : 'speakers'} className={`border border-hairline bg-surface-elevated ${big ? 'p-6 sm:p-8' : 'p-5'}`}>
      <div className="flex items-center justify-between">
        <h3 className="meta text-ink-2">Speakers' list</h3>
        <button onClick={next} disabled={!q.length} className="meta text-accent disabled:opacity-40">Next speaker →</button>
      </div>
      {req.length > 0 && (
        <div className="mt-3 border border-accent p-3">
          <p className="meta text-accent">Asking to speak ({req.length})</p>
          <ul className="mt-2 space-y-1">
            {req.map((c) => (
              <li key={c} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2"><Hand size={14} aria-hidden className="text-accent" />{c}<Flag name={c} /></span>
                <span className="flex gap-1">
                  <button onClick={() => answerSpeak(committee, c, true, who)} aria-label={`Approve ${c}`} className={`${btnSolid} !px-2.5 !py-1.5`}><Check size={14} /></button>
                  <button onClick={() => answerSpeak(committee, c, false, who)} aria-label={`Decline ${c}`} className={`${btnLine} !px-2.5 !py-1.5`}><X size={14} /></button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ol className={`mt-3 ${big ? 'space-y-2 text-2xl' : 'space-y-1'}`}>
        <AnimatePresence initial={false}>
          {q.map((s, i) => (
            <m.li key={s + i} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.2 }}
              className={`flex items-center justify-between ${big ? 'px-4 py-3' : 'px-2 py-1.5'} ${i === 0 ? 'bg-surface font-semibold' : ''}`}>
              <span className={`flex items-center ${big ? 'gap-4' : 'gap-2'}`}><span className="font-mono text-ink-2">{i + 1}</span>{big && !mpInfo(s) && <Flag name={s} className="!h-8 !w-11" />}{s}{(!big || mpInfo(s)) && <Flag name={s} />}{i === 0 && <span className="meta ml-2 text-accent">speaking</span>}</span>
              <button onClick={() => setSpeakers(committee, q.filter((_, j) => j !== i))} aria-label={`Remove ${s}`} className="text-ink-2 hover:text-ink"><X size={14} /></button>
            </m.li>
          ))}
        </AnimatePresence>
      </ol>
      {!q.length && <p className="text-sm text-ink-2">The list is empty.</p>}
      <form onSubmit={submit} className="mt-3 flex gap-1">
        <div className="flex-1"><CountryInput value={v} onChange={setV} pool={poolOf(committee)} onPick={add} placeholder="Add a country" label="Add a country" /></div>
        <button className={btnLine} aria-label="Add"><Plus size={14} /></button>
      </form>
    </section>
  );
}

/* ---------- Chair: roll call + who is online ---------- */

const MARKS: [RollMark, string, string][] = [['present', 'Present', 'bg-[#22a447] text-white'], ['voting', 'Present and voting', 'bg-[#1260B7] text-white'], ['absent', 'Absent', 'bg-[#e0262d] text-white']];

export function RollCall({ committee, who }: { committee: string; who: string }) {
  const st = useStore();
  const roll = st.roll?.[committee];
  const pres = st.presence?.[committee] ?? {};
  const names = [...new Set([...rosterOf(st, committee), ...Object.keys(pres), ...Object.keys(roll?.marks ?? {})])].sort((a, b) => a.localeCompare(b));
  const count = (k: RollMark) => names.filter((c) => roll?.marks[c] === k).length;
  const online = names.filter((c) => isOnline(pres[c])).length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {roll?.open
          ? <button onClick={() => closeRoll(committee, who)} className={btnSolid}>Close roll call</button>
          : <button onClick={() => openRoll(committee, who)} className={btnSolid}>{roll ? 'Start a new roll call' : 'Open roll call'}</button>}
        <p className="text-sm text-ink-2">{roll?.open ? 'Delegates can answer Present or Present and voting on their own screens. Mark the rest yourself.' : 'Opening the roll call asks every delegate to answer on their screen.'}</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[['Present', count('present')], ['Present and voting', count('voting')], ['Absent', count('absent')], ['Online now', `${online} / ${names.length}`]].map(([l, n]) => (
          <div key={l} className="border border-hairline bg-surface-elevated p-3"><p className="meta text-ink-2">{l}</p><p className="mt-1 font-serif text-3xl">{n}</p></div>
        ))}
      </div>
      {names.length === 0 && <p className="py-10 text-center text-ink-2">No delegations yet. Delegates appear here as they sign in.</p>}
      <ul className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-hairline">
        {names.map((c) => {
          const on = isOnline(pres[c]); const mk = roll?.marks[c];
          return (
            <li key={c} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="flex min-w-0 flex-1 basis-48 items-center gap-2">
                <span aria-label={on ? 'online' : 'offline'} className={`h-2.5 w-2.5 shrink-0 rounded-full ${on ? 'bg-[#22a447]' : 'bg-[var(--border-hairline)]'}`} />
                <span className="min-w-0"><span className="block truncate font-semibold">{c}</span><span className="meta block truncate text-ink-2">{pres[c]?.name ?? 'Not signed in'}</span></span>
              </span>
              <span className="flex gap-1">
                {MARKS.map(([k, l, cls]) => (
                  <button key={k} aria-pressed={mk === k} onClick={() => markRoll(committee, c, mk === k ? null : k, who)}
                    className={`meta border px-2.5 py-2 ${mk === k ? `${cls} border-transparent` : 'border-hairline text-ink-2 hover:border-ink'}`}>{k === 'voting' ? 'P + V' : l}</button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Slides up on a delegate's screen while the Chair's roll call is open. */
export function RollSheet({ me }: { me: AccessCode }) {
  const st = useStore();
  const roll = st.roll?.[me.committee ?? ''];
  const country = me.delegation;
  const mine = country ? roll?.marks[country] : undefined;
  const voting = !!st.ballots?.[me.committee ?? '']?.open;
  return (
    <AnimatePresence>
      {roll?.open && country && !voting && (
        <m.div role="dialog" aria-label="Roll call" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.4, ease: EASE }}
          className="fixed inset-x-0 bottom-0 z-[74] border-t-4 border-accent bg-[#0a0b0d] p-4 pb-6 text-white shadow-[0_-12px_40px_rgba(0,0,0,.5)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[440px] sm:border-4 sm:pb-4">
          <p className="meta text-[#5B9BEA]">Roll call · {country}</p>
          <p className="mt-1 font-serif text-xl">Is your delegation here?</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {MARKS.slice(0, 2).map(([k, l, cls]) => (
              <button key={k} onClick={() => markRoll(me.committee!, country, k)} aria-pressed={mine === k}
                className={`min-h-[64px] border-2 px-2 py-3 text-sm font-extrabold uppercase active:scale-95 ${mine === k ? `${cls} border-white` : 'border-white/30'}`}>{l}</button>
            ))}
          </div>
          <p className="mt-3 text-center text-sm text-white/70">{mine ? `You are marked ${mine === 'voting' ? 'present and voting' : 'present'}. You can change it until the Chair closes the roll call.` : 'Choose one.'}</p>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/** Keeps the Chair's "online now" list honest: a small write every 45 s while the delegate has the portal open. */
export function useHeartbeat(me: AccessCode) {
  const c = me.committee, d = me.delegation;
  useEffect(() => {
    if (!c || !d) return;
    const on = () => void ping(c, d, me.name);
    const off = () => void ping(c, d, me.name, false);
    on();
    const id = setInterval(() => { if (!document.hidden) on(); }, 45_000);
    const vis = () => (document.hidden ? off() : on());
    document.addEventListener('visibilitychange', vis); addEventListener('pagehide', off);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', off); off(); };
  }, [c, d, me.name]);
}

/* ---------- Delegate: ask to speak ---------- */

export function SpeakBar({ me }: { me: AccessCode }) {
  const st = useStore();
  const c = me.committee ?? '', d = me.delegation ?? '';
  const q = st.speakers[c] ?? [];
  const pos = q.indexOf(d);
  const asked = (st.speakReq?.[c] ?? []).includes(d);
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 border border-hairline bg-surface-elevated px-4 py-3">
      <span className="meta text-ink-2">Speakers' list</span>
      <span className="min-w-0 flex-1 basis-40 truncate text-sm">{q.length ? q.slice(0, 4).map((x, i) => <span key={x} className="mr-4 inline-flex items-center gap-1.5">{i + 1}. {x}<Flag name={x} /></span>) : 'Nobody yet.'}</span>
      {d && (pos >= 0
        ? <span className="meta text-accent">You are #{pos + 1}{pos === 0 ? ' · speaking' : ''}</span>
        : asked ? <span className="meta text-ink-2">Request sent. Waiting for the Chair.</span>
          : <button onClick={() => requestToSpeak(c, d)} className={btnSolid}><Hand size={14} aria-hidden /> Ask to speak</button>)}
    </div>
  );
}

/* ---------- Chair: motions ---------- */

export function MotionsChair({ committee, who, flash }: { committee: string; who: string; flash: (m: string) => void }) {
  const list = [...(useStore().motions?.[committee] ?? [])].reverse();
  const kind = (t: string) => MOTIONS.find((k) => k.type === t);
  return (
    <div>
      {list.length === 0 && <p className="py-16 text-center text-ink-2">No motions yet. Delegates raise them from the Motions tab on their screens.</p>}
      <ul className="space-y-3">
        {list.map((x) => (
          <li key={x.id} className="border border-hairline bg-surface-elevated p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{motionText(x)}</p><Pill s={x.status} /></div>
            {x.status === 'Proposed' && (
              <div className="mt-3 flex flex-wrap gap-2">
                {kind(x.type)?.vote
                  ? <button onClick={() => { openBallot(committee, who, x.id); flash('Voting opened. Delegates are voting on their screens.'); }} className={btnSolid}>Put to a vote</button>
                  : <button onClick={() => answerMotion(committee, x.id, 'Noted', who)} className={btnSolid}>Acknowledge</button>}
                <button onClick={() => answerMotion(committee, x.id, 'Dismissed', who)} className={btnLine}>Dismiss</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Delegate: raise a motion ---------- */

export function MotionsDelegate({ me }: { me: AccessCode }) {
  const c = me.committee ?? '', d = me.delegation ?? '';
  const list = [...(useStore().motions?.[c] ?? [])].reverse();
  const [pick, setPick] = useState<string | null>(null);
  const [f, setF] = useState({ minutes: '10', speaking: '60', topic: '' });
  const [sent, setSent] = useState('');
  const k = MOTIONS.find((x) => x.type === pick);
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!k || !d) return;
    raiseMotion({ committee: c, type: k.type, by: d, minutes: k.fields.includes('minutes') ? Number(f.minutes) || undefined : undefined, speaking: k.fields.includes('speaking') ? Number(f.speaking) || undefined : undefined, topic: k.fields.includes('topic') ? f.topic.trim() || undefined : undefined });
    setSent(`${k.label} sent to the Chair.`); setPick(null);
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <h2 className="text-3xl">Raise a motion</h2>
        <p className="mt-1 text-ink-2">Choose one. The Chair puts it to the committee, and everyone votes on their screen.</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {MOTIONS.map((x) => (
            <button key={x.type} onClick={() => { setPick(x.type); setSent(''); }} aria-pressed={pick === x.type}
              className={`border p-4 text-left transition-colors ${pick === x.type ? 'border-accent bg-[var(--border-hairline)]' : 'border-hairline bg-surface-elevated hover:border-ink'}`}>
              <span className="block font-semibold">{x.label}</span><span className="mt-1 block text-sm text-ink-2">{x.hint}</span>
              <span className="meta mt-2 block text-ink-2">{x.vote ? 'Needs a vote' : 'The Chair rules'}</span>
            </button>
          ))}
        </div>
        {k && (
          <form onSubmit={send} className="mt-5 space-y-4 border border-accent bg-surface-elevated p-5">
            <p className="font-semibold">{k.label}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {k.fields.includes('minutes') && <label className="block"><span className="meta text-ink-2">Total minutes</span><input inputMode="numeric" className={inputCls} value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value.replace(/\D/g, '') })} /></label>}
              {k.fields.includes('speaking') && <label className="block"><span className="meta text-ink-2">Seconds per speaker</span><input inputMode="numeric" className={inputCls} value={f.speaking} onChange={(e) => setF({ ...f, speaking: e.target.value.replace(/\D/g, '') })} /></label>}
              {k.fields.includes('topic') && <label className="block sm:col-span-3"><span className="meta text-ink-2">{k.vote ? 'Topic' : 'Details'}</span><input className={inputCls} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></label>}
            </div>
            <button className={`${btnSolid} w-full py-3.5`} disabled={!d}>Raise motion</button>
          </form>
        )}
        {sent && <p role="status" className="mt-4 text-sm text-accent">{sent}</p>}
      </div>
      <aside className="self-start">
        <h3 className="meta text-ink-2">Motions in {c}</h3>
        {list.length === 0 && <p className="mt-3 text-sm text-ink-2">None yet.</p>}
        <ul className="mt-3 space-y-2">
          {list.map((x) => <li key={x.id} className="border border-hairline bg-surface-elevated p-3 text-sm"><p>{motionText(x)}</p><div className="mt-2"><Pill s={x.status} /></div></li>)}
        </ul>
      </aside>
    </div>
  );
}
