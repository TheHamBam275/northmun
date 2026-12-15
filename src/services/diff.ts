// Pure document logic: word diff for redlines and applying amendments to a resolution.
// No React, no storage, so it can be tested on its own (diff.test.ts).

export type Piece = { t: 'same' | 'del' | 'add'; w: string };

/** Word-level diff (LCS). Whitespace is kept attached to words so joining pieces rebuilds the text. */
export function diffWords(a: string, b: string): Piece[] {
  const A = a.split(/(?<=\s)/), B = b.split(/(?<=\s)/);
  const n = A.length, m = B.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i][j] = A[i].trim() === B[j].trim() ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Piece[] = [];
  const push = (t: Piece['t'], w: string) => {
    const last = out[out.length - 1];
    if (last && last.t === t) last.w += w; else out.push({ t, w });
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i].trim() === B[j].trim()) { push('same', B[j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push('del', A[i++]);
    else push('add', B[j++]);
  }
  while (i < n) push('del', A[i++]);
  while (j < m) push('add', B[j++]);
  return out;
}

export interface Clause { id: string; verb: string; text: string; subs?: string[] }
export interface Revision { at: number; from: string; to: string; note: string }
export interface Doc { operative: Clause[]; version: number; history: Revision[] }
export type Action = 'ADD' | 'STRIKE' | 'AMEND';
export interface Change { action: Action; clauseId?: string; afterId?: string | null; verb?: string; text?: string; subs?: string[]; label: string }

export const ver = (v: number) => `v1.${v}`;

/** Applies a passed amendment to the document. Returns null if the target clause no longer exists. */
export function applyChange<T extends Doc>(doc: T, c: Change, at: number, newId: string): T | null {
  const ops = [...doc.operative];
  const idx = c.clauseId ? ops.findIndex((o) => o.id === c.clauseId) : -1;
  if (c.action === 'ADD') {
    const after = c.afterId ? ops.findIndex((o) => o.id === c.afterId) : ops.length - 1;
    if (c.afterId && after < 0) return null;
    ops.splice(after + 1, 0, { id: newId, verb: c.verb ?? '', text: c.text ?? '', subs: c.subs?.length ? c.subs : undefined });
  } else {
    if (idx < 0) return null;
    if (c.action === 'STRIKE') ops.splice(idx, 1);
    else ops[idx] = { ...ops[idx], verb: c.verb ?? ops[idx].verb, text: c.text ?? ops[idx].text, subs: c.subs ?? ops[idx].subs };
  }
  const version = doc.version + 1;
  return { ...doc, operative: ops, version, history: [{ at, from: ver(doc.version), to: ver(version), note: c.label }, ...doc.history] };
}
