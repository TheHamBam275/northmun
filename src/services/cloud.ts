/**
 * Tiny Supabase sync: one JSON document per key in the `kv` table, optimistic versioning, 1.2 s polling.
 * Reads are public. Writes go through the kv_put function, which checks the caller's access code (conference) on the server.
 * shortcut: polling instead of Realtime; weekly rows are open to writes (accounts are name + password) and any valid code can write any conference field. Move to per-role RPCs or Supabase Auth if that matters.
 */
const URL = 'https://plcigtxspjkssrsxspbb.supabase.co/rest/v1/kv';
const KEY = 'sb_publishable_oRxKV_L49hLSow0Ur33ZLQ_mFtX6L35';
const H = { apikey: KEY, 'Content-Type': 'application/json' };
const RPC = 'https://plcigtxspjkssrsxspbb.supabase.co/rest/v1/rpc/';
let auth = '';
/** The signed-in access code, sent with every conference write. Never stored in the shared state. */
export const setAuth = (code: string | null) => { auth = code ?? ''; };
export const getAuth = () => auth;
/** Calls a server function. Throws on failure so callers can tell "wrong code" from "offline". */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const r = await fetch(RPC + fn, { method: 'POST', headers: H, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(r.status === 429 || r.status === 400 && (await r.clone().text()).includes('too many') ? 'too many attempts' : `rpc ${r.status}`);
  return (await r.json()) as T;
}
export interface Row<T> { value: T; version: number }

export async function pull<T>(key: string, after = 0): Promise<Row<T> | null> {
  try {
    const r = await fetch(`${URL}?key=eq.${encodeURIComponent(key)}&version=gt.${after}&select=value,version`, { headers: H });
    if (!r.ok) return null;
    const [row] = (await r.json()) as Row<T>[];
    return row ?? null;
  } catch { return null; }
}

/** base = version we built on (0 = create). Returns the new version, or null if someone else wrote first / offline. */
export async function push<T>(key: string, value: T, base: number): Promise<number | null> {
  try { return (await rpc<number | null>('kv_put', { p_code: auth, p_key: key, p_value: value, p_base: base })) ?? null; } catch { return null; }
}

/**
 * Keeps a local store and its cloud row in step.
 * get/set read and write the store; changes() lists edits not yet confirmed (replayed on top of fresher data after a clash).
 */
export function syncStore<T>(key: string, opts: { get: () => T; set: (v: T) => void; seed: () => T; pending: () => ((s: T) => T)[]; clear: (n: number) => void }) {
  let ver = 0, stop = false, busy = false;
  const flush = async () => {
    if (busy) return; busy = true;
    try {
      for (let i = 0; i < 8; i++) {
        const fns = opts.pending();
        if (!fns.length) break;
        let base = opts.get();
        if (ver) base = (await pull<T>(key, ver - 1) as Row<T> | null)?.value ?? base;
        const next = fns.reduce((s, f) => f(s), base);
        const v = await push(key, next, ver);
        if (v) { ver = v; opts.clear(fns.length); opts.set(next); }
        else { const row = await pull<T>(key); if (row) { ver = row.version; opts.set(row.value); } }
      }
    } finally { busy = false; }
  };
  const tick = async () => {
    if (stop || document.hidden || busy) return;
    if (opts.pending().length) return flush(); // retry edits that failed while offline
    const row = await pull<T>(key, ver);
    if (row && !opts.pending().length) { ver = row.version; opts.set(row.value); }
  };
  (async () => {
    const row = await pull<T>(key);
    if (row) { ver = row.version; if (!opts.pending().length) opts.set(row.value); }
    else { const v = await push(key, opts.get(), 0); if (v) ver = v; }
  })();
  const id = setInterval(tick, 1200);
  return { flush, refresh: tick, stop: () => { stop = true; clearInterval(id); } };
}
