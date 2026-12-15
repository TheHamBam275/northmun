// Run: node --experimental-strip-types src/services/diff.test.ts
import assert from 'node:assert/strict';
import { applyChange, diffWords, type Doc } from './diff.ts';

const join = (p: { t: string; w: string }[], keep: string) => p.filter((x) => x.t === 'same' || x.t === keep).map((x) => x.w).join('');

{
  const a = 'Calls upon all Member States to cooperate in good faith';
  const b = 'Calls upon all coastal States to cooperate fully in good faith';
  const d = diffWords(a, b);
  assert.equal(join(d, 'del'), a, 'deletions + same rebuild the original');
  assert.equal(join(d, 'add'), b, 'additions + same rebuild the new text');
  assert.ok(d.some((x) => x.t === 'del' && x.w.includes('Member')));
  assert.ok(d.some((x) => x.t === 'add' && x.w.includes('coastal')));
  assert.deepEqual(diffWords('same text', 'same text'), [{ t: 'same', w: 'same text' }]);
}

{
  const doc: Doc = { version: 0, history: [], operative: [
    { id: 'a', verb: 'Calls upon', text: 'one;' }, { id: 'b', verb: 'Urges', text: 'two;' }, { id: 'c', verb: 'Decides', text: 'three.' },
  ] };
  const s = applyChange(doc, { action: 'STRIKE', clauseId: 'b', label: 'AMD-01' }, 1, 'x')!;
  assert.deepEqual(s.operative.map((o) => o.id), ['a', 'c']);
  assert.equal(s.version, 1);
  assert.equal(s.history[0].from + '>' + s.history[0].to, 'v1.0>v1.1');

  const ad = applyChange(s, { action: 'ADD', afterId: 'a', verb: 'Requests', text: 'new;', label: 'AMD-02' }, 2, 'n')!;
  assert.deepEqual(ad.operative.map((o) => o.id), ['a', 'n', 'c']);
  const end = applyChange(ad, { action: 'ADD', afterId: null, verb: 'Further', text: 'last.', label: 'AMD-03' }, 3, 'z')!;
  assert.equal(end.operative.at(-1)!.id, 'z');

  const am = applyChange(end, { action: 'AMEND', clauseId: 'c', text: 'three, revised.', label: 'AMD-04' }, 4, 'q')!;
  assert.equal(am.operative.find((o) => o.id === 'c')!.text, 'three, revised.');
  assert.equal(am.operative.find((o) => o.id === 'c')!.verb, 'Decides', 'verb kept when not changed');
  assert.equal(am.version, 4);
  assert.equal(am.history.length, 4);

  assert.equal(applyChange(am, { action: 'STRIKE', clauseId: 'b', label: 'gone' }, 5, 'y'), null, 'missing target is refused');
  assert.equal(doc.operative.length, 3, 'original document not mutated');
}
console.log('diff tests passed');
