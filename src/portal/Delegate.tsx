import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence } from 'framer-motion';
import { MonitorPlay, Plus } from 'lucide-react';
import { saveResolution, submitAmendment, useStore, type AccessCode, type Action, type Amendment, type Resolution } from '../services/portalStore';
import { Programme } from './Programme';
import { Builder } from './Chair';
import { committeeOf, isWeekly, projectorHref } from './kit';
import { VoteSheet } from './Vote';
import { MotionsDelegate, RollSheet, SpeakBar, useHeartbeat } from './Floor';
import { m } from 'framer-motion';
import { EASE } from '../components/ui';
import { FloorStrip, AmendmentCard, Drawer, Field, HistoryDrawer, Pill, ResolutionViewer, btnLine, btnSolid, inputCls } from './kit';

export const published = (r: Resolution) => r.approved && r.status !== 'Draft';
const open = (r: Resolution) => r.status === 'On the Floor' || r.status === 'Submitted';

/** Live redline preview while the delegate writes the amendment. */
function AmendForm({ me, resolutions, start, onDone }: {
  me: AccessCode; resolutions: Resolution[]; start: { resId: string; clauseId?: string }; onDone: (msg: string) => void;
}) {
  const [resId, setResId] = useState(start.resId);
  const r = resolutions.find((x) => x.id === resId)!;
  const [action, setAction] = useState<Action>('AMEND');
  const [clauseId, setClauseId] = useState(start.clauseId ?? r.operative[0]?.id ?? '');
  const [afterId, setAfterId] = useState<string>('end');
  const cur = r.operative.find((o) => o.id === clauseId);
  const [verb, setVerb] = useState(cur?.verb ?? '');
  const [text, setText] = useState(cur?.text ?? '');
  const [cls, setCls] = useState<'Friendly' | 'Unfriendly'>('Friendly');
  const [err, setErr] = useState('');

  const pick = (id: string) => {
    setClauseId(id);
    const c = r.operative.find((o) => o.id === id);
    if (action === 'AMEND' && c) { setVerb(c.verb); setText(c.text); }
  };
  const pickAction = (a: Action) => {
    setAction(a);
    if (a === 'AMEND' && cur) { setVerb(cur.verb); setText(cur.text); }
    if (a === 'ADD') { setVerb(''); setText(''); }
  };
  const pickRes = (id: string) => {
    setResId(id);
    const nr = resolutions.find((x) => x.id === id)!;
    setClauseId(nr.operative[0]?.id ?? ''); setVerb(nr.operative[0]?.verb ?? ''); setText(nr.operative[0]?.text ?? '');
  };

  const draft: Amendment = {
    id: 'preview', code: 'Preview', committee: r.committee, resolutionId: r.id, action, classification: cls,
    clauseId: action === 'ADD' ? undefined : clauseId, afterId: action === 'ADD' ? (afterId === 'end' ? null : afterId) : undefined,
    verb: action === 'STRIKE' ? undefined : verb.trim(), text: action === 'STRIKE' ? undefined : text.trim(),
    submitter: me.delegation ?? me.name, status: 'Pending Dais Review', at: Date.now(),
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (action !== 'STRIKE' && (verb.trim().length < 3 || text.trim().length < 10)) return setErr('Write the opening verb and the full clause text.');
    if (action === 'AMEND' && cur && verb.trim() === cur.verb && text.trim() === cur.text) return setErr('Your amendment does not change the clause yet.');
    const am = await submitAmendment(draft, me.name);
    onDone(`${am.code} sent to the Dais for review.`);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Resolution">
        <select className={inputCls} value={resId} onChange={(e) => pickRes(e.target.value)}>
          {resolutions.map((x) => <option key={x.id} value={x.id}>{x.code}: {x.title}</option>)}
        </select>
      </Field>
      <fieldset>
        <legend className="meta text-ink-2">Action</legend>
        <div className="mt-1.5 grid grid-cols-3 gap-px border border-hairline bg-[var(--border-hairline)]">
          {(['AMEND', 'ADD', 'STRIKE'] as Action[]).map((a) => (
            <label key={a} className={`meta cursor-pointer px-3 py-3 text-center ${action === a ? 'bg-cta text-cta-ink' : 'bg-surface-elevated hover:bg-surface'}`}>
              <input type="radio" name="action" className="sr-only" checked={action === a} onChange={() => pickAction(a)} />
              {a === 'AMEND' ? 'Amend clause' : a === 'ADD' ? 'Add clause' : 'Strike clause'}
            </label>
          ))}
        </div>
      </fieldset>
      {action === 'ADD' ? (
        <Field label="Position">
          <select className={inputCls} value={afterId} onChange={(e) => setAfterId(e.target.value)}>
            {r.operative.map((o, i) => <option key={o.id} value={o.id}>After clause {i + 1} ({o.verb})</option>)}
            <option value="end">At the end (new clause {r.operative.length + 1})</option>
          </select>
        </Field>
      ) : (
        <Field label="Target clause">
          <select className={inputCls} value={clauseId} onChange={(e) => pick(e.target.value)}>
            {r.operative.map((o, i) => <option key={o.id} value={o.id}>Clause {i + 1}: {o.verb} {o.text.slice(0, 50)}…</option>)}
          </select>
        </Field>
      )}
      {action !== 'STRIKE' && (
        <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
          <Field label="Opening verb"><input className={`${inputCls} font-semibold`} value={verb} onChange={(e) => setVerb(e.target.value)} placeholder="Calls upon" /></Field>
          <Field label="Clause text"><textarea className={inputCls} rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="meta text-ink-2">Classification</legend>
          <div className="mt-1.5 flex gap-2">
            {(['Friendly', 'Unfriendly'] as const).map((c) => (
              <label key={c} className={`meta flex-1 cursor-pointer border px-3 py-2.5 text-center ${cls === c ? 'border-ink bg-cta text-cta-ink' : 'border-hairline'}`}>
                <input type="radio" name="cls" className="sr-only" checked={cls === c} onChange={() => setCls(c)} />{c}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div>
        <p className="meta text-ink-2">Live preview</p>
        <div className="mt-2"><AmendmentCard a={draft} r={r} /></div>
      </div>
      {err && <p role="alert" className="text-sm text-[var(--diff-strike-ink)]">{err}</p>}
      <button className={`${btnSolid} w-full py-3.5`}>Send to the Dais</button>
    </form>
  );
}

const GROUPS: [string, (a: Amendment) => boolean][] = [
  ['On the floor', (a) => a.status === 'On the Floor'],
  ['Queued', (a) => a.status === 'Approved · Queued'],
  ['Adopted', (a) => a.status === 'Passed'],
  ['Failed or tabled', (a) => a.status === 'Failed' || a.status === 'Tabled'],
];

function DelegateFloor({ me, flash }: { me: AccessCode; flash: (m: string) => void }) {
  const st = useStore();
  const resolutions = useMemo(
    () => st.resolutions.filter((r) => r.committee === me.committee && published(r))
      .sort((a, b) => Number(b.status === 'On the Floor') - Number(a.status === 'On the Floor') || b.at - a.at),
    [st.resolutions, me.committee],
  );
  const [sel, setSel] = useState<string | null>(null);
  const r = resolutions.find((x) => x.id === sel) ?? resolutions[0];
  const [form, setForm] = useState<{ resId: string; clauseId?: string } | null>(null);
  const [hist, setHist] = useState(false);
  const [pane, setPane] = useState<'doc' | 'ams'>('doc');
  const ams = st.amendments.filter((a) => a.resolutionId === r?.id);
  const mine = st.amendments.filter((a) => a.committee === me.committee && a.submitter === me.delegation);
  const amendable = resolutions.filter(open);
  const canAmend = !!r && open(r);
  const [writing, setWriting] = useState(false);
  const waiting = st.resolutions.filter((x) => x.committee === me.committee && !x.approved && x.submitters.includes(me.delegation ?? ''));
  const newRes = isWeekly() && (
    <>
      <button onClick={() => setWriting(true)} className={btnSolid}><Plus size={14} aria-hidden /> Submit resolution</button>
      <AnimatePresence>
        {writing && (
          <Drawer wide title="Submit a resolution" onClose={() => setWriting(false)}>
            <Builder committee={me.committee!} defaultSub={me.delegation} onDone={(nr) => { saveResolution(nr, me.name); setWriting(false); flash(`${nr.code} sent to the Chair. It appears for everyone once the Chair publishes it.`); }} />
          </Drawer>
        )}
      </AnimatePresence>
    </>
  );
  const sent = waiting.length > 0 && (
    <p className="meta text-ink-2">Awaiting the Chair: {waiting.map((x) => x.code).join(', ')}</p>
  );

  if (!r) return (
    <div>
      <FloorStrip committee={me.committee!} />
      <div className="flex flex-wrap items-center gap-3">{newRes}{sent}</div>
      <p className="py-20 text-center text-ink-2">No resolutions have been published in {me.committee} yet. They will appear here as soon as the Chair releases them.</p>
    </div>
  );

  return (
    <div>
      <FloorStrip committee={me.committee!} />
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Resolutions" className="flex w-full gap-2 overflow-x-auto sm:w-auto sm:flex-1">
          {resolutions.map((x) => (
            <button key={x.id} role="tab" aria-selected={x.id === r.id} onClick={() => setSel(x.id)}
              className={`flex shrink-0 items-center gap-2 border px-3 py-2 ${x.id === r.id ? 'border-ink bg-surface-elevated' : 'border-hairline hover:border-ink'}`}>
              <span className="font-mono text-sm">{x.code}</span><Pill s={x.status} />
            </button>
          ))}
        </div>
        <a href={projectorHref(me.committee ?? '')} className={btnLine}><MonitorPlay size={14} aria-hidden /> Projector</a>
        {newRes}
        {amendable.length > 0 && (
          <button onClick={() => setForm({ resId: canAmend ? r.id : amendable[0].id })} className={btnSolid}><Plus size={14} aria-hidden /> Submit amendment</button>
        )}
      </div>

      {sent && <div className="mt-3">{sent}</div>}
      <div role="tablist" aria-label="View" className="mt-5 grid grid-cols-2 border border-hairline lg:hidden">
        {([['doc', 'Resolution'], ['ams', `Amendments (${ams.filter((a) => a.status !== 'Pending Dais Review' && a.status !== 'Returned').length})`]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={pane === id} onClick={() => setPane(id)} className={`meta py-3 ${pane === id ? 'bg-cta text-cta-ink' : 'bg-surface-elevated text-ink-2'}`}>
            {label}{id === 'ams' && ams.some((a) => a.status === 'On the Floor') && <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" aria-label="amendment on the floor" />}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className={pane === 'doc' ? '' : 'hidden lg:block'}>
          <ResolutionViewer r={r} onHistory={() => setHist(true)} onClause={canAmend ? (id) => setForm({ resId: r.id, clauseId: id }) : undefined}
            highlight={ams.find((a) => a.status === 'On the Floor')?.clauseId} />
          {canAmend && <p className="meta mt-3 text-ink-2">Tip: select a clause number to propose an amendment to it.</p>}
        </div>
        <aside aria-label="Amendments" className={`space-y-8 ${pane === 'ams' ? '' : 'hidden lg:block'}`}>
          {GROUPS.map(([label, test]) => {
            const items = ams.filter(test);
            if (!items.length && label !== 'On the floor') return null;
            return (
              <section key={label}>
                <h3 className="meta text-ink-2">{label} <span className="text-accent">{items.length}</span></h3>
                <div className="mt-3 space-y-3">
                  {items.length ? items.map((a) => <AmendmentCard key={a.id} a={a} r={r} />) : <p className="text-sm text-ink-2">Nothing on the floor right now.</p>}
                </div>
              </section>
            );
          })}
          {mine.length > 0 && (
            <section>
              <h3 className="meta text-ink-2">Your submissions ({me.delegation})</h3>
              <ul className="mt-3 divide-y divide-[var(--border-hairline)] border-y border-hairline">
                {mine.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span><span className="font-mono">{a.code}</span> · {a.action}</span><Pill s={a.status} />
                    {a.note && <p className="w-full text-ink-2">Chair: {a.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <AnimatePresence>
        {form && (
          <Drawer title="Submit an amendment" wide onClose={() => setForm(null)}>
            <AmendForm me={me} resolutions={amendable} start={form} onDone={(msg) => { setForm(null); flash(msg); }} />
          </Drawer>
        )}
        {hist && <HistoryDrawer r={r} onClose={() => setHist(false)} />}
      </AnimatePresence>
    </div>
  );
}

function About({ me }: { me: AccessCode }) {
  const st = useStore();
  const c = committeeOf(me.committee);
  if (!c) return null;
  const rs = st.resolutions.filter((r) => r.committee === c.code && published(r));
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div>
        <p className="meta text-ink-2">{c.code} · {c.tier}</p>
        <h2 className="mt-1 text-3xl sm:text-4xl">{c.title}</h2>
        <p className="mt-4 max-w-2xl text-ink-2">{c.brief}</p>
        <h3 className="meta mt-8 text-ink-2">Agenda</h3>
        <ol className="mt-3 divide-y divide-[var(--border-hairline)] border-y border-hairline">
          {c.agenda.map((a, i) => <li key={a} className="flex gap-4 py-3"><span className="font-mono text-accent">{String(i + 1).padStart(2, '0')}</span>{a}</li>)}
        </ol>
      </div>
      <aside className="space-y-4 self-start">
        <div className="border border-hairline bg-surface-elevated p-5">
          <p className="meta text-ink-2">On the floor now</p>
          <p className="mt-2 font-serif text-2xl">{st.sessions[c.code] ?? 'In Session'}</p>
          <p className="meta mt-3 text-ink-2">{rs.length} published resolution{rs.length === 1 ? '' : 's'}</p>
        </div>
        <div className="border border-hairline bg-surface-elevated p-5">
          <p className="meta text-ink-2">Your delegation</p>
          <p className="mt-2 font-serif text-2xl">{me.delegation}</p>
        </div>
      </aside>
    </div>
  );
}

export function DelegatePortal({ me, flash }: { me: AccessCode; flash: (m: string) => void }) {
  const [tab, setTab] = useState<'floor' | 'motions' | 'prog' | 'about'>('floor');
  useHeartbeat(me);
  return (
    <div>
      <VoteSheet me={me} />
      <RollSheet me={me} />
      <div role="tablist" className="mb-6 flex gap-1 overflow-x-auto border-b border-hairline">
        {([['floor', 'The floor'], ['motions', 'Raise a motion'], ...(isWeekly() ? [] : [['prog', 'Programme'] as const]), ['about', 'My committee']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`meta relative whitespace-nowrap px-3 py-3 sm:px-4 ${tab === id ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}>
            {label}{tab === id && <m.span layoutId="del-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" transition={{ duration: 0.2, ease: EASE }} />}
          </button>
        ))}
      </div>
      {tab === 'floor' && <><SpeakBar me={me} /><DelegateFloor me={me} flash={flash} /></>}
      {tab === 'motions' && <MotionsDelegate me={me} />}
      {tab === 'prog' && <Programme focus={me.committee} />}
      {tab === 'about' && <About me={me} />}
    </div>
  );
}
