import { viewStats, type ViewStats } from '../services/analytics';
import { rpc } from '../services/cloud';
import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { MonitorPlay, RotateCcw, Trash2 } from 'lucide-react';
import { committees } from '../data/conference';
import {
  broadcast, generateCode, listCodes, removeBroadcast, resetDemo, setAmendment, setResolution, toggleCode, useStore, when, type ServerCode,
  type AccessCode, type AmStatus, type ResStatus, type Resolution, type Role,
} from '../services/portalStore';
import { EASE } from '../components/ui';
import { Programme } from './Programme';
import { CountryInput, poolOf } from './Floor';
import { AmendmentCard, Drawer, Field, HistoryDrawer, Pill, ResolutionViewer, Tag, btnLine, btnSolid, inputCls } from './kit';

const RES: ResStatus[] = ['Draft', 'Submitted', 'On the Floor', 'Passed', 'Failed'];
const AMS: AmStatus[] = ['Pending Dais Review', 'Approved · Queued', 'On the Floor', 'Passed', 'Failed', 'Tabled', 'Returned'];

function Matrix() {
  const st = useStore();
  const rows = committees.map((c) => {
    const rs = st.resolutions.filter((r) => r.committee === c.code);
    return {
      c, session: st.sessions[c.code] ?? 'In Session',
      drafted: rs.length, floor: rs.filter((r) => r.status === 'On the Floor').length, passed: rs.filter((r) => r.status === 'Passed').length,
      waiting: rs.filter((r) => r.status === 'Submitted' && !r.approved).length,
      pending: st.amendments.filter((a) => a.committee === c.code && a.status === 'Pending Dais Review').length,
    };
  });
  const totals = [
    ['Resolutions', st.resolutions.length], ['On the floor', st.resolutions.filter((r) => r.status === 'On the Floor').length],
    ['Passed', st.resolutions.filter((r) => r.status === 'Passed').length], ['Amendments pending', st.amendments.filter((a) => a.status === 'Pending Dais Review').length],
  ] as const;
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-px border border-hairline bg-[var(--border-hairline)] lg:grid-cols-4">
        {totals.map(([l, v]) => (
          <div key={l} className="bg-surface-elevated p-5"><p className="font-serif text-5xl tabular-nums">{String(v).padStart(2, '0')}</p><p className="meta mt-2 text-ink-2">{l}</p></div>
        ))}
      </div>
      <ul className="space-y-2 md:hidden">
        {rows.map((x) => (
          <li key={x.c.code} className="border border-hairline bg-surface-elevated p-4">
            <div className="flex items-center justify-between gap-2"><span className="font-mono text-lg">{x.c.code}</span><Tag>{x.session}</Tag></div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
              {([['Resolutions', x.drafted], ['On floor', x.floor], ['Passed', x.passed], ['Need approval', x.waiting], ['Amend. pending', x.pending]] as const).map(([l, n]) => (
                <div key={l}><dt className="meta text-ink-2">{l}</dt><dd className={`font-mono text-lg ${(l === 'Need approval' || l === 'Amend. pending') && n ? 'text-[#9a6700]' : ''}`}>{n}</dd></div>
              ))}
            </dl>
            <a href={`#projector-${x.c.code.toLowerCase()}`} className="meta mt-3 inline-flex items-center gap-1 text-accent"><MonitorPlay size={12} aria-hidden /> Floor view</a>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto border border-hairline bg-surface-elevated md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="meta border-b border-hairline text-ink-2">
            <tr>{['Committee', 'Session', 'Resolutions', 'On floor', 'Passed', 'Awaiting approval', 'Amendments pending', ''].map((h) => <th key={h} className="px-4 py-3 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.c.code} className="border-b border-hairline last:border-0">
                <td className="px-4 py-3"><span className="font-mono">{x.c.code}</span></td>
                <td className="px-4 py-3"><Tag>{x.session}</Tag></td>
                {[x.drafted, x.floor, x.passed, x.waiting, x.pending].map((n, i) => (
                  <td key={i} className={`px-4 py-3 font-mono tabular-nums ${(i === 3 || i === 4) && n ? 'font-semibold text-[#9a6700]' : ''}`}>{n}</td>
                ))}
                <td className="px-4 py-3"><a href={`#projector-${x.c.code.toLowerCase()}`} className="meta inline-flex items-center gap-1 text-accent hover:underline"><MonitorPlay size={12} aria-hidden /> Floor view</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Documents({ me }: { me: AccessCode }) {
  const st = useStore();
  const [com, setCom] = useState('All');
  const [kind, setKind] = useState<'res' | 'amd'>('res');
  const [only, setOnly] = useState(false);
  const [view, setView] = useState<Resolution | null>(null);
  const [hist, setHist] = useState<Resolution | null>(null);
  const inC = <T extends { committee: string }>(x: T) => com === 'All' || x.committee === com;
  const order = (c: string) => committees.findIndex((x) => x.code === c);
  const rs = st.resolutions.filter(inC).slice().sort((a, b) => order(a.committee) - order(b.committee)).filter((r) => !only || (r.status === 'Submitted' && !r.approved));
  const ams = st.amendments.filter(inC);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Committee">
          <select className={inputCls} value={com} onChange={(e) => setCom(e.target.value)}>
            <option>All</option>{committees.map((c) => <option key={c.code}>{c.code}</option>)}
          </select>
        </Field>
        <div className="flex gap-1">
          {([['res', `Resolutions (${rs.length})`], ['amd', `Amendments (${ams.length})`]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={kind === k ? btnSolid : btnLine}>{l}</button>
          ))}
        </div>
        {kind === 'res' && (
          <label className="meta flex items-center gap-2 pb-2.5 text-ink-2"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Awaiting approval only</label>
        )}
      </div>

      {kind === 'res' ? (
        <ul className="mt-6 space-y-3">
          {rs.map((r) => (
            <li key={r.id} className="grid gap-3 border border-hairline bg-surface-elevated p-4 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2"><Tag strong>{r.committee}</Tag><span className="font-mono text-sm text-accent">{r.code}</span><Pill s={r.status} />
                  {r.approved ? <Tag>Approved for floor</Tag> : r.status !== 'Draft' && <Tag strong>Needs approval</Tag>}</div>
                <p className="mt-2 font-serif text-xl">{r.title}</p>
                <p className="meta mt-1 text-ink-2">{r.submitters.join(', ')} · v1.{r.version} · {when(r.at)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setView(r)} className={btnLine}>Inspect</button>
                <button onClick={() => setResolution(r.id, { approved: !r.approved }, me.name, `${r.approved ? 'Withdrew approval for' : 'Approved'} ${r.code}`)}
                  className={r.approved ? btnLine : btnSolid}>{r.approved ? 'Withdraw approval' : 'Approve for floor'}</button>
                <select aria-label={`Override status of ${r.code}`} className={`${inputCls} w-auto`} value={r.status}
                  onChange={(e) => setResolution(r.id, { status: e.target.value as ResStatus }, me.name, `Secretariat set ${r.code} to ${e.target.value}`)}>
                  {RES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </li>
          ))}
          {!rs.length && <p className="py-10 text-center text-ink-2">No resolutions match.</p>}
        </ul>
      ) : (
        <div className="mt-6 grid gap-3 xl:grid-cols-2">
          {ams.map((a) => (
            <AmendmentCard key={a.id} a={a} r={st.resolutions.find((r) => r.id === a.resolutionId)}
              actions={
                <select aria-label={`Override status of ${a.code}`} className={`${inputCls} w-auto`} value={a.status}
                  onChange={(e) => setAmendment(a.id, e.target.value as AmStatus, me.name)}>
                  {AMS.map((s) => <option key={s}>{s}</option>)}
                </select>
              } />
          ))}
        </div>
      )}
      <AnimatePresence>
        {view && (
          <Drawer wide title={view.code} onClose={() => setView(null)}>
            <ResolutionViewer r={st.resolutions.find((x) => x.id === view.id) ?? view} onHistory={() => { setHist(view); setView(null); }} />
          </Drawer>
        )}
        {hist && <HistoryDrawer r={st.resolutions.find((x) => x.id === hist.id) ?? hist} onClose={() => setHist(null)} />}
      </AnimatePresence>
    </div>
  );
}

function Broadcasts({ me }: { me: AccessCode }) {
  const { broadcasts } = useStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const presets = ['Important update', 'Lunch break extended by 15 minutes', 'Resolution submission closes in 20 minutes'];
  const send = (e: FormEvent) => { e.preventDefault(); if (title.trim()) { broadcast(title.trim(), body.trim(), me.name); setTitle(''); setBody(''); } };
  return (
    <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
      <form onSubmit={send} className="space-y-4 border border-hairline bg-surface-elevated p-5">
        <p className="meta text-ink-2">New announcement</p>
        <div className="flex flex-wrap gap-1">{presets.map((p) => <button type="button" key={p} onClick={() => setTitle(p)} className={btnLine}>{p}</button>)}</div>
        <Field label="Headline"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Details (optional)"><textarea rows={3} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <button className={`${btnSolid} w-full py-3`}>Send to all portals</button>
      </form>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {broadcasts.map((b) => (
            <m.li key={b.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}
              className="flex items-start justify-between gap-3 border border-hairline bg-surface-elevated p-4">
              <div><p className="font-semibold">{b.title}</p>{b.body && <p className="text-sm text-ink-2">{b.body}</p>}<p className="meta mt-1 text-ink-2">{when(b.at)}</p></div>
              <button onClick={() => removeBroadcast(b.id)} aria-label="Delete announcement" className="text-ink-2 hover:text-ink"><Trash2 size={16} /></button>
            </m.li>
          ))}
        </AnimatePresence>
        {!broadcasts.length && <p className="text-ink-2">No announcements sent.</p>}
      </ul>
    </div>
  );
}

/** The secret codes come from the server (Secretariat only) and are never part of the shared state. */
function useServerCodes(secret: string) {
  const [rows, setRows] = useState<ServerCode[]>([]);
  const [err, setErr] = useState('');
  const load = () => listCodes(secret).then((r) => { setRows(r); setErr(''); }).catch(() => setErr('Could not load the codes from the server.'));
  useEffect(() => { load(); }, [secret]); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, err, load };
}

function Codes({ me }: { me: AccessCode }) {
  const { rows, err, load } = useServerCodes(me.code);
  const codes = rows.filter((c) => c.role !== 'weekly-chair') as unknown as AccessCode[];
  const [role, setRole] = useState<'All' | Role>('All');
  const [com, setCom] = useState('All');
  const [f, setF] = useState({ role: 'delegate' as Role, name: '', committee: committees[0].code, delegation: '' });
  const [made, setMade] = useState('');
  const shown = codes.filter((c) => (role === 'All' || c.role === role) && (com === 'All' || c.committee === com));
  const make = async (e: FormEvent) => {
    e.preventDefault();
    const name = f.name.trim() || (f.role === 'delegate' ? `Delegate of ${f.delegation.trim()}` : f.role === 'chair' ? `Chair, ${f.committee}` : '');
    if (!name || (f.role === 'delegate' && !f.delegation.trim())) return;
    const code = await generateCode(me.code, { role: f.role, name, committee: f.role === 'secretariat' ? undefined : f.committee, delegation: f.role === 'delegate' ? f.delegation.trim() : undefined }, me.name);
    setMade(`${code} issued to ${name}`); load();
    setF({ ...f, name: '', delegation: '' });
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        {err && <p role="alert" className="mb-3 text-sm text-[#b42318]">{err}</p>}
        <div className="flex flex-wrap gap-3">
          <Field label="Role"><select className={inputCls} value={role} onChange={(e) => setRole(e.target.value as Role)}><option>All</option><option value="delegate">Delegate</option><option value="chair">Chair</option><option value="secretariat">Secretariat</option></select></Field>
          <Field label="Committee"><select className={inputCls} value={com} onChange={(e) => setCom(e.target.value)}><option>All</option>{committees.map((c) => <option key={c.code}>{c.code}</option>)}</select></Field>
        </div>
        <ul className="mt-4 space-y-2 md:hidden">
          {shown.map((c) => (
            <li key={c.code} className={`flex items-center justify-between gap-3 border border-hairline bg-surface-elevated p-4 ${c.active ? '' : 'text-ink-2'}`}>
              <div>
                <p className={`font-mono text-lg tracking-[0.2em] ${c.active ? '' : 'line-through'}`}>{c.code}</p>
                <p className="text-sm">{c.name}</p>
                <p className="meta text-ink-2">{c.role} · {c.committee ?? 'All'}</p>
              </div>
              <button onClick={() => toggleCode(me.code, c.code).then(load)} disabled={c.code === me.code} className={btnLine}>{c.active ? 'Revoke' : 'Restore'}</button>
            </li>
          ))}
        </ul>
        <div className="mt-4 hidden overflow-x-auto border border-hairline bg-surface-elevated md:block">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="meta border-b border-hairline text-ink-2"><tr>{['Code', 'Role', 'Holder', 'Committee', ''].map((h) => <th key={h} className="px-4 py-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.code} className={`border-b border-hairline last:border-0 ${c.active ? '' : 'text-ink-2'}`}>
                  <td className={`px-4 py-3 font-mono tracking-[0.2em] ${c.active ? '' : 'line-through'}`}>{c.code}</td>
                  <td className="px-4 py-3 capitalize">{c.role}</td><td className="px-4 py-3">{c.name}</td><td className="px-4 py-3 font-mono">{c.committee ?? 'All'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => toggleCode(me.code, c.code).then(load)} disabled={c.code === me.code} className="meta text-accent hover:underline disabled:opacity-40">{c.active ? 'Revoke' : 'Restore'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <form onSubmit={make} className="space-y-4 self-start border border-hairline bg-surface-elevated p-5">
        <p className="meta text-ink-2">Issue a new code</p>
        <Field label="Role"><select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}><option value="delegate">Delegate</option><option value="chair">Chair</option><option value="secretariat">Secretariat</option></select></Field>
        {f.role !== 'secretariat' && <Field label="Committee"><select className={inputCls} value={f.committee} onChange={(e) => setF({ ...f, committee: e.target.value })}>{committees.map((c) => <option key={c.code}>{c.code}</option>)}</select></Field>}
        {f.role === 'delegate' && <Field label={f.committee === 'HOC' ? 'Member of Parliament' : 'Delegation'}><CountryInput value={f.delegation} onChange={(v) => setF({ ...f, delegation: v })} pool={poolOf(f.committee)} placeholder={f.committee === 'HOC' ? 'Start typing a name or constituency' : 'Start typing a country'} label="Delegation" /></Field>}
        <Field label={f.role === 'secretariat' ? 'Name and title' : 'Name (optional)'}><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <button className={`${btnSolid} w-full py-3`}>Generate code</button>
        {made && <p role="status" className="font-mono text-sm text-accent">{made}</p>}
      </form>
    </div>
  );
}

function WeeklyChairCodes({ me }: { me: AccessCode }) {
  const { rows, load } = useServerCodes(me.code);
  const codes = rows.filter((c) => c.role === 'weekly-chair');
  const [name, setName] = useState('');
  return (
    <div className="mt-10 border border-hairline bg-surface-elevated p-5">
      <p className="meta text-ink-2">Weekly MUN chair codes</p>
      <p className="mt-1 text-sm text-ink-2">Weekly chairs sign in with one of these codes. They cannot create accounts.</p>
      <ul className="mt-4 space-y-2">
        {codes.map((c) => (
          <li key={c.code} className={`flex items-center justify-between gap-3 border border-hairline p-3 ${c.active ? '' : 'text-ink-2'}`}>
            <span><span className={`font-mono tracking-[0.2em] ${c.active ? '' : 'line-through'}`}>{c.code}</span> <span className="ml-2 text-sm">{c.name}</span></span>
            <button onClick={() => toggleCode(me.code, c.code).then(load)} className="meta text-accent hover:underline">{c.active ? 'Revoke' : 'Restore'}</button>
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); generateCode(me.code, { role: 'weekly-chair' as Role, name: name.trim() || 'Weekly Chair' }, me.name).then(load); setName(''); }} className="mt-4 flex gap-2">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Chair's name (optional)" aria-label="Chair's name" />
        <button className={btnSolid}>Generate</button>
      </form>
    </div>
  );
}

function Log() {
  const { log } = useStore();
  return (
    <div>
      <div className="flex justify-end"><button onClick={() => resetDemo()} className={btnLine}><RotateCcw size={14} aria-hidden /> Reset demo data</button></div>
      {log.length === 0 ? <p className="py-10 text-ink-2">No activity yet. Every action in any portal is recorded here.</p> : (
        <ol className="mt-4 border-t border-hairline">
          {log.map((l, i) => (
            <li key={i} className="grid gap-1 border-b border-hairline py-3 text-sm sm:grid-cols-[150px_200px_1fr]">
              <span className="meta text-ink-2">{when(l.at)}</span><span className="font-mono text-accent">{l.who}</span><span>{l.what}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function SecretariatPortal({ me }: { me: AccessCode }) {
  const [tab, setTab] = useState('Overview');
  const tabs = ['Overview', 'Programme', 'Documents', 'Broadcasts', 'Access codes', 'Applications', 'Visitors', 'Activity'];
  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-hairline">
        {tabs.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`meta relative whitespace-nowrap px-3 py-3 sm:px-4 ${tab === t ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}>
            {t}{tab === t && <m.span layoutId="sec-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" transition={{ duration: 0.2, ease: EASE }} />}
          </button>
        ))}
      </div>
      <div className="pt-6">
        {tab === 'Overview' && <Matrix />}
        {tab === 'Programme' && <Programme />}
        {tab === 'Documents' && <Documents me={me} />}
        {tab === 'Broadcasts' && <Broadcasts me={me} />}
        {tab === 'Access codes' && <><Codes me={me} /><WeeklyChairCodes me={me} /></>}
        {tab === 'Applications' && <Submissions me={me} />}
        {tab === 'Visitors' && <Visitors me={me} />}
        {tab === 'Activity' && <Log />}
      </div>
    </div>
  );
}

function Visitors({ me }: { me: AccessCode }) {
  const [s, setS] = useState<ViewStats | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { viewStats(me.code).then(setS).catch(() => setErr(true)); }, [me.code]);
  if (err) return <p role="alert" className="text-sm">Could not load visitor numbers.</p>;
  if (!s) return <p className="meta text-ink-2">Loading…</p>;
  const max = Math.max(1, ...s.days.map((d) => d.views));
  const card = (n: number | string, l: string) => <div className="border border-hairline bg-surface-elevated p-5"><p className="font-display text-4xl">{n}</p><p className="meta mt-1 text-ink-2">{l}</p></div>;
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card(s.visitors, 'Visitors, all time')}{card(s.views, 'Page views, all time')}{card(`${s.visitors_today} / ${s.views_today}`, 'Visitors / views today')}{card(`${s.visitors_7d} / ${s.views_7d}`, 'Visitors / views, 7 days')}
      </div>
      <div className="border border-hairline bg-surface-elevated p-5">
        <p className="meta text-ink-2">Page views, last 14 days · {s.mobile_pct}% on phones</p>
        <div className="mt-4 flex h-32 items-end gap-1.5" role="img" aria-label="Page views per day">
          {s.days.map((d) => <div key={d.day} title={`${d.day}: ${d.views} views, ${d.visitors} visitors`} className="flex-1 bg-accent" style={{ height: `${Math.max(3, (d.views / max) * 100)}%`, opacity: d.views ? 1 : 0.25 }} />)}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {([['Top pages', s.pages.map((p) => [p.path === '' ? 'Home' : '#' + p.path, p.views])], ['Where visitors came from', s.refs.map((r) => [r.ref, r.views])]] as [string, (string | number)[][]][]).map(([h, rows]) => (
          <div key={h} className="border border-hairline bg-surface-elevated p-5"><p className="meta text-ink-2">{h}</p>
            <ul className="mt-3 space-y-1 text-sm">{rows.length ? rows.map(([a, n]) => <li key={a} className="flex justify-between gap-3"><span className="truncate">{a}</span><span className="font-mono">{n}</span></li>) : <li className="text-ink-2">Nothing yet</li>}</ul></div>
        ))}
      </div>
      <p className="meta text-ink-2">Counting started {s.since ? new Date(s.since).toLocaleDateString('en-GB') : 'when this site went live with analytics'}. Earlier visits were not recorded.</p>
    </div>
  );
}

interface Sub { id: number; at: string; kind: string; name: string; email: string; org: string | null; details: Record<string, string> }
const KINDS: Record<string, string> = { individual: 'Delegate', university: 'Delegation', chair: 'Chair', secretariat: 'Secretariat', sponsor: 'Sponsor' };

/** Everything sent through the public forms: interest, Secretariat applications and sponsors. */
function Submissions({ me }: { me: AccessCode }) {
  const [rows, setRows] = useState<Sub[] | null>(null);
  const [kind, setKind] = useState('all');
  const [err, setErr] = useState(false);
  useEffect(() => { rpc<Sub[]>('submissions_list', { p_code: me.code }).then(setRows).catch(() => setErr(true)); }, [me.code]);
  if (err) return <p role="alert" className="text-sm">Could not load applications.</p>;
  if (!rows) return <p className="meta text-ink-2">Loading…</p>;
  const shown = kind === 'all' ? rows : rows.filter((r) => r.kind === kind);
  const csv = () => {
    const q = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const body = shown.map((r) => [new Date(r.at).toLocaleString('en-GB'), KINDS[r.kind], r.name, r.email, r.org, r.details.position, r.details.reason, r.details.experience ?? r.details.message].map(q).join(','));
    const url = URL.createObjectURL(new Blob(['\ufeffDate,Type,Name,Email,Organisation,Role,Why,Experience or message\n' + body.join('\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'northmun-applications.csv' }).click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {['all', ...Object.keys(KINDS)].map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`meta border px-3 py-2 ${kind === k ? 'border-accent text-accent' : 'border-hairline'}`}>
            {k === 'all' ? 'All' : KINDS[k]} ({k === 'all' ? rows.length : rows.filter((r) => r.kind === k).length})
          </button>
        ))}
        <button onClick={csv} className="meta ml-auto border border-hairline px-3 py-2 hover:border-ink">Download CSV</button>
      </div>
      {shown.length === 0 ? <p className="text-ink-2">Nothing yet.</p> : (
        <ul className="divide-y divide-[var(--border-hairline)] border border-hairline bg-surface-elevated">
          {shown.map((r) => (
            <li key={r.id} className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-lg">{r.name} <span className="meta text-accent">{KINDS[r.kind]}{r.details.position ? ` · ${r.details.position}` : ''}</span></p>
                <p className="meta text-ink-2">{new Date(r.at).toLocaleString('en-GB')}</p>
              </div>
              <p className="mt-1 text-sm text-ink-2"><a href={`mailto:${r.email}`} className="underline">{r.email}</a>{r.org ? ` · ${r.org}` : ''}</p>
              {r.details.reason && <p className="mt-3 whitespace-pre-wrap text-sm"><span className="meta mr-2 text-ink-2">Why</span>{r.details.reason}</p>}
              {(r.details.experience || r.details.message) && <p className="mt-3 whitespace-pre-wrap text-sm">{r.details.experience && <span className="meta mr-2 text-ink-2">Experience</span>}{r.details.experience || r.details.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
