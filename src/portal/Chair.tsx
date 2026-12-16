import { useState, type FormEvent } from 'react';
import { Programme } from './Programme';
import { AnimatePresence, m } from 'framer-motion';
import { HelpCircle, ChevronDown, MonitorPlay, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  nextResCode, passAmendment, saveResolution, setAmendment, setResolution, setSession, setTimer, uid, useStore, getState as useStoreSnapshot, openBallot, cancelBallot, proposeMotion,
  type AccessCode, type Amendment, type Clause, type Preamble, type Resolution, type SessionState,
} from '../services/portalStore';
import { EASE } from '../components/ui';
import { ChairTour, useTour } from './ChairTour';
import { ChairVote } from './Vote';
import { resolve } from '../data/countries';
import { CountryInput, MotionsChair, RollCall, Speakers, poolOf } from './Floor';
import { STATE_INFO, isWeekly, projectorHref, AmendmentCard, Drawer, Field, HistoryDrawer, Pill, ResolutionViewer, btnLine, btnSolid, committeeOf, inputCls, mmss, useTimeLeft } from './kit';

const STATES: SessionState[] = ['In Session', 'Moderated Caucus', 'Unmoderated Caucus', 'Voting Procedure'];
/** Each floor status changes something real: the clock, the speakers' list and what delegates see. */
function goFloor(committee: string, s: SessionState, who: string, flash: (m: string) => void) {
  setSession(committee, s, who);
  if (s === 'Voting Procedure') openBallot(committee, who);
  else if (useStoreSnapshot().ballots?.[committee]?.open) cancelBallot(committee, who);
  const ms = (n: number) => ({ duration: n, endsAt: null as number | null, left: n });
  if (s === 'Moderated Caucus') setTimer(committee, ms(90_000));
  else if (s === 'Unmoderated Caucus') { setTimer(committee, { duration: 600_000, endsAt: Date.now() + 600_000, left: 600_000 }); }
  else if (s === 'In Session') { const t = useStoreSnapshot().timers[committee]; if (t?.endsAt) setTimer(committee, { ...t, endsAt: null, left: Math.max(0, t.endsAt - Date.now()) }); }
  flash(`${committee} is now in ${s}. ${STATE_INFO[s]}`);
}
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function Timer({ committee }: { committee: string }) {
  const t = useStore().timers[committee];
  const left = useTimeLeft(t) ?? 0;
  const set = (duration: number) => setTimer(committee, { duration, endsAt: null, left: duration });
  const play = () => t && setTimer(committee, { ...t, endsAt: Date.now() + left });
  const pause = () => t && setTimer(committee, { ...t, endsAt: null, left });
  const [cm, setCm] = useState(''), [cs, setCs] = useState('');
  const custom = (e: FormEvent) => { e.preventDefault(); const d = ((Number(cm) || 0) * 60 + (Number(cs) || 0)) * 1000; if (d > 0) { set(d); setCm(''); setCs(''); } };
  const pct = t ? (left / t.duration) * 100 : 0;
  return (
    <section data-tour="timer" className="border border-hairline bg-surface-elevated p-5">
      <h3 className="meta text-ink-2">Speaker / caucus timer</h3>
      <p className={`mt-2 font-mono text-6xl tabular-nums ${t && left === 0 ? 'text-[var(--diff-strike-ink)]' : ''}`} style={{ fontVariantNumeric: 'tabular-nums' }} aria-live="off">
        {t ? mmss(left) : '0:00'}
      </p>
      <div className="mt-3 h-1 bg-[var(--border-hairline)]"><div className="h-1 origin-left bg-accent" style={{ transform: `scaleX(${pct / 100})` }} /></div>
      <div className="mt-4 grid grid-cols-4 gap-1">
        {[60, 90, 120, 600].map((s) => <button key={s} onClick={() => set(s * 1000)} className={btnLine}>{mmss(s * 1000)}</button>)}
      </div>
      <form onSubmit={custom} className="mt-2 flex items-center gap-1">
        <input inputMode="numeric" aria-label="Minutes" placeholder="min" value={cm} onChange={(e) => setCm(e.target.value.replace(/\D/g, '').slice(0, 3))} className={`${inputCls} !px-2 text-center`} />
        <span className="font-mono text-ink-2">:</span>
        <input inputMode="numeric" aria-label="Seconds" placeholder="sec" value={cs} onChange={(e) => setCs(e.target.value.replace(/\D/g, '').slice(0, 2))} className={`${inputCls} !px-2 text-center`} />
        <button className={btnLine} disabled={!(Number(cm) || Number(cs))}>Set time</button>
      </form>
      <div className="mt-2 grid grid-cols-2 gap-1">
        {t?.endsAt ? <button onClick={pause} className={btnSolid}><Pause size={14} aria-hidden /> Pause</button>
          : <button onClick={play} disabled={!t || left === 0} className={btnSolid}><Play size={14} aria-hidden /> Start</button>}
        <button onClick={() => t && set(t.duration)} disabled={!t} className={btnLine}><RotateCcw size={14} aria-hidden /> Reset</button>
      </div>
    </section>
  );
}


function ReturnNote({ onSend }: { onSend: (note: string) => void }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  if (!open) return <button onClick={() => setOpen(true)} className={btnLine}>Return for edits</button>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSend(v.trim()); }} className="flex w-full gap-1">
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="Short note to the delegation" aria-label="Note to the delegation" className={inputCls} />
      <button className={btnSolid}>Send</button>
    </form>
  );
}

function Queue({ me, committee, flash }: { me: AccessCode; committee: string; flash: (m: string) => void }) {
  const st = useStore();
  const ams = st.amendments.filter((a) => a.committee === committee);
  const res = (a: Amendment) => st.resolutions.find((r) => r.id === a.resolutionId);
  const [showClosed, setShowClosed] = useState(false);
  const pass = async (a: Amendment) => { const err = await passAmendment(a.id, me.name); flash(err ?? `${a.code} passed and merged into ${res(a)?.code}.`); };
  const act = (a: Amendment) => {
    const fail = <button onClick={() => setAmendment(a.id, 'Failed', me.name)} className={btnLine}>Mark failed</button>;
    if (a.status === 'Pending Dais Review') return (<>
      <button onClick={() => setAmendment(a.id, 'Approved · Queued', me.name)} className={btnSolid}>Approve &amp; queue</button>
      <button onClick={() => setAmendment(a.id, 'On the Floor', me.name)} className={btnLine}>Bring to floor</button>
      <ReturnNote onSend={(n) => setAmendment(a.id, 'Returned', me.name, n)} />
    </>);
    if (a.status === 'Approved · Queued') return (<>
      <button onClick={() => setAmendment(a.id, 'On the Floor', me.name)} className={btnSolid}>Bring to floor</button>
      {fail}
    </>);
    if (a.status === 'On the Floor') return (<>
      <button onClick={() => pass(a)} className={btnSolid}>Mark passed &amp; apply</button>{fail}
    </>);
    return null;
  };
  const groups: [string, Amendment[]][] = [
    ['On the floor', ams.filter((a) => a.status === 'On the Floor')],
    ['Pending Dais review', ams.filter((a) => a.status === 'Pending Dais Review')],
    ['Approved · queued', ams.filter((a) => a.status === 'Approved · Queued')],
  ];
  const closed = ams.filter((a) => ['Passed', 'Failed', 'Tabled', 'Returned'].includes(a.status));
  return (
    <div className="space-y-10">
      {groups.map(([label, items]) => (
        <section key={label}>
          <h3 className="meta text-ink-2">{label} <span className="text-accent">{items.length}</span></h3>
          <div className="mt-3 grid gap-3 xl:grid-cols-2">
            {items.length ? items.map((a) => <AmendmentCard key={a.id} a={a} r={res(a)} actions={act(a)} />) : <p className="text-sm text-ink-2">None.</p>}
          </div>
        </section>
      ))}
      <section>
        <button onClick={() => setShowClosed((v) => !v)} aria-expanded={showClosed} className="meta inline-flex items-center gap-2 text-ink-2 hover:text-ink">
          Decided ({closed.length}) <ChevronDown size={14} className={`transition-transform ${showClosed ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        {showClosed && <div className="mt-3 grid gap-3 xl:grid-cols-2">{closed.map((a) => <AmendmentCard key={a.id} a={a} r={res(a)} />)}</div>}
      </section>
    </div>
  );
}

export function Builder({ committee, base, defaultSub, onDone }: { committee: string; base?: Resolution; defaultSub?: string; onDone: (r: Resolution) => void }) {
  const c = committeeOf(committee)!;
  const [title, setTitle] = useState(base?.title ?? '');
  const [topic, setTopic] = useState(base?.topic ?? 1);
  const [sub, setSub] = useState(base?.submitters.join(', ') ?? defaultSub ?? '');
  const [co, setCo] = useState(base?.cosubmitters.join(', ') ?? '');
  const [pre, setPre] = useState<Preamble[]>(base?.preamble ?? [{ verb: 'Recognising', text: '' }]);
  const [ops, setOps] = useState<Clause[]>(base?.operative ?? [{ id: uid(), verb: 'Calls upon', text: '' }]);
  const [err, setErr] = useState('');
  const save = (e: FormEvent) => {
    e.preventDefault();
    const p = pre.filter((x) => x.text.trim()), o = ops.filter((x) => x.text.trim());
    if (title.trim().length < 6 || !list(sub).length || !o.length) return setErr('Add a title, at least one submitter and one operative clause.');
    const pool = poolOf(committee), fix = (s: string) => list(s).map((x) => resolve(x, pool) ?? x);
    const bad = [...fix(sub), ...fix(co)].find((x) => !pool.includes(x));
    if (bad) return setErr(`"${bad}" is not a country in this committee. Pick it from the list.`);
    onDone({
      id: base?.id ?? uid(), committee, code: base?.code ?? nextResCode(committee, topic), title: title.trim(), topic, status: base?.status ?? 'Draft',
      approved: base?.approved ?? false, submitters: fix(sub), cosubmitters: fix(co),
      preamble: p, operative: o.map((x) => ({ ...x, subs: x.subs?.filter(Boolean).length ? x.subs.filter(Boolean) : undefined })),
      version: base?.version ?? 0, history: base?.history ?? [], at: base?.at ?? Date.now(),
    });
  };
  const row = 'grid gap-2 sm:grid-cols-[170px_1fr_auto]';
  return (
    <form onSubmit={save} className="space-y-6">
      <Field label="Title"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="Agenda topic">
        <select className={inputCls} value={topic} onChange={(e) => setTopic(Number(e.target.value))} disabled={!!base}>
          {c.agenda.map((a, i) => <option key={a} value={i + 1}>Topic {i + 1}: {a}</option>)}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Submitters"><CountryInput multi pool={poolOf(committee)} value={sub} onChange={setSub} placeholder="Start typing, e.g. fra" /></Field>
        <Field label="Co-submitters"><CountryInput multi pool={poolOf(committee)} value={co} onChange={setCo} placeholder="Start typing, e.g. bra" /></Field>
      </div>
      <fieldset className="space-y-2">
        <legend className="meta text-ink-2">Preambulatory clauses</legend>
        {pre.map((p, i) => (
          <div key={i} className={row}>
            <input aria-label="Verb" className={`${inputCls} italic`} value={p.verb} onChange={(e) => setPre(pre.map((x, j) => (j === i ? { ...x, verb: e.target.value } : x)))} />
            <input aria-label="Text" className={inputCls} value={p.text} onChange={(e) => setPre(pre.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
            <button type="button" onClick={() => setPre(pre.filter((_, j) => j !== i))} aria-label="Remove clause" className={btnLine}><Trash2 size={14} /></button>
          </div>
        ))}
        <button type="button" onClick={() => setPre([...pre, { verb: '', text: '' }])} className={btnLine}><Plus size={14} aria-hidden /> Preambulatory clause</button>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="meta text-ink-2">Operative clauses</legend>
        {ops.map((o, i) => (
          <div key={o.id} className="border-l-2 border-hairline pl-3">
            <div className={row}>
              <input aria-label={`Clause ${i + 1} verb`} className={`${inputCls} font-semibold`} value={o.verb} onChange={(e) => setOps(ops.map((x) => (x.id === o.id ? { ...x, verb: e.target.value } : x)))} />
              <textarea aria-label={`Clause ${i + 1} text`} rows={2} className={inputCls} value={o.text} onChange={(e) => setOps(ops.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)))} />
              <button type="button" onClick={() => setOps(ops.filter((x) => x.id !== o.id))} aria-label="Remove clause" className={btnLine}><Trash2 size={14} /></button>
            </div>
            <textarea aria-label={`Clause ${i + 1} sub-clauses`} rows={2} placeholder="Sub-clauses, one per line (optional)" className={`${inputCls} mt-2 text-sm`}
              value={(o.subs ?? []).join('\n')} onChange={(e) => setOps(ops.map((x) => (x.id === o.id ? { ...x, subs: e.target.value.split('\n') } : x)))} />
          </div>
        ))}
        <button type="button" onClick={() => setOps([...ops, { id: uid(), verb: '', text: '' }])} className={btnLine}><Plus size={14} aria-hidden /> Operative clause</button>
      </fieldset>
      {err && <p role="alert" className="text-sm text-[var(--diff-strike-ink)]">{err}</p>}
      <button className={`${btnSolid} w-full py-3.5`}>Save draft</button>
    </form>
  );
}

function Vote({ r, who, onDone }: { r: Resolution; who: string; onDone: (m: string) => void }) {
  const [v, setV] = useState({ for: 0, against: 0, abstain: 0 });
  const record = (e: FormEvent) => {
    e.preventDefault();
    const status = v.for > v.against ? 'Passed' : 'Failed';
    setResolution(r.id, { status, votes: v }, who, `${r.code} ${status} (${v.for}–${v.against}–${v.abstain})`);
    onDone(`${r.code} ${status.toLowerCase()}, ${v.for} to ${v.against} with ${v.abstain} abstaining.`);
  };
  return (
    <form onSubmit={record} className="flex flex-wrap items-end gap-2 border border-hairline bg-surface-elevated p-4">
      <p className="meta w-full text-ink-2">Record the vote</p>
      {(['for', 'against', 'abstain'] as const).map((k) => (
        <label key={k} className="w-24"><span className="meta text-ink-2">{k}</span>
          <input type="number" min={0} className={`${inputCls} mt-1 font-mono`} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(0, Number(e.target.value)) })} />
        </label>
      ))}
      <button className={btnSolid}>Record result</button>
    </form>
  );
}

function Resolutions({ me, committee, flash }: { me: AccessCode; committee: string; flash: (m: string) => void }) {
  const st = useStore();
  const rs = st.resolutions.filter((r) => r.committee === committee);
  const [sel, setSel] = useState<string | null>(null);
  const r = rs.find((x) => x.id === sel) ?? rs[0];
  const [build, setBuild] = useState<Resolution | 'new' | null>(null);
  const [hist, setHist] = useState(false);
  const toFloor = () => {
    rs.filter((x) => x.status === 'On the Floor' && x.id !== r.id).forEach((x) => setResolution(x.id, { status: 'Submitted' }, me.name, `${x.code} taken off the floor`));
    setResolution(r.id, { status: 'On the Floor' }, me.name, `${r.code} brought to the floor`);
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {isWeekly() && <button onClick={() => setBuild('new')} className={btnSolid}><Plus size={14} aria-hidden /> New resolution</button>}
        {rs.map((x) => (
          <button key={x.id} onClick={() => setSel(x.id)} aria-pressed={x.id === r?.id}
            className={`flex items-center gap-2 border px-3 py-2 ${x.id === r?.id ? 'border-ink bg-surface-elevated' : 'border-hairline hover:border-ink'}`}>
            <span className="font-mono text-sm">{x.code}</span><Pill s={x.status} />
          </button>
        ))}
      </div>
      {r ? (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {r.status === 'Draft' && <>
              <button onClick={() => setBuild(r)} className={btnLine}>Edit draft</button>
              {isWeekly()
                ? <button onClick={() => { setResolution(r.id, { status: 'Submitted', approved: true }, me.name, `${r.code} published to delegates`); flash(`${r.code} is now visible to delegates.`); }} className={btnSolid}>Publish to delegates</button>
                : <button onClick={() => { setResolution(r.id, { status: 'Submitted' }, me.name, `${r.code} sent for Secretariat approval`); flash(`${r.code} sent to the Secretariat for approval.`); }} className={btnSolid}>Submit to Secretariat</button>}
            </>}
            {r.status === 'Submitted' && (r.approved
              ? <button onClick={toFloor} className={btnSolid}>Bring to the floor</button>
              : <p className="meta self-center text-[#9a6700]">Awaiting Secretariat approval before it can go to the floor</p>)}
            {r.status === 'On the Floor' && <button onClick={() => setResolution(r.id, { status: 'Submitted' }, me.name, `${r.code} taken off the floor`)} className={btnLine}>Take off the floor</button>}
          </div>
          {r.status === 'On the Floor' && <Vote r={r} who={me.name} onDone={flash} />}
          <ResolutionViewer r={r} onHistory={() => setHist(true)} />
        </div>
      ) : <p className="py-16 text-center text-ink-2">No resolutions in this committee yet.</p>}
      <AnimatePresence>
        {build && (
          <Drawer wide title={build === 'new' ? 'New resolution' : `Edit ${build.code}`} onClose={() => setBuild(null)}>
            <Builder committee={committee} base={build === 'new' ? undefined : build}
              onDone={(nr) => { saveResolution(nr, me.name); setSel(nr.id); setBuild(null); flash(`${nr.code} saved as a draft.`); }} />
          </Drawer>
        )}
        {hist && r && <HistoryDrawer r={r} onClose={() => setHist(false)} />}
      </AnimatePresence>
    </div>
  );
}

export function ChairPortal({ me, flash }: { me: AccessCode; flash: (m: string) => void }) {
  const committee = me.committee!;
  const st = useStore();
  const session = st.sessions[committee] ?? 'In Session';
  const voting = !!st.ballots?.[committee]?.open;
  const newMotions = (st.motions?.[committee] ?? []).filter((x) => x.status === 'Proposed').length;
  const pending = st.amendments.filter((a) => a.committee === committee && a.status === 'Pending Dais Review').length;
  const [tab, setTab] = useState<'queue' | 'res' | 'motions' | 'roll' | 'prog' | 'tools'>('queue');
  const { open, close, replay } = useTour();
  const [caucus, setCaucus] = useState<SessionState | null>(null);
  return (
    <div>
      <ChairTour open={open} onClose={close} setTab={setTab} />
      <AnimatePresence>{caucus && <CaucusForm kind={caucus} committee={committee} who={me.name} onClose={() => setCaucus(null)} flash={flash} />}</AnimatePresence>
      <div className="flex flex-wrap items-center gap-3 border border-hairline bg-surface-elevated p-3">
        <span className="font-mono text-lg">{committee}</span>
        <div data-tour="floor" role="radiogroup" aria-label="Floor status" className="order-last grid w-full grid-cols-2 gap-1 sm:order-none sm:flex sm:w-auto sm:flex-1 sm:flex-wrap">
          {STATES.map((s) => (
            <button key={s} role="radio" aria-checked={session === s} onClick={() => (s === 'Moderated Caucus' || s === 'Unmoderated Caucus') && session !== s ? setCaucus(s) : goFloor(committee, s, me.name, flash)}
              className={`meta relative px-3 py-2.5 sm:py-2 ${session === s ? 'font-bold text-accent' : 'text-ink-2 hover:text-ink'}`}>
              {session === s && <m.span layoutId="session-pill" className="absolute inset-0 border border-accent bg-accent/10" transition={{ duration: 0.2, ease: EASE }} />}
              <span className="relative">{s}</span>
            </button>
          ))}
        </div>
        <button onClick={replay} className="meta inline-flex items-center gap-1.5 border border-hairline px-3 py-2.5 hover:border-ink sm:py-2" aria-label="Replay the Chair tutorial"><HelpCircle size={14} aria-hidden /> <span className="hidden sm:inline">Tutorial</span></button>
        <a data-tour="projector" href={projectorHref(committee)} className={`${btnSolid} ml-auto sm:ml-0`}><MonitorPlay size={14} aria-hidden /> <span className="hidden sm:inline">Launch</span> projector</a>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <div data-tour="tabs" role="tablist" className="flex gap-1 overflow-x-auto border-b border-hairline">
            {([['queue', `Queue${pending ? ` (${pending} new)` : ''}`], ['res', 'Resolutions'], ['motions', `Motions${newMotions ? ` (${newMotions} new)` : ''}`], ['roll', 'Roll call'], ...(isWeekly() ? [] : [['prog', 'Programme'] as const]), ['tools', "Speakers' list"]] as const).map(([id, label]) => (
              <button key={id} data-tour={`tab-${id}`} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`meta relative whitespace-nowrap px-3 py-3 sm:px-4 ${tab === id ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}>
                {label}
                {tab === id && <m.span layoutId="chair-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" transition={{ duration: 0.2, ease: EASE }} />}
              </button>
            ))}
          </div>
          <div className="pt-6">
            {voting && <div className="mb-6"><ChairVote committee={committee} me={me} flash={flash} /></div>}
            {!voting && tab === 'queue' && <Queue me={me} committee={committee} flash={flash} />}
            {!voting && tab === 'res' && <Resolutions me={me} committee={committee} flash={flash} />}
            {!voting && tab === 'motions' && <MotionsChair committee={committee} who={me.name} flash={flash} />}
            {tab === 'roll' && <RollCall committee={committee} who={me.name} />}
            {!voting && tab === 'prog' && <Programme focus={committee} editable={committee} who={me.name} />}
            {tab === 'tools' && <div className="space-y-4"><div className="lg:hidden"><Timer committee={committee} /></div><Speakers committee={committee} who={me.name} big /></div>}
            {tab === 'tools' && <MinutesButton />}
          </div>
        </div>
        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block lg:self-start">
          <Timer committee={committee} />
          {tab !== 'tools' && <Speakers committee={committee} who={me.name} />}
        </aside>
      </div>
    </div>
  );
}

/** Downloads the activity log as a CSV the Chair can open in Excel or Sheets. */
function MinutesButton() {
  const { log } = useStore();
  const get = () => {
    const q = (x: string) => `"${x.replace(/"/g, '""')}"`;
    const rows = [...log].reverse().map((l) => [new Date(l.at).toLocaleString('en-GB'), l.who, l.what].map(q).join(','));
    const url = URL.createObjectURL(new Blob(['\ufeffTime,By,Event\n' + rows.join('\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `minutes.csv` }).click();
    URL.revokeObjectURL(url);
  };
  return <button onClick={get} className="meta mt-4 border border-hairline px-4 py-3 hover:border-ink">Download minutes (CSV)</button>;
}

/** A caucus is a motion: the Chair records who moved it, the topic and the time, then the committee votes. Passing it sets the floor and clock. */
function CaucusForm({ kind, committee, who, onClose, flash }: { kind: SessionState; committee: string; who: string; onClose: () => void; flash: (m: string) => void }) {
  const mod = kind === 'Moderated Caucus';
  const [by, setBy] = useState(''), [topic, setTopic] = useState(''), [min, setMin] = useState(mod ? '10' : '5'), [sec, setSec] = useState('60');
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const pool = poolOf(committee);
    const country = resolve(by, pool);
    if (!country) return setErr('Pick the submitting country from the list.');
    if (mod && !topic.trim()) return setErr('Add the topic.');
    if (!(Number(min) > 0)) return setErr('Set how many minutes.');
    if (mod && !(Number(sec) > 0)) return setErr('Set the speaking time.');
    await proposeMotion({ committee, type: mod ? 'moderated' : 'unmoderated', by: country, minutes: Number(min), speaking: mod ? Number(sec) : undefined, topic: topic.trim() || undefined }, who);
    flash('Voting opened. Delegates are voting on the motion now.');
    onClose();
  };
  return (
    <Drawer title={`Motion for a ${kind.toLowerCase()}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div><p className="meta mb-1.5 text-ink-2">Submitted by</p><CountryInput value={by} onChange={setBy} pool={poolOf(committee)} placeholder="Start typing a country" label="Submitting country" /></div>
        <Field label={mod ? 'Topic' : 'Topic (optional)'}><input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total time (minutes)"><input className={inputCls} type="number" min={1} max={60} value={min} onChange={(e) => setMin(e.target.value)} /></Field>
          {mod && <Field label="Speaking time (seconds)"><input className={inputCls} type="number" min={10} max={600} step={5} value={sec} onChange={(e) => setSec(e.target.value)} /></Field>}
        </div>
        {err && <p role="alert" className="text-sm text-[#b42318]">{err}</p>}
        <button className={`${btnSolid} w-full`}>Put to a vote</button>
      </form>
    </Drawer>
  );
}
