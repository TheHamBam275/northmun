import { useStore } from '../services/portalStore';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { History, X } from 'lucide-react';
import { diffWords } from '../services/diff';
import { target, when, type Amendment, type Resolution } from '../services/portalStore';
import { EASE, useDialog } from '../components/ui';
import { committees, type Committee } from '../data/conference';

// Weekly sessions bring their own committees. These flags are set at the top of a portal's render, before its children read them.
let dyn: Committee[] = [];
let weekly = false;
export const setScopeInfo = (committeesIn: Committee[], isWeeklyMode: boolean) => { dyn = committeesIn; weekly = isWeeklyMode; };
export const isWeekly = () => weekly;
export const projectorHref = (code: string) => `#${weekly ? 'weekly-projector' : 'projector'}-${code.toLowerCase()}`;
export const committeeOf = (code?: string) => dyn.find((c) => c.code === code) ?? (weekly ? undefined : committees.find((c) => c.code === code));

const tone: Record<string, string> = {
  Draft: 'border-hairline text-ink-2',
  Submitted: 'border-[#9a6700] text-[#9a6700]',
  'Pending Dais Review': 'border-[#9a6700] text-[#9a6700]',
  'Approved · Queued': 'border-accent text-accent',
  'On the Floor': 'border-accent bg-accent text-cta-ink',
  Passed: 'border-[var(--diff-add-ink)] bg-[var(--diff-add-bg)] text-[var(--diff-add-ink)]',
  Failed: 'border-[var(--diff-strike-ink)] bg-[var(--diff-strike-bg)] text-[var(--diff-strike-ink)]',
  Tabled: 'border-hairline text-ink-2',
  Returned: 'border-[#9a6700] text-[#9a6700]',
};

export function Pill({ s }: { s: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <m.span key={s} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
        transition={{ duration: 0.25, ease: EASE }}
        className={`meta inline-flex items-center whitespace-nowrap border px-2 py-0.5 ${tone[s] ?? 'border-hairline text-ink-2'}`}>
        {s === 'Passed' && '✓ '}{s}
      </m.span>
    </AnimatePresence>
  );
}

export const Tag = ({ children, strong }: { children: ReactNode; strong?: boolean }) => (
  <span className={`meta inline-flex items-center whitespace-nowrap border px-2 py-0.5 ${strong ? 'border-ink text-ink' : 'border-hairline text-ink-2'}`}>{children}</span>
);

export const inputCls = 'w-full border border-hairline bg-surface-elevated px-3 py-2.5 text-[16px] text-ink';
export const btn = 'meta inline-flex items-center justify-center gap-2 border px-3.5 py-2.5 transition-colors disabled:opacity-40';
export const btnSolid = `${btn} border-ink bg-cta text-cta-ink hover:opacity-90`;
export const btnLine = `${btn} border-hairline hover:border-ink`;

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="meta text-ink-2">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1 block text-sm text-ink-2">{hint}</span>}
    </label>
  );
}

/** Right-hand slide-over panel with focus trap and Esc to close. */
export function Drawer({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(onClose, ref);
  return (
    <div className="fixed inset-0 z-50">
      <m.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={onClose} />
      <m.div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className={`absolute inset-y-0 right-0 flex w-full flex-col border-l border-hairline bg-surface text-ink ${wide ? 'max-w-[860px]' : 'max-w-[560px]'}`}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 36, stiffness: 420 }}>
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3 sm:px-7">
          <h2 className="font-serif text-2xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center text-ink-2 hover:text-ink"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
      </m.div>
    </div>
  );
}

const subLabel = (i: number) => String.fromCharCode(97 + i);

/** Structured UN resolution: header, italic preambulatory verbs, numbered operative clauses with anchors. */
export function ResolutionViewer({ r, onClause, highlight, big, onHistory }: {
  r: Resolution; onClause?: (clauseId: string) => void; highlight?: string; big?: boolean; onHistory?: () => void;
}) {
  const c = committeeOf(r.committee);
  return (
    <article className={`border border-hairline bg-surface-elevated ${big ? 'p-5 sm:p-8 lg:p-12' : 'p-4 sm:p-8'}`}>
      <header className="border-b border-hairline pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-accent">{r.code}</span>
          <Tag strong>{r.committee}</Tag>
          <Pill s={r.status} />
          <span className="meta text-ink-2">v1.{r.version}</span>
          {onHistory && (
            <button onClick={onHistory} className="meta ml-auto inline-flex items-center gap-1.5 text-ink-2 hover:text-ink">
              <History size={14} aria-hidden /> History ({r.history.length})
            </button>
          )}
        </div>
        <h2 className={`mt-4 font-serif leading-[1.08] ${big ? 'text-3xl sm:text-5xl' : 'text-[1.7rem] sm:text-4xl'}`}>{r.title}</h2>
        <p className="meta mt-2 text-ink-2">Topic {r.topic}: {c?.agenda[r.topic - 1] ?? ''}</p>
        {!big && (
          <dl className="mt-5 grid gap-3 text-[14px] sm:grid-cols-2">
            {([['Submitted by', r.submitters], ['Co-submitters', r.cosubmitters]] as const).map(([k, v]) => (
              <div key={k}><dt className="meta text-ink-2">{k}</dt><dd className="mt-1">{v.join(', ') || '—'}</dd></div>
            ))}
          </dl>
        )}
        {r.votes && <p className="meta mt-4 text-ink">Vote: {r.votes.for} for · {r.votes.against} against · {r.votes.abstain} abstaining</p>}
      </header>

      <div className={`mt-6 space-y-3 ${big ? 'text-lg leading-relaxed sm:text-2xl' : 'text-[16px] leading-[1.7]'}`}>
        <p className="font-serif text-xl italic text-ink-2">The {({ UNSC: 'Security Council', UNDP: 'Executive Board', HOC: 'House of Commons', G20: 'Leaders of the G20' } as Record<string, string>)[r.committee] ?? r.committee},</p>
        {r.preamble.map((p, i) => (
          <p key={i} className="pl-3 sm:pl-6"><em className="font-serif text-[1.1em]">{p.verb}</em> {p.text}</p>
        ))}
      </div>

      <ol className={`mt-6 space-y-1 ${big ? 'text-lg leading-relaxed sm:text-2xl' : 'text-[16px] leading-[1.7]'}`}>
        {r.operative.map((o, i) => {
          const on = highlight === o.id;
          return (
            <li key={o.id} id={`clause-${o.id}`} className={`group grid grid-cols-[2.2rem_1fr] gap-x-2 px-2 py-2 transition-colors ${on ? 'bg-[rgba(18,96,183,0.08)] shadow-[inset_3px_0_0_var(--accent-brand)]' : onClause ? 'hover:bg-surface' : ''}`}>
              {onClause ? (
                <button onClick={() => onClause(o.id)} aria-label={`Propose an amendment to clause ${i + 1}`} title="Amend this clause"
                  className="self-start pt-0.5 text-left font-mono text-accent underline-offset-4 hover:underline">{i + 1}.</button>
              ) : <span className="self-start pt-0.5 font-mono text-accent">{i + 1}.</span>}
              <div>
                <span className="font-semibold underline decoration-1 underline-offset-4">{o.verb}</span> {o.text}
                {o.subs && (
                  <ol className="mt-1 space-y-1">
                    {o.subs.map((s, j) => <li key={j} className="grid grid-cols-[1.6rem_1fr]"><span className="font-mono text-ink-2">{subLabel(j)}.</span><span>{s};</span></li>)}
                  </ol>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

/** The redline itself: strike, insertion or word-level before → after. */
export function Redline({ a, r, big }: { a: Amendment; r?: Resolution; big?: boolean }) {
  const cur = r?.operative.find((o) => o.id === a.clauseId);
  const size = big ? 'text-lg leading-relaxed sm:text-2xl' : 'text-[15px] leading-[1.7]';
  if (a.action === 'ADD') {
    return (
      <div className={`border-l-[3px] border-[var(--diff-add-ink)] bg-[var(--diff-add-bg)] px-4 py-3 text-[var(--diff-add-ink)] ${size}`}>
        <p className="meta mb-1">+ New clause</p>
        <span className="font-semibold underline underline-offset-4">{a.verb}</span> {a.text}
      </div>
    );
  }
  if (!cur) return <p className="text-sm text-ink-2">The clause this amendment targets is no longer in the resolution.</p>;
  if (a.action === 'STRIKE') {
    return (
      <div className={`border-l-[3px] border-[var(--diff-strike-ink)] bg-[var(--diff-strike-bg)] px-4 py-3 text-[var(--diff-strike-ink)] ${size}`}>
        <p className="meta mb-1 no-underline">− Strike clause</p>
        <span className="line-through decoration-2"><span className="font-semibold">{cur.verb}</span> {cur.text}</span>
      </div>
    );
  }
  const pieces = diffWords(`${cur.verb} ${cur.text}`, `${a.verb ?? cur.verb} ${a.text ?? cur.text}`);
  return (
    <div className={`border-l-[3px] border-accent bg-surface px-4 py-3 ${size}`}>
      <p className="meta mb-1 text-ink-2">Before → after</p>
      {pieces.map((p, i) =>
        p.t === 'same' ? <span key={i}>{p.w}</span>
        : p.t === 'del' ? <del key={i} className="bg-[var(--diff-strike-bg)] text-[var(--diff-strike-ink)] decoration-2">{p.w}</del>
        : <ins key={i} className="bg-[var(--diff-add-bg)] text-[var(--diff-add-ink)] no-underline">{p.w}</ins>)}
    </div>
  );
}

export function AmendmentCard({ a, r, actions, children }: { a: Amendment; r?: Resolution; actions?: ReactNode; children?: ReactNode }) {
  return (
    <m.div layout transition={{ duration: 0.3, ease: EASE }} className={`border bg-surface-elevated p-4 sm:p-5 ${a.status === 'On the Floor' ? 'border-accent shadow-[0_0_0_1px_var(--accent-brand)]' : 'border-hairline'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-medium">{a.code}</span>
        <Tag strong>{a.action}</Tag>
        <Tag>{a.classification}</Tag>
        <span className="ml-auto"><Pill s={a.status} /></span>
      </div>
      <p className="meta mt-3 text-ink-2">{r?.code} · {target(r, a)}</p>
      <p className="mt-1 text-sm"><span className="font-semibold">{a.submitter}</span><span className="text-ink-2"> · {when(a.at)}</span></p>
      <div className="mt-3"><Redline a={a} r={r} /></div>
      {a.note && <p className="mt-3 border-l-2 border-[#9a6700] pl-3 text-sm text-ink-2"><span className="meta text-[#9a6700]">Chair note</span> {a.note}</p>}
      {children}
      {actions && <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-4">{actions}</div>}
    </m.div>
  );
}

export function HistoryDrawer({ r, onClose }: { r: Resolution; onClose: () => void }) {
  return (
    <Drawer title={`Revision history · ${r.code}`} onClose={onClose}>
      <p className="meta text-ink-2">Current version v1.{r.version}</p>
      {r.history.length === 0 ? <p className="mt-6 text-ink-2">No amendments have been merged into this resolution yet.</p> : (
        <ol className="mt-4 border-t border-hairline">
          {r.history.map((h, i) => (
            <li key={i} className="border-b border-hairline py-4">
              <p className="font-mono text-sm text-accent">{h.from} → {h.to}</p>
              <p className="mt-1">{h.note}</p>
              <p className="meta mt-1 text-ink-2">{when(h.at)}</p>
            </li>
          ))}
        </ol>
      )}
    </Drawer>
  );
}

/** Speaker / caucus timer readout. Reads the shared timer so the projector shows the same clock. */
export function useTimeLeft(t?: { endsAt: number | null; left: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!t?.endsAt) return;
    const tick = () => setNow(Date.now());
    tick(); // catch up at once, not after the first interval
    const id = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick); // a phone that slept shows the true time the moment it wakes
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [t?.endsAt]);
  if (!t) return null;
  return t.endsAt ? Math.max(0, t.endsAt - now) : t.left;
}
export const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export const STATE_INFO: Record<string, string> = {
  'In Session': 'Formal debate. The Chair recognises speakers from the list.',
  'Moderated Caucus': 'Short, timed speeches on a narrow topic. 90 seconds per speaker.',
  'Unmoderated Caucus': 'Delegates move freely to lobby and draft. A 10 minute clock is running.',
  'Voting Procedure': 'Doors are closed. Only voting is in order. The clock keeps running.',
};

/** What the floor is doing right now, with the live clock. Shown to delegates and mirrored from the Chair's controls. */
export function FloorStrip({ committee }: { committee: string }) {
  const st = useStore();
  const s = st.sessions[committee] ?? 'In Session';
  const t = st.timers[committee];
  const left = useTimeLeft(t);
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 border border-hairline bg-surface-elevated px-4 py-3">
      <span className="font-mono">{committee}</span>
      <Pill s={s} />
      <span className="min-w-0 flex-1 basis-48 text-sm text-ink-2">{STATE_INFO[s]}</span>
      {t && <span className="font-mono text-2xl tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>{mmss(left ?? 0)}</span>}
    </div>
  );
}
