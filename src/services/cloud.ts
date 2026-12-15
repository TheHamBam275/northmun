/**
 * Tiny Supabase sync: one JSON document per key in the `kv` table, optimistic versioning, 1.2 s polling.
 * shortcut: polling instead of Realtime sockets and an open anon-key table; harden with auth + RLS per room before anything sensitive goes in.
 */
const URL = 'https://plcigtxspjkssrsxspbb.supabase.co/rest/v1/kv';
const KEY = 'sb_publishable_oRxKV_L49hLSow0Ur33ZLQ_mFtX6L35';
const H = { apikey: KEY, 'Content-Type': 'application/json' };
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
  try {
    const body = JSON.stringify({ key, value, version: base + 1, updated_at: new Date().toISOString() });
    const r = base === 0
      ? await fetch(URL, { method: 'POST', headers: { ...H, Prefer: 'return=representation' }, body })
      : await fetch(`${URL}?key=eq.${encodeURIComponent(key)}&version=eq.${base}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=representation' }, body: JSON.stringify({ value, version: base + 1, updated_at: new Date().toISOString() }) });
    if (!r.ok) return null;
    const rows = (await r.json()) as unknown[];
    return rows.length ? base + 1 : null;
  } catch { return null; }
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
