import { useSyncExternalStore } from 'react';
import { applyChange, type Action, type Clause, type Revision } from './diff';

/**
 * Live portal store. Every write goes through an async action so the UI never touches storage directly.
 * shortcut: data lives in this browser's localStorage. For a live conference, re-implement `commit` and
 * the loader against Supabase Realtime/Postgres; the components only use the exported actions and useStore.
 */

export type Role = 'delegate' | 'chair' | 'secretariat';
export type ResStatus = 'Draft' | 'Submitted' | 'On the Floor' | 'Passed' | 'Failed';
export type AmStatus = 'Pending Dais Review' | 'Approved · Queued' | 'On the Floor' | 'Passed' | 'Failed' | 'Tabled' | 'Returned';
export type SessionState = 'In Session' | 'Moderated Caucus' | 'Unmoderated Caucus' | 'Voting Procedure';
export type { Action, Clause, Revision };

export interface Preamble { verb: string; text: string }
export interface Resolution {
  id: string; committee: string; code: string; title: string; topic: number; status: ResStatus; approved: boolean;
  submitters: string[]; cosubmitters: string[]; signatories: string[];
  preamble: Preamble[]; operative: Clause[]; version: number; history: Revision[];
  votes?: { for: number; against: number; abstain: number }; at: number;
}
export interface Amendment {
  id: string; code: string; committee: string; resolutionId: string; action: Action;
  clauseId?: string; afterId?: string | null; verb?: string; text?: string;
  classification: 'Friendly' | 'Unfriendly'; submitter: string; cosignatories: string[];
  status: AmStatus; note?: string; at: number;
}
export interface AccessCode { code: string; role: Role; name: string; committee?: string; delegation?: string; active: boolean }
export interface Broadcast { id: string; at: number; title: string; body: string }
export interface Timer { duration: number; endsAt: number | null; left: number }
export interface LogEntry { at: number; who: string; what: string }
export interface State {
  resolutions: Resolution[]; amendments: Amendment[]; codes: AccessCode[]; broadcasts: Broadcast[];
  sessions: Record<string, SessionState>; speakers: Record<string, string[]>; timers: Record<string, Timer>; log: LogEntry[];
}

export const PREFIX: Record<string, string> = { UNSC: 'UNSC', UNDP: 'UNDP', HOC: 'HOC', G20: 'G20' };
export const uid = () => Math.random().toString(36).slice(2, 10);
const T = (iso: string) => Date.parse(iso);

function seed(): State {
  const c = (verb: string, text: string, subs?: string[]): Clause => ({ id: uid(), verb, text, subs });
  const unsc: Resolution = {
    id: uid(), committee: 'UNSC', code: 'UNSC/RES/1.1', topic: 1, status: 'On the Floor', approved: true,
    title: 'Safeguarding Freedom of Navigation and Maritime Security in Contested Waters',
    submitters: ['United Kingdom'], cosubmitters: ['France', 'Japan', 'Republic of Korea'], signatories: ['Ghana', 'Ecuador', 'Malta', 'Switzerland'],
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
    submitters: ['Ghana', 'Bangladesh'], cosubmitters: ['Ireland', 'Rwanda', 'Chile', 'Philippines'], signatories: ['Brazil', 'Kenya', 'Norway', 'Peru', 'Sri Lanka'],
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
    submitters: ['Brazil'], cosubmitters: ['South Africa', 'Indonesia', 'India'], signatories: ['Mexico', 'Argentina', 'Türkiye'],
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
    resolutions: [unsc, ga1, ga3],
    amendments: [
      { id: uid(), code: 'AMD-01', committee: 'UNSC', resolutionId: unsc.id, action: 'AMEND', clauseId: o[0].id, verb: 'Calls upon',
        text: 'all Member States to resolve maritime disputes exclusively through peaceful means in accordance with international law, including through the International Tribunal for the Law of the Sea;',
        classification: 'Friendly', submitter: 'Ecuador', cosignatories: ['Malta'], status: 'On the Floor', at: T('2027-04-24T11:30:00+01:00') },
      { id: uid(), code: 'AMD-02', committee: 'UNSC', resolutionId: unsc.id, action: 'STRIKE', clauseId: o[1].id,
        classification: 'Unfriendly', submitter: 'China', cosignatories: ['Russian Federation'], status: 'Approved · Queued', at: T('2027-04-24T11:42:00+01:00') },
      { id: uid(), code: 'AMD-03', committee: 'UNSC', resolutionId: unsc.id, action: 'ADD', afterId: o[3].id, verb: 'Further requests',
        text: 'that the report include the perspectives of small island developing states and landlocked states dependent on maritime trade;',
        classification: 'Friendly', submitter: 'Ghana', cosignatories: ['Switzerland'], status: 'Pending Dais Review', at: T('2027-04-24T12:05:00+01:00') },
      { id: uid(), code: 'AMD-01', committee: 'UNDP', resolutionId: ga1.id, action: 'AMEND', clauseId: ga1.operative[2].id, verb: 'Establishes',
        text: 'a pooled fund, administered by UNDP, to support locally led infrastructure, health and education in least developed countries;',
        classification: 'Friendly', submitter: 'Germany', cosignatories: ['Netherlands'], status: 'Passed', at: T('2027-04-24T15:50:00+01:00') },
      { id: uid(), code: 'AMD-01', committee: 'G20', resolutionId: ga3.id, action: 'ADD', afterId: null, verb: 'Encourages',
        text: 'creditors to publish the terms of all restructuring agreements;',
        classification: 'Friendly', submitter: 'South Africa', cosignatories: [], status: 'Pending Dais Review', at: T('2027-04-24T15:10:00+01:00') },
    ],
    codes: [
      { code: '100001', role: 'delegate', name: 'Delegate of the United Kingdom', committee: 'UNSC', delegation: 'United Kingdom', active: true },
      { code: '100002', role: 'delegate', name: 'Delegate of France', committee: 'UNSC', delegation: 'France', active: true },
      { code: '100003', role: 'delegate', name: 'Delegate of Brazil', committee: 'G20', delegation: 'Brazil', active: true },
      { code: '200001', role: 'chair', name: 'Head Chair, UNSC', committee: 'UNSC', active: true },
      { code: '200002', role: 'chair', name: 'Head Chair, G20', committee: 'G20', active: true },
      { code: '900001', role: 'secretariat', name: 'Mustafa Burawi, Secretary-General', active: true },
    ],
    broadcasts: [{ id: uid(), at: T('2027-04-24T09:10:00+01:00'), title: 'Welcome to Day 02', body: 'Committee sessions begin at 09:30. Resolution submission closes at 16:00.' }],
    sessions: { UNSC: 'Moderated Caucus', UNDP: 'In Session', HOC: 'In Session', G20: 'Unmoderated Caucus' },
    speakers: { UNSC: ['France', 'Japan', 'Ecuador'] },
    timers: {},
    log: [],
  };
}

const KEY = 'northmun-portal-v4';
function load(): State {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) as State; } catch { /* blocked or corrupt */ }
  return seed();
}
let state = load();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

async function commit(fn: (s: State) => State, who?: string, what?: string) {
  state = fn(state);
  if (who && what) state = { ...state, log: [{ at: Date.now(), who, what }, ...state.log].slice(0, 300) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* keep in memory */ }
  emit();
}
try { window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); emit(); } }); } catch { /* no window */ }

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

export const login = async (code: string) => state.codes.find((c) => c.code === code && c.active) ?? null;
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

export async function generateCode(c: Omit<AccessCode, 'code' | 'active'>, who: string) {
  const taken = new Set(state.codes.map((x) => x.code));
  const base = { delegate: 100000, chair: 200000, secretariat: 900000 }[c.role];
  let code = '';
  do code = String(base + Math.floor(Math.random() * 99999) + 1); while (taken.has(code));
  await commit((s) => ({ ...s, codes: [...s.codes, { ...c, code, active: true }] }), who, `Issued code for ${c.name}`);
  return code;
}
export const toggleCode = (code: string, who: string) =>
  commit((s) => ({ ...s, codes: s.codes.map((c) => (c.code === code ? { ...c, active: !c.active } : c)) }), who, `Toggled access code ${code}`);
