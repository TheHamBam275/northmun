import { useSyncExternalStore } from 'react';
import { syncStore } from './cloud';

/**
 * Weekly MUN: accounts, sessions and who sits where.
 * Shared through Supabase (see cloud.ts) so sessions and accounts work across devices; localStorage is an instant cache.
 */

export type WRole = 'chair' | 'delegate';
export interface Account { id: string; name: string; salt: string; hash: string; role?: WRole }
export const roleOf = (a: Account): WRole => a.role ?? 'chair';
export interface WCommittee { code: string; title: string; topic?: string; countries: string[] }
export interface Member { accountId: string; name: string; committee?: string; country?: string }
export interface WSession { code: string; name: string; hostId: string; committees: WCommittee[]; members: Member[]; createdAt: number }
export interface ChairCode { code: string; name: string; active: boolean }
interface W { accounts: Account[]; sessions: WSession[]; chairCodes?: ChairCode[] }
const DEMO_CHAIR: ChairCode = { code: '300001', name: 'Weekly Chair', active: true };
export const chairCodes = (w: W) => w.chairCodes ?? [DEMO_CHAIR];

const KEY = 'northmun-weekly-v1';
const USER = 'northmun-weekly-user';
const load = (): W => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) as W; } catch { /* blocked */ } return { accounts: [], sessions: [] }; };
let state = load();
const subs = new Set<() => void>();
const cache = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* memory only */ } subs.forEach((f) => f()); };
type Fn = (w: W) => W;
let outbox: Fn[] = [];
const sync = syncStore<W>(KEY, {
  get: () => state, seed: () => state, pending: () => outbox, clear: (n) => { outbox = outbox.slice(n); },
  set: (v) => { state = outbox.reduce((w, f) => f(w), v); cache(); },
});
const mutate = (fn: Fn) => { state = fn(state); cache(); outbox.push(fn); void sync.flush(); };
try { window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); subs.forEach((f) => f()); } }); } catch { /* no window */ }
export const useWeekly = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state);

const rid = () => Math.random().toString(36).slice(2, 10);
const norm = (n: string) => n.trim().replace(/\s+/g, ' ').toLowerCase();
async function hash(pw: string, salt: string) {
  if (!globalThis.crypto?.subtle) return btoa(unescape(encodeURIComponent(salt + pw)));
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pw}`));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/* ---------- accounts ---------- */
export const currentId = () => { try { return sessionStorage.getItem(USER); } catch { return null; } };
export const signOut = () => { try { sessionStorage.removeItem(USER); } catch { /* ignore */ } };

export async function register(fullName: string, password: string, role: WRole): Promise<string | null> {
  const name = fullName.trim().replace(/\s+/g, ' ');
  if (name.split(' ').length < 2) return 'Please enter your full name (first and last).';
  if (password.length < 6) return 'Choose a password of at least 6 characters.';
  await sync.refresh();
  if (state.accounts.some((a) => norm(a.name) === norm(name))) return 'That name already has an account. Sign in, or add a middle initial.';
  const salt = rid();
  const a: Account = { id: rid(), name, salt, hash: await hash(password, salt), role };
  mutate((w) => ({ ...w, accounts: [...w.accounts, a] }));
  try { sessionStorage.setItem(USER, a.id); } catch { /* memory only */ }
  return null;
}
export async function signIn(fullName: string, password: string, role: WRole): Promise<string | null> {
  await sync.refresh();
  const a = state.accounts.find((x) => norm(x.name) === norm(fullName));
  if (!a || a.hash !== (await hash(password, a.salt))) return 'Name or password is not right.';
  if (roleOf(a) !== role) return `That account is a ${roleOf(a)} account. Use the ${roleOf(a)} sign-in instead.`;
  try { sessionStorage.setItem(USER, a.id); } catch { /* memory only */ }
  return null;
}

/** Weekly chairs have no account: an access code issued by the Secretariat is their identity. */
export async function signInChair(code: string): Promise<string | null> {
  await sync.refresh();
  const c = chairCodes(state).find((x) => x.code === code.trim() && x.active);
  if (!c) return 'That code is not recognised or has been revoked.';
  const id = `chair-${c.code}`;
  if (!state.accounts.some((a) => a.id === id)) mutate((w) => (w.accounts.some((a) => a.id === id) ? w : { ...w, accounts: [...w.accounts, { id, name: c.name, salt: '', hash: '', role: 'chair' }] }));
  try { sessionStorage.setItem(USER, id); } catch { /* memory only */ }
  return null;
}
export function addChairCode(name: string): string {
  let code = '';
  do code = String(300000 + Math.floor(Math.random() * 100000)); while (chairCodes(state).some((c) => c.code === code));
  mutate((w) => ({ ...w, chairCodes: [...chairCodes(w), { code, name: name.trim() || 'Weekly Chair', active: true }] }));
  return code;
}
export const toggleChairCode = (code: string) => mutate((w) => ({ ...w, chairCodes: chairCodes(w).map((c) => (c.code === code ? { ...c, active: !c.active } : c)) }));

/* ---------- sessions ---------- */
export function createSession(hostId: string, name: string, committees: WCommittee[]): string {
  let code = '';
  do code = String(100000 + Math.floor(Math.random() * 900000)); while (state.sessions.some((s) => s.code === code));
  mutate((w) => ({ ...w, sessions: [...w.sessions, { code, name: name.trim() || 'Weekly session', hostId, committees, members: [], createdAt: Date.now() }] }));
  return code;
}
const patch = (code: string, fn: (s: WSession) => WSession) => mutate((w) => ({ ...w, sessions: w.sessions.map((s) => (s.code === code ? fn(s) : s)) }));

export async function joinSession(code: string, a: Account): Promise<string | null> {
  await sync.refresh();
  const s = state.sessions.find((x) => x.code === code.trim());
  if (!s) return 'No session has that code. Check it with your chair.';
  if (s.hostId === a.id || s.members.some((m) => m.accountId === a.id)) return null;
  patch(s.code, (x) => ({ ...x, members: [...x.members, { accountId: a.id, name: a.name }] }));
  return null;
}
export const assign = (code: string, accountId: string, committee?: string, country?: string) =>
  patch(code, (s) => ({ ...s, members: s.members.map((m) => (m.accountId === accountId ? { ...m, committee, country } : m)) }));
export const setCommittees = (code: string, committees: WCommittee[]) => patch(code, (s) => ({ ...s, committees }));
export const removeMember = (code: string, accountId: string) => patch(code, (s) => ({ ...s, members: s.members.filter((m) => m.accountId !== accountId) }));

/* ---------- country sets ---------- */
export const UNSC = ['China', 'France', 'Russian Federation', 'United Kingdom', 'United States', 'Bahrain', 'Colombia', 'Democratic Republic of the Congo', 'Latvia', 'Liberia', 'Denmark', 'Greece', 'Pakistan', 'Panama', 'Somalia'];
export const G20 = ['Argentina', 'Australia', 'Brazil', 'Canada', 'China', 'France', 'Germany', 'India', 'Indonesia', 'Italy', 'Japan', 'Mexico', 'Russian Federation', 'Saudi Arabia', 'South Africa', 'Republic of Korea', 'Türkiye', 'United Kingdom', 'United States', 'European Union', 'African Union'];
export const codeOf = (title: string, taken: string[]) => {
  const base = (title.match(/[A-Za-z0-9]+/g) ?? ['C']).map((w, _, a) => (a.length > 1 ? w[0] : w.slice(0, 4))).join('').toUpperCase().slice(0, 6) || 'COM';
  let c = base, n = 2;
  while (taken.includes(c)) c = `${base}${n++}`;
  return c;
};
