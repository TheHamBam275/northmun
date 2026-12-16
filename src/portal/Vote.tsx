import { AnimatePresence, m } from 'framer-motion';
import { Check, Minus, X } from 'lucide-react';
import { EASE } from '../components/ui';
import { castVote, cancelBallot, closeBallot, tally, useStore, type AccessCode, type State, type Vote } from '../services/portalStore';
import { btnLine, btnSolid, committeeOf, mmss, useTimeLeft } from './kit';

const NEXT: Record<string, Vote | null> = { '': 'for', for: 'against', against: 'abstain', abstain: null };
const META: Record<Vote, { label: string; word: string; box: string; icon: typeof Check; solid: string }> = {
  for: { label: 'In favour', word: 'IN FAVOUR', box: 'bg-[#22a447] text-white', icon: Check, solid: 'bg-[#22a447] text-white' },
  against: { label: 'Against', word: 'AGAINST', box: 'bg-[#e0262d] text-white', icon: Minus, solid: 'bg-[#e0262d] text-white' },
  abstain: { label: 'Abstain', word: 'ABSTENTION', box: 'bg-[#f2c200] text-black', icon: X, solid: 'bg-[#f2c200] text-black' },
};

/** Every delegation that can vote: the committee's countries (weekly) or its delegate codes (conference), plus anyone who has voted. */
export function rosterOf(st: State, committee: string) {
  const base = committeeOf(committee)?.countries ?? st.codes.filter((c) => c.role === 'delegate' && c.committee === committee).map((c) => c.delegation ?? '').filter(Boolean);
  return [...new Set([...base, ...Object.keys(st.ballots?.[committee]?.votes ?? {})])].sort((a, b) => a.localeCompare(b));
}

const d = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
const t12 = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** The roll-call board: one row per country with its vote, and the three running totals underneath. */
export function VoteBoard({ committee, who, big }: { committee: string; who?: string; big?: boolean }) {
  const st = useStore();
  const b = st.ballots?.[committee];
  if (!b) return null;
  const n = tally(b);
  const names = rosterOf(st, committee);
  const click = (c: string) => who && b.open && castVote(committee, c, NEXT[b.votes[c] ?? ''], who);
  return (
    <section aria-label="Roll-call vote" className="overflow-hidden border border-white/30 bg-black font-sans text-white">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-[#d9d9d9] px-3 py-1.5 text-[13px] font-bold text-black sm:text-sm">
        <span>{b.open ? 'Voting Started' : 'Voting Closed'}</span>
        <span>{d.format(b.closedAt ?? b.at)}</span>
        <span className="tabular-nums">{t12.format(b.closedAt ?? b.at)}</span>
      </div>
      <p className="border-b border-white/20 px-3 py-2 text-sm font-extrabold uppercase leading-snug sm:text-base">Item · {b.subject}</p>
      <ul className={`columns-2 gap-x-3 px-2 py-2 sm:columns-3 lg:columns-4 xl:columns-5 ${big ? 'text-sm' : 'text-[11px] sm:text-xs'}`}>
        {names.map((c) => {
          const v = b.votes[c];
          const M = v && META[v];
          return (
            <li key={c} className="break-inside-avoid">
              <button type="button" disabled={!who || !b.open} onClick={() => click(c)} title={who && b.open ? 'Tap to set this vote' : undefined}
                className="flex w-full items-center gap-1.5 py-[2px] text-left font-bold uppercase leading-tight disabled:cursor-default">
                <span className={`grid h-[18px] w-[22px] shrink-0 place-items-center border ${M ? `${M.box} border-transparent` : 'border-white/25'}`}>{M && <M.icon size={13} strokeWidth={4} aria-label={M.label} />}</span>
                <span className="min-w-0 truncate">{c}</span>
              </button>
            </li>
          );
        })}
        {!names.length && <li className="py-6 text-center text-white/60">No delegations on the roll.</li>}
      </ul>
      <div className="grid grid-cols-3 gap-1 border-t border-white/20 bg-[#1a1a1a] p-1 text-[11px] font-extrabold sm:text-base">
        {(['for', 'against', 'abstain'] as const).map((k) => {
          const M = META[k];
          return (
            <div key={k} className={`flex items-center justify-center gap-1.5 border-2 px-1 py-2 sm:gap-2 ${k === 'for' ? 'border-[#22a447]' : k === 'against' ? 'border-[#e0262d]' : 'border-[#f2c200]'}`}>
              <span className={`grid h-5 w-5 place-items-center sm:h-6 sm:w-6 ${M.box}`}><M.icon size={14} strokeWidth={4} aria-hidden /></span>
              <span className="tabular-nums">{M.word}: {n[k]}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** The Chair's voting screen: the board, plus closing the vote (which applies the result) or cancelling it. */
export function ChairVote({ committee, me, flash }: { committee: string; me: AccessCode; flash: (m: string) => void }) {
  const b = useStore().ballots?.[committee];
  if (!b?.open) return null;
  return (
    <div className="space-y-3">
      <VoteBoard committee={committee} who={me.name} big />
      <p className="meta text-ink-2">Delegates are voting on their own screens. Tap a country to set or change its vote yourself.</p>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={async () => flash(await closeBallot(committee, me.name))} className={`${btnSolid} py-3.5`}>Close vote &amp; record result</button>
        <button onClick={() => { cancelBallot(committee, me.name); flash('Vote cancelled. Nothing was recorded.'); }} className={`${btnLine} py-3.5`}>Cancel vote</button>
      </div>
    </div>
  );
}

/** Slides up on a delegate's screen the moment the Chair opens a vote. */
export function VoteSheet({ me }: { me: AccessCode }) {
  const st = useStore();
  const b = st.ballots?.[me.committee ?? ''];
  const country = me.delegation;
  const mine = country ? b?.votes[country] : undefined;
  const t = st.timers[me.committee ?? ''];
  const left = useTimeLeft(t);
  return (
    <AnimatePresence>
      {b?.open && country && (
        <m.div key={b.id} role="dialog" aria-label="Vote now" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.4, ease: EASE }}
          className="fixed inset-x-0 bottom-0 z-[75] border-t-4 border-accent bg-[#0a0b0d] p-4 pb-6 text-white shadow-[0_-12px_40px_rgba(0,0,0,.5)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[440px] sm:border-4 sm:pb-4">
          <div className="flex items-center justify-between"><p className="meta text-[#5B9BEA]">Voting procedure · {country}</p>{t && <span className="font-mono text-xl tabular-nums" aria-label="Time left">{mmss(left ?? 0)}</span>}</div>
          <p className="meta mt-3 text-white/60">You are voting on this {b.kind}</p>
          <p className="mt-1 font-serif text-xl leading-snug">{b.subject}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {(['for', 'against', 'abstain'] as const).map((k) => {
              const M = META[k]; const on = mine === k;
              return (
                <button key={k} onClick={() => castVote(me.committee!, country, k)} aria-pressed={on}
                  className={`flex min-h-[76px] flex-col items-center justify-center gap-1 border-2 px-1 py-3 text-sm font-extrabold uppercase transition-transform active:scale-95 ${on ? `${M.solid} border-white` : 'border-white/30 text-white'}`}>
                  <M.icon size={22} strokeWidth={4} aria-hidden />{M.label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-center text-sm text-white/70">{mine ? `You voted ${META[mine].label.toLowerCase()}. You can change it until the Chair closes the vote.` : 'Choose one. The Chair is waiting on you.'}</p>
        </m.div>
      )}
    </AnimatePresence>
  );
}
