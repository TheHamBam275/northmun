import { Maximize, X } from 'lucide-react';
import { useStore } from '../services/portalStore';
import { Logo } from '../components/ui';
import { VoteBoard } from './Vote';
import { Flag } from './Floor';
import { mpInfo } from '../data/mps';
import { Pill, Redline, ResolutionViewer, committeeOf, mmss, useTimeLeft } from './kit';

/** Lecture-hall view: high contrast, large type, the resolution and the amendment being debated side by side. */
export function Projector({ committee, back }: { committee: string; back: string }) {
  const st = useStore();
  const c = committeeOf(committee);
  const timer = st.timers[committee];
  const left = useTimeLeft(timer);
  const rs = st.resolutions.filter((r) => r.committee === committee && r.approved);
  const r = rs.find((x) => x.status === 'On the Floor') ?? [...rs].sort((a, b) => b.at - a.at)[0];
  const floor = st.amendments.find((a) => a.committee === committee && a.status === 'On the Floor');
  const fr = floor && st.resolutions.find((x) => x.id === floor.resolutionId);
  const queue = st.speakers[committee] ?? [];
  const speaker = queue[0];
  const side = !floor && queue.length > 0;
  const full = () => { document.documentElement.requestFullscreen?.().catch(() => { /* refused in this frame */ }); };

  if (!c) return <div data-surface="inverse" className="grid min-h-screen place-items-center bg-surface text-ink">Unknown committee. <a href={back} className="underline">Go back</a></div>;

  return (
    <div data-surface="inverse" className="min-h-screen bg-surface text-ink">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline bg-surface px-4 py-3 sm:gap-x-6 sm:px-6 sm:py-4 lg:px-10">
        <Logo variant="white" width={44} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-2xl">{c.code}</p>
          <p className="truncate text-ink-2">{c.title}</p>
        </div>
        <Pill s={st.sessions[committee] ?? 'In Session'} />
        {speaker && <p className="text-lg"><span className="meta mr-2 text-ink-2">Speaking</span>{speaker} <Flag name={speaker} className="ml-2 align-[-2px]" /></p>}
        {timer && (
          <p className={`font-mono text-3xl tabular-nums sm:text-5xl ${left === 0 ? 'text-[var(--diff-strike-ink)]' : ''}`} style={{ fontVariantNumeric: 'tabular-nums' }}>{mmss(left ?? 0)}</p>
        )}
        <div className="flex gap-1">
          <button onClick={full} aria-label="Full screen" className="grid h-11 w-11 place-items-center border border-hairline hover:border-ink"><Maximize size={18} /></button>
          <a href={back} aria-label="Exit projector mode" className="grid h-11 w-11 place-items-center border border-hairline hover:border-ink"><X size={18} /></a>
        </div>
      </header>
      {timer && (
        <div className="h-1 bg-[var(--border-hairline)]"><div className="h-1 origin-left bg-accent transition-transform duration-300" style={{ transform: `scaleX(${(left ?? 0) / timer.duration})` }} /></div>
      )}
      {st.ballots?.[committee] && <div className="p-3 sm:p-6 lg:px-10"><VoteBoard committee={committee} big /></div>}
      <main className={`grid gap-6 p-3 sm:gap-8 sm:p-6 lg:p-10 ${floor || side ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]' : ''}`}>
        {r ? <ResolutionViewer r={r} big highlight={floor?.clauseId} /> : <p className="py-24 text-center text-3xl text-ink-2">No resolution has been released to the floor yet.</p>}
        {floor && (
          <section aria-label="Amendment on the floor" className="order-first self-start border-2 border-accent bg-surface-elevated p-5 sm:p-8 xl:order-none xl:sticky xl:top-28">
            <p className="meta text-accent">Amendment on the floor</p>
            <p className="mt-3 font-mono text-2xl sm:text-3xl">{floor.code} · {floor.action}</p>
            <p className="mt-2 text-xl text-ink-2">{floor.submitter} · {floor.classification}</p>
            <div className="mt-6"><Redline a={floor} r={fr} big /></div>
          </section>
        )}
        {side && (
          <section aria-label="Speakers' list" className="self-start border border-hairline bg-surface-elevated p-5 sm:p-8 xl:sticky xl:top-28">
            <p className="meta text-ink-2">Speakers' list</p>
            <ol className="mt-4 space-y-2">
              {queue.map((s, i) => (
                <li key={s + i} className={`flex items-center gap-4 px-4 py-3 text-2xl sm:text-3xl ${i === 0 ? 'bg-accent text-white' : ''}`}>
                  <span className="w-8 font-mono text-xl opacity-70">{i + 1}</span>{!mpInfo(s) && <Flag name={s} className="!h-8 !w-11" />}{s}{mpInfo(s) && <Flag name={s} />}
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}
