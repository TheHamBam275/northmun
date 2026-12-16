import { useSyncExternalStore } from 'react';
import { rpc, setAuth, syncStore } from './cloud';
import { applyChange, type Action, type Clause, type Revision } from './diff';

/**
 * Live portal store. Every write goes through an async action so the UI never touches storage directly.
 * Data lives in Supabase (see cloud.ts) with localStorage as an instant cache; the components only use the exported actions and useStore.
 */

export type Role = 'delegate' | 'chair' | 'secretariat';
export type ResStatus = 'Draft' | 'Submitted' | 'On the Floor' | 'Passed' | 'Failed';
export type AmStatus = 'Pending Dais Review' | 'Approved · Queued' | 'On the Floor' | 'Passed' | 'Failed' | 'Tabled' | 'Returned';
export type SessionState = 'In Session' | 'Moderated Caucus' | 'Unmoderated Caucus' | 'Voting Procedure';
export type { Action, Clause, Revision };

export interface Preamble { verb: string; text: string }
export interface Resolution {
  id: string; committee: string; code: string; title: string; topic: number; status: ResStatus; approved: boolean;
  submitters: string[]; cosubmitters: string[];
  preamble: Preamble[]; operative: Clause[]; version: number; history: Revision[];
  votes?: { for: number; against: number; abstain: number }; at: number;
}
export interface Amendment {
  id: string; code: string; committee: string; resolutionId: string; action: Action;
  clauseId?: string; afterId?: string | null; verb?: string; text?: string;
  classification: 'Friendly' | 'Unfriendly'; submitter: string;
  status: AmStatus; note?: string; at: number;
}
export interface AccessCode { code: string; role: Role; name: string; committee?: string; delegation?: string; active: boolean }
export interface Broadcast { id: string; at: number; title: string; body: string }
export interface Timer { duration: number; endsAt: number | null; left: number }
export interface LogEntry { at: number; who: string; what: string }
export type Vote = 'for' | 'against' | 'abstain';
/** One roll-call vote in a committee. Delegates cast by country; the Chair closes it and the result is applied to the item. */
export interface Ballot { id: string; kind: 'resolution' | 'amendment' | 'motion'; refId?: string; subject: string; open: boolean; at: number; closedAt?: number; votes: Record<string, Vote> }
export type RollMark = 'present' | 'voting' | 'absent';
export type MotionType = 'moderated' | 'unmoderated' | 'extend' | 'suspend' | 'adjourn' | 'close' | 'table' | 'order' | 'info' | 'privilege';
export type MotionStatus = 'Proposed' | 'On the floor' | 'Passed' | 'Failed' | 'Dismissed' | 'Noted';
export interface Motion { id: string; committee: string; type: MotionType; by: string; minutes?: number; speaking?: number; topic?: string; status: MotionStatus; at: number }
export interface State {
  /** Optional so older saved data still loads. presence = last heartbeat per delegation; roll = the Chair's roll call; speakReq = delegates asking to speak. */
  presence?: Record<string, Record<string, { name: string; at: number }>>;
  roll?: Record<string, { open: boolean; marks: Record<string, RollMark> }>;
  speakReq?: Record<string, string[]>;
  motions?: Record<string, Motion[]>;
  ballots: Record<string, Ballot>;
  resolutions: Resolution[]; amendments: Amendment[]; codes: AccessCode[]; broadcasts: Broadcast[];
  plan: Record<string, string>; sessions: Record<string, SessionState>; speakers: Record<string, string[]>; timers: Record<string, Timer>; log: LogEntry[];
}

export const PREFIX: Record<string, string> = { UNSC: 'UNSC', UNDP: 'UNDP', HOC: 'HOC', G20: 'G20' };
export const uid = () => Math.random().toString(36).slice(2, 10);
const T = (iso: string) => Date.parse(iso);

function seed(): State {
  const c = (verb: string, text: string, subs?: string[]): Clause => ({ id: uid(), verb, text, subs });
  const unsc: Resolution = {
    id: uid(), committee: 'UNSC', code: 'UNSC/RES/1.1', topic: 1, status: 'On the Floor', approved: true,
    title: 'Safeguarding Freedom of Navigation and Maritime Security in Contested Waters',
    submitters: ['United Kingdom'], cosubmitters: ['France', 'Japan', 'Republic of Korea'],
    preamble: [
      { verb: 'Reaffirming', text: 'its commitment to the United Nations Convention on the Law of the Sea of 1982 as the legal framework within which all activities in the oceans and seas must be carried out,' },
      { verb: 'Deeply concerned', text: 'by the growing number of incidents at sea involving state and non-state vessels in disputed maritime zones,' },
      { verb: 'Recognising', text: 'that more than eighty per cent of global trade by volume is carried by sea, and that disruption to major sea lanes threatens the economic security of all Member States,' },
      { verb: 'Noting with appreciation', text: 'the confidence-building work already undertaken by regional organisations and coastal states,' },
    ],
    operative: [
      c('Calls upon', 'all Member States to resolve maritime disputes through peaceful means in accordance with international law, including through the mechanisms set out in Part XV of the Convention;'),
      c('Urges', 'all parties to refrain from actions that could escalate tensions at sea, including:', ['the unannounced deployment of military vessels within disputed waters', 'the obstruction of commercial shipping and fishing vessels', 'the construction of new installations in contested areas pending a negotiated settlement']),
      c('Encourages', 'the establishment of regional maritime communication hotlines between the naval and coast guard authorities of neighbouring states;'),
      c('Requests', 'the Secretary-General to submit a report within twelve months on incidents affecting freedom of navigation, with recommendations for preventing their recurrence;'),
      c('Invites', 'the International Maritime Organization to provide technical assistance to coastal states seeking to strengthen their maritime domain awareness;'),
      c('Decides', 'to remain actively seized of the matter.'),
    ],
    version: 0, history: [], at: T('2027-04-24T10:15:00+01:00'),
  };
  const ga1: Resolution = {
    id: uid(), committee: 'UNDP', code: 'UNDP/RES/1.1', topic: 1, status: 'Passed', approved: true,
    title: 'Financing Sustainable Development in Least Developed Countries',
    submitters: ['Ghana', 'Bangladesh'], cosubmitters: ['Ireland', 'Rwanda', 'Chile', 'Philippines'],
    preamble: [
      { verb: 'Guided by', text: 'the 2030 Agenda for Sustainable Development and the Addis Ababa Action Agenda,' },
      { verb: 'Concerned', text: 'that least developed countries receive a shrinking share of international development finance,' },
      { verb: 'Affirming', text: 'that development is best led by the countries and communities it is meant to serve,' },
    ],
    operative: [
      c('Calls upon', 'donor states to meet the target of 0.7 per cent of gross national income for official development assistance;'),
      c('Encourages', 'the use of concessional loans and grants in place of loans on commercial terms;'),
      c('Establishes', 'a pooled fund, administered by UNDP, to support locally led infrastructure and public services in least developed countries;'),
      c('Decides', 'to review progress at its next session.'),
    ],
    version: 1, history: [{ at: T('2027-04-24T16:40:00+01:00'), from: 'v1.0', to: 'v1.1', note: 'AMD-01 (Germany) amended Clause 3' }],
    votes: { for: 41, against: 9, abstain: 6 }, at: T('2027-04-24T11:05:00+01:00'),
  };
  const ga3: Resolution = {
    id: uid(), committee: 'G20', code: 'G20/RES/1.1', topic: 1, status: 'Submitted', approved: false,
    title: 'Debt Sustainability for Low-Income Economies',
    submitters: ['Brazil'], cosubmitters: ['South Africa', 'Indonesia', 'India'],
    preamble: [
      { verb: 'Recalling', text: 'the Common Framework for Debt Treatments beyond the Debt Service Suspension Initiative,' },
      { verb: 'Deeply concerned', text: 'that debt service now exceeds health spending in many low-income economies,' },
      { verb: 'Recognising', text: 'that delays in restructuring raise the cost of recovery for debtors and creditors alike,' },
    ],
    operative: [
      c('Calls upon', 'all official and private creditors to take part in restructuring on comparable terms;'),
      c('Recommends', 'a standstill on debt service while negotiations are under way;'),
      c('Requests', 'the International Monetary Fund and the World Bank to report on the progress of the Common Framework within one year.'),
    ],
    version: 0, history: [], at: T('2027-04-24T14:20:00+01:00'),
  };
  const o = unsc.operative;
  return {
    ballots: {},
    resolutions: [unsc, ga1, ga3],
    amendments: [
      { id: uid(), code: 'AMD-01', committee: 'UNSC', resolutionId: unsc.id, action: 'AMEND', clauseId: o[0].id, verb: 'Calls upon',
        text: 'all Member States to resolve maritime disputes exclusively through peaceful means in accordance with international law, including through the International Tribunal for the Law of the Sea;',
        classification: 'Friendly', submitter: 'Ecuador', status: 'On the Floor', at: T('2027-04-24T11:30:00+01:00') },
      { id: uid(), code: 'AMD-02', committee: 'UNSC', resolutionId: unsc.id, action: 'STRIKE', clauseId: o[1].id,
        classification: 'Unfriendly', submitter: 'China', status: 'Approved · Queued', at: T('2027-04-24T11:42:00+01:00') },
      { id: uid(), code: 'AMD-03', committee: 'UNSC', resolutionId: unsc.id, action: 'ADD', afterId: o[3].id, verb: 'Further requests',
        text: 'that the report include the perspectives of small island developing states and landlocked states dependent on maritime trade;',
        classification: 'Friendly', submitter: 'Ghana', status: 'Pending Dais Review', at: T('2027-04-24T12:05:00+01:00') },
      { id: uid(), code: 'AMD-01', committee: 'UNDP', resolutionId: ga1.id, action: 'AMEND', clauseId: ga1.operative[2].id, verb: 'Establishes',
        text: 'a pooled fund, administered by UNDP, to support locally led infrastructure, health and education in least developed countries;',
        classification: 'Friendly', submitter: 'Germany', status: 'Passed', at: T('2027-04-24T15:50:00+01:00') },
      { id: uid(), code: 'AMD-01', committee: 'G20', resolutionId: ga3.id, action: 'ADD', afterId: null, verb: 'Encourages',
        text: 'creditors to publish the terms of all restructuring agreements;',
        classification: 'Friendly', submitter: 'South Africa', status: 'Pending Dais Review', at: T('2027-04-24T15:10:00+01:00') },
    ],
    // Public roster only (who is a delegate where). The secret codes live in the locked access_codes table on the server.
    codes: [
      { code: '', role: 'delegate', name: 'Delegate of the United Kingdom', committee: 'UNSC', delegation: 'United Kingdom', active: true },
      { code: '', role: 'delegate', name: 'Delegate of France', committee: 'UNSC', delegation: 'France', active: true },
      { code: '', role: 'delegate', name: 'Delegate of Brazil', committee: 'G20', delegation: 'Brazil', active: true },
    ],
    broadcasts: [{ id: uid(), at: T('2027-04-24T09:10:00+01:00'), title: 'Welcome to Day 02', body: 'Committee sessions begin at 09:30. Resolution submission closes at 16:00.' }],
    plan: {},
    sessions: { UNSC: 'Moderated Caucus', UNDP: 'In Session', HOC: 'In Session', G20: 'Unmoderated Caucus' },
    speakers: { UNSC: ['France', 'Japan', 'Ecuador'] },
    timers: {},
    log: [],
  };
}

export const CONF_KEY = 'northmun-portal-v5';
let KEY = CONF_KEY;
function load(key = KEY, init: () => State = seed): State {
  try { const s = localStorage.getItem(key); if (s) return JSON.parse(s) as State; } catch { /* blocked or corrupt */ }
  return init();
}
let state = load();

/** A blank room for a weekly session: no resolutions, no demo codes. */
export const emptyState = (): State => ({ ballots: {}, presence: {}, roll: {}, speakReq: {}, motions: {}, resolutions: [], amendments: [], codes: [], broadcasts: [], plan: {}, sessions: {}, speakers: {}, timers: {}, log: [] });

/** Points the store at another data set (the conference, or one weekly session). Call at the top of a portal's render. */
export function useScope(key: string, init: () => State = seed) {
  if (KEY !== key) { KEY = key; state = load(key, init); attach(init); }
}
type Fn = (s: State) => State;
let outbox: Fn[] = [];
let sync: ReturnType<typeof syncStore<State>>;
function attach(init: () => State) {
  sync?.stop(); outbox = [];
  sync = syncStore<State>(KEY, {
    get: () => state, seed: init, pending: () => outbox, clear: (n) => { outbox = outbox.slice(n); },
    set: (v) => { state = outbox.reduce((s, f) => f(s), v); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* cache only */ } emit(); },
  });
}
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

async function commit(fn: (s: State) => State, who?: string, what?: string) {
  const apply: Fn = (s) => {
    const n = fn(s);
    return who && what ? { ...n, log: [{ at: Date.now(), who, what }, ...n.log].slice(0, 300) } : n;
  };
  state = apply(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* keep in memory */ }
  emit();
  outbox.push(apply);
  void sync.flush();
}
try { window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); emit(); } }); } catch { /* no window */ }

attach(seed);
export const getState = () => state;
export function useStore() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state);
}

const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const when = (ms: number) => fmt.format(ms);
export const clauseNo = (r: Resolution, id?: string | null) => (id ? r.operative.findIndex((o) => o.id === id) + 1 : 0);
export function target(r: Resolution | undefined, a: Amendment) {
  if (!r) return 'Unknown resolution';
  if (a.action === 'ADD') { const n = a.afterId ? clauseNo(r, a.afterId) : r.operative.length; return `New Clause ${n + 1}`; }
  const n = clauseNo(r, a.clauseId);
  return n ? `Clause ${n}` : 'Clause no longer exists';
}

/* ---------- actions (async so a network backend can drop in) ---------- */

/** Checked on the server, which rate-limits wrong guesses. Returns null for a wrong code; throws if locked out or offline. */
export async function login(code: string): Promise<AccessCode | null> {
  const r = await rpc<AccessCode | null>('portal_login', { p_code: code });
  if (r) setAuth(r.code);
  return r;
}
export const signOutAuth = () => setAuth(null);
export const restoreAuth = (code: string) => setAuth(code);
export const resetDemo = () => commit(() => seed());

export const setResolution = (id: string, patch: Partial<Resolution>, who: string, what: string) =>
  commit((s) => ({ ...s, resolutions: s.resolutions.map((r) => (r.id === id ? { ...r, ...patch } : r)) }), who, what);

export async function saveResolution(r: Resolution, who: string) {
  const exists = state.resolutions.some((x) => x.id === r.id);
  await commit((s) => ({ ...s, resolutions: exists ? s.resolutions.map((x) => (x.id === r.id ? r : x)) : [r, ...s.resolutions] }), who, `${exists ? 'Edited' : 'Drafted'} ${r.code}`);
}

export function nextResCode(committee: string, topic: number) {
  const n = state.resolutions.filter((r) => r.committee === committee && r.topic === topic).length + 1;
  return `${PREFIX[committee] ?? committee}/RES/${topic}.${n}`;
}

export async function submitAmendment(a: Omit<Amendment, 'id' | 'code' | 'status' | 'at'>, who: string) {
  const n = state.amendments.filter((x) => x.committee === a.committee).length + 1;
  const am: Amendment = { ...a, id: uid(), code: `AMD-${String(n).padStart(2, '0')}`, status: 'Pending Dais Review', at: Date.now() };
  await commit((s) => ({ ...s, amendments: [am, ...s.amendments] }), who, `Submitted ${am.code}`);
  return am;
}

/** Sets an amendment's status. Bringing one to the floor returns any other floor amendment in that committee to the queue. */
export async function setAmendment(id: string, status: AmStatus, who: string, note?: string) {
  const a = state.amendments.find((x) => x.id === id);
  if (!a) return;
  await commit((s) => ({
    ...s,
    amendments: s.amendments.map((x) =>
      x.id === id ? { ...x, status, note: note ?? x.note }
      : status === 'On the Floor' && x.committee === a.committee && x.status === 'On the Floor' ? { ...x, status: 'Approved · Queued' }
      : x),
  }), who, `${a.code} → ${status}${note ? ` (“${note}”)` : ''}`);
}

/** Marks an amendment Passed and merges it into its resolution, bumping the version. */
export async function passAmendment(id: string, who: string): Promise<string | null> {
  const a = state.amendments.find((x) => x.id === id);
  const r = a && state.resolutions.find((x) => x.id === a.resolutionId);
  if (!a || !r) return 'Amendment or resolution not found.';
  const merged = applyChange(r, { action: a.action, clauseId: a.clauseId, afterId: a.afterId, verb: a.verb, text: a.text, label: `${a.code} (${a.submitter}) ${a.action === 'ADD' ? 'added' : a.action === 'STRIKE' ? 'struck' : 'amended'} ${target(r, a)}` }, Date.now(), uid());
  if (!merged) return 'The clause this amendment targets no longer exists. Mark it Failed or Tabled instead.';
  await commit((s) => ({
    ...s,
    resolutions: s.resolutions.map((x) => (x.id === r.id ? merged : x)),
    amendments: s.amendments.map((x) => (x.id === id ? { ...x, status: 'Passed' } : x)),
  }), who, `${a.code} passed and merged into ${r.code} (${merged.history[0].to})`);
  return null;
}

export const setSession = (committee: string, st: SessionState, who: string) =>
  commit((s) => ({ ...s, sessions: { ...s.sessions, [committee]: st } }), who, `${committee} → ${st}`);
export const setSpeakers = (committee: string, list: string[]) =>
  commit((s) => ({ ...s, speakers: { ...s.speakers, [committee]: list } }));
export const setTimer = (committee: string, t: Timer) =>
  commit((s) => ({ ...s, timers: { ...s.timers, [committee]: t } }));
export const broadcast = (title: string, body: string, who: string) =>
  commit((s) => ({ ...s, broadcasts: [{ id: uid(), at: Date.now(), title, body }, ...s.broadcasts] }), who, `Broadcast: ${title}`);
export const removeBroadcast = (id: string) => commit((s) => ({ ...s, broadcasts: s.broadcasts.filter((b) => b.id !== id) }));

export type ServerCode = Omit<AccessCode, 'role'> & { role: Role | 'weekly-chair' };
export const listCodes = (secret: string) => rpc<ServerCode[]>('codes_list', { p_code: secret });
export async function generateCode(secret: string, c: Omit<AccessCode, 'code' | 'active'>, who: string) {
  const code = await rpc<string>('codes_add', { p_code: secret, p_role: c.role, p_name: c.name, p_committee: c.committee ?? null, p_delegation: c.delegation ?? null });
  if (c.role === 'delegate') await commit((s) => ({ ...s, codes: [...s.codes, { ...c, code: '', active: true }] }), who, `Issued code for ${c.name}`);
  return code;
}
export const toggleCode = (secret: string, code: string) => rpc<boolean>('codes_toggle', { p_code: secret, p_target: code });

/** A chair rewrites what their committee is doing in one programme slot. Empty text restores the default. */
export const setPlanEntry = (key: string, text: string, who: string) =>
  commit((s) => {
    const plan = { ...s.plan }; if (text.trim()) plan[key] = text.trim(); else delete plan[key];
    return { ...s, plan };
  }, who, `Updated the programme for ${key.split('|')[0]}`);


/* ---------- roll-call voting ---------- */

export const tally = (b?: Ballot) => {
  const v = Object.values(b?.votes ?? {});
  return { for: v.filter((x) => x === 'for').length, against: v.filter((x) => x === 'against').length, abstain: v.filter((x) => x === 'abstain').length };
};

/** Opens a vote on whatever is on the floor: the amendment if there is one, otherwise the resolution, otherwise a procedural motion. */
export async function openBallot(committee: string, who: string, motionId?: string) {
  if (state.ballots?.[committee]?.open) return;
  const mo = motionId ? state.motions?.[committee]?.find((x) => x.id === motionId) : undefined;
  const am = state.amendments.find((a) => a.committee === committee && a.status === 'On the Floor');
  const res = state.resolutions.find((r) => r.committee === committee && r.status === 'On the Floor');
  const b: Ballot = mo ? { id: uid(), kind: 'motion', refId: mo.id, subject: `Motion · ${motionText(mo)}`, open: true, at: Date.now(), votes: {} }
    : am ? { id: uid(), kind: 'amendment', refId: am.id, subject: `${am.code} · ${am.submitter} amendment (${am.action}) to ${state.resolutions.find((r) => r.id === am.resolutionId)?.code ?? 'the resolution'}`, open: true, at: Date.now(), votes: {} }
    : res ? { id: uid(), kind: 'resolution', refId: res.id, subject: `${res.code} · ${res.submitters[0] ?? 'Committee'} resolution · ${res.title}`, open: true, at: Date.now(), votes: {} }
    : { id: uid(), kind: 'motion', subject: 'Procedural motion', open: true, at: Date.now(), votes: {} };
  await commit((s) => ({ ...s, ballots: { ...(s.ballots ?? {}), [committee]: b }, sessions: mo ? { ...s.sessions, [committee]: 'Voting Procedure' } : s.sessions, motions: mo ? setMo(s, committee, mo.id, { status: 'On the floor' }) : s.motions }), who, `Voting opened on ${b.subject}`);
}
/** country = the delegation voting. A null vote withdraws it. Only works while the ballot is open. */
export const castVote = (committee: string, country: string, v: Vote | null, who?: string) =>
  commit((s) => {
    const b = s.ballots?.[committee];
    if (!b?.open) return s;
    const votes = { ...b.votes }; if (v) votes[country] = v; else delete votes[country];
    return { ...s, ballots: { ...s.ballots, [committee]: { ...b, votes } } };
  }, who, who ? `Set ${country}'s vote` : undefined);
export const cancelBallot = (committee: string, who: string) =>
  commit((s) => { const b = { ...(s.ballots ?? {}) }; delete b[committee]; return { ...s, ballots: b, sessions: { ...s.sessions, [committee]: 'In Session' } }; }, who, `Vote on ${committee} cancelled`);

/** Closes the vote, applies the majority to the item on the floor and returns the Floor to In Session. Abstentions do not count; a tie fails. */
export async function closeBallot(committee: string, who: string): Promise<string> {
  const b = state.ballots?.[committee];
  if (!b?.open) return '';
  const t = tally(b);
  const passed = t.for > t.against;
  const line = `${t.for} in favour, ${t.against} against, ${t.abstain} abstaining`;
  await commit((s) => ({ ...s, ballots: { ...s.ballots, [committee]: { ...b, open: false, closedAt: Date.now() } }, sessions: { ...s.sessions, [committee]: 'In Session' } }), who, `Voting closed on ${b.subject}: ${line}`);
  if (b.kind === 'amendment' && b.refId) {
    const err = passed ? await passAmendment(b.refId, who) : 'failed';
    if (err) await setAmendment(b.refId, 'Failed', who, passed ? err : line);
  } else if (b.kind === 'resolution' && b.refId) {
    await setResolution(b.refId, { status: passed ? 'Passed' : 'Failed', votes: { for: t.for, against: t.against, abstain: t.abstain } }, who, `${b.subject.split(' · ')[0]} ${passed ? 'passed' : 'failed'}: ${line}`);
  }
  if (b.kind === 'motion' && b.refId) {
    const mo = state.motions?.[committee]?.find((x) => x.id === b.refId);
    await commit((s) => ({ ...s, motions: setMo(s, committee, b.refId!, { status: passed ? 'Passed' : 'Failed' }) }));
    if (mo && passed) await applyMotion(mo, who);
  }
  return `${b.kind === 'motion' ? 'The motion' : b.subject.split(' · ')[0]} ${passed ? 'passed' : 'failed'}: ${line}.`;
}

/* ---------- presence, roll call, speaking requests, motions ---------- */

const setMo = (s: State, committee: string, id: string, patch: Partial<Motion>) => ({ ...(s.motions ?? {}), [committee]: (s.motions?.[committee] ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)) });

/** shortcut: a heartbeat write every 45 s per delegate; move to Supabase Realtime presence for 100+ delegates. */
export const ping = (committee: string, country: string, name: string, online = true) =>
  commit((s) => ({ ...s, presence: { ...(s.presence ?? {}), [committee]: { ...(s.presence?.[committee] ?? {}), [country]: { name, at: online ? Date.now() : 0 } } } }));
export const isOnline = (p?: { at: number }) => !!p && Date.now() - p.at < 120_000;

export const requestToSpeak = (committee: string, country: string) =>
  commit((s) => {
    const q = s.speakReq?.[committee] ?? [];
    return q.includes(country) || (s.speakers[committee] ?? []).includes(country) ? s : { ...s, speakReq: { ...(s.speakReq ?? {}), [committee]: [...q, country] } };
  });
export const answerSpeak = (committee: string, country: string, approve: boolean, who: string) =>
  commit((s) => ({
    ...s,
    speakReq: { ...(s.speakReq ?? {}), [committee]: (s.speakReq?.[committee] ?? []).filter((c) => c !== country) },
    speakers: approve && !(s.speakers[committee] ?? []).includes(country) ? { ...s.speakers, [committee]: [...(s.speakers[committee] ?? []), country] } : s.speakers,
  }), who, `${country} ${approve ? 'added to' : 'declined for'} the speakers' list`);

export const openRoll = (committee: string, who: string) =>
  commit((s) => ({ ...s, roll: { ...(s.roll ?? {}), [committee]: { open: true, marks: {} } } }), who, `Roll call opened in ${committee}`);
export const closeRoll = (committee: string, who: string) =>
  commit((s) => ({ ...s, roll: { ...(s.roll ?? {}), [committee]: { open: false, marks: s.roll?.[committee]?.marks ?? {} } } }), who, `Roll call closed in ${committee}`);
export const markRoll = (committee: string, country: string, mark: RollMark | null, who?: string) =>
  commit((s) => {
    const r = s.roll?.[committee] ?? { open: false, marks: {} };
    const marks = { ...r.marks }; if (mark) marks[country] = mark; else delete marks[country];
    return { ...s, roll: { ...(s.roll ?? {}), [committee]: { ...r, marks } } };
  }, who, who ? `Roll call: ${country} marked ${mark ?? 'unmarked'}` : undefined);

export const motionText = (m: Motion) => {
  const base: Record<MotionType, string> = { moderated: 'a moderated caucus', unmoderated: 'an unmoderated caucus', extend: 'to extend the caucus', suspend: 'to suspend the meeting', adjourn: 'to adjourn the meeting', close: 'to close debate', table: 'to table the debate', order: 'Point of order', info: 'Point of information', privilege: 'Point of personal privilege' };
  const bits = [m.minutes && `${m.minutes} min`, m.speaking && `${m.speaking} s per speaker`, m.topic && `“${m.topic}”`].filter(Boolean).join(', ');
  return `${m.by}: ${m.type === 'order' || m.type === 'info' || m.type === 'privilege' ? base[m.type] : `motion for ${base[m.type]}`}${bits ? ` (${bits})` : ''}`;
};
export const raiseMotion = (m: Omit<Motion, 'id' | 'status' | 'at'>) =>
  commit((s) => ({ ...s, motions: { ...(s.motions ?? {}), [m.committee]: [...(s.motions?.[m.committee] ?? []), { ...m, id: uid(), status: 'Proposed', at: Date.now() }] } }));
/** The Chair proposes a caucus on a delegation's behalf and puts it straight to a vote. */
export async function proposeMotion(m: Omit<Motion, 'id' | 'status' | 'at'>, who: string) {
  const id = uid();
  await commit((s) => ({ ...s, motions: { ...(s.motions ?? {}), [m.committee]: [...(s.motions?.[m.committee] ?? []), { ...m, id, status: 'Proposed', at: Date.now() }] } }), who, `Chair entered ${motionText({ ...m, id, status: 'Proposed', at: 0 })}`);
  await openBallot(m.committee, who, id);
}
export const answerMotion = (committee: string, id: string, status: MotionStatus, who: string) =>
  commit((s) => ({ ...s, motions: setMo(s, committee, id, { status }) }), who, `Motion ${status.toLowerCase()}`);

/** What a passed motion does to the floor: caucuses set the state and clock; the rest are recorded for the Chair to act on. */
async function applyMotion(m: Motion, who: string) {
  const c = m.committee;
  if (m.type === 'moderated') {
    const d = (m.speaking ?? 60) * 1000;
    await commit((s) => ({ ...s, sessions: { ...s.sessions, [c]: 'Moderated Caucus' }, timers: { ...s.timers, [c]: { duration: d, endsAt: null, left: d } } }), who, `Moderated caucus: ${m.minutes ?? 10} min, ${m.speaking ?? 60} s per speaker`);
  } else if (m.type === 'unmoderated') {
    const d = (m.minutes ?? 10) * 60_000;
    await commit((s) => ({ ...s, sessions: { ...s.sessions, [c]: 'Unmoderated Caucus' }, timers: { ...s.timers, [c]: { duration: d, endsAt: Date.now() + d, left: d } } }), who, `Unmoderated caucus: ${m.minutes ?? 10} min`);
  } else if (m.type === 'extend') {
    await commit((s) => { const t = s.timers[c]; if (!t) return s; const add = (m.minutes ?? 5) * 60_000; return { ...s, timers: { ...s.timers, [c]: { duration: t.duration + add, endsAt: t.endsAt ? t.endsAt + add : null, left: t.left + (t.endsAt ? 0 : add) } } }; }, who, `Caucus extended by ${m.minutes ?? 5} min`);
  }
}
