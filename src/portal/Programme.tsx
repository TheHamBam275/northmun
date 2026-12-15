import { useMemo, useState } from 'react';
import { m } from 'framer-motion';
import { CalendarClock, Pencil } from 'lucide-react';
import { committees, schedule, isPlaceholder } from '../data/conference';
import { dayDate, plan } from '../data/programme';
import { setPlanEntry, useStore } from '../services/portalStore';
import { EASE } from '../components/ui';
import { Tag, btnLine, btnSolid } from './kit';

const start = (day: string, time: string) => Date.parse(`${dayDate[day]}T${time}:00+01:00`);
const place = (p?: string) => (p && !isPlaceholder(p) ? p : undefined);

/** One conference-wide timeline that every portal shows. `focus` highlights the viewer's own committee. */
export function Programme({ focus, editable, who }: { focus?: string; editable?: string; who?: string }) {
  const st = useStore();
  const now = Date.now();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState<string>('All');
  const first = start('d1', '11:00');
  const lastDay = schedule[schedule.length - 1];
  const end = start(lastDay.id, '16:30');
  const live = now >= first && now <= end;
  const todayIdx = Math.max(0, schedule.findIndex((d) => now < Date.parse(`${dayDate[d.id]}T23:59:00+01:00`)));
  const [dayId, setDayId] = useState(live ? schedule[todayIdx].id : schedule[0].id);
  const day = schedule.find((d) => d.id === dayId)!;
  const shown = filter === 'All' ? committees : committees.filter((c) => c.code === filter);

  // A row is "now" until the next row starts.
  const rows = useMemo(() => day.rows.map((r, i) => {
    const s = start(day.id, r.time);
    const e = day.rows[i + 1] ? start(day.id, day.rows[i + 1].time) : s + 90 * 60000;
    return { ...r, s, e, committeeRow: committees.some((c) => plan[c.code]?.[`${day.id}:${r.title}`]) };
  }), [day]);

  const days = Math.ceil((first - now) / 86400000);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="meta flex items-center gap-2 text-ink-2"><CalendarClock size={14} aria-hidden /> Conference programme</p>
          <h2 className="mt-1 text-3xl sm:text-4xl">Everything, everywhere, in order</h2>
          <p className="mt-1 text-ink-2">{live ? 'The conference is under way.' : now < first ? `NORTHMUN I opens in ${days} ${days === 1 ? 'day' : 'days'}.` : 'The conference has finished.'} Times are UK time (BST).</p>
        </div>
      </div>

      <div role="tablist" aria-label="Day" className="mt-6 grid grid-cols-3 gap-2">
        {schedule.map((d) => (
          <button key={d.id} role="tab" aria-selected={dayId === d.id} onClick={() => setDayId(d.id)} className={`${dayId === d.id ? btnSolid : btnLine} flex-col !items-start py-3 text-left`}>
            <span>{d.day}</span><span className="text-[11px] normal-case opacity-70">{d.weekday} {d.date}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-ink-2">{day.summary} Dress: {day.dress}.</p>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Show committee">
        {['All', ...committees.map((c) => c.code)].map((c) => (
          <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c} className={`${filter === c ? btnSolid : btnLine} !px-3 !py-1.5`}>
            {c}{c === focus && <span className="ml-1 opacity-70">· yours</span>}
          </button>
        ))}
      </div>

      <m.ol key={dayId + filter} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="relative mt-8">
        <m.span aria-hidden className="absolute bottom-0 left-0 top-0 w-px origin-top bg-[var(--border-hairline)]" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: EASE }} />
        {rows.map((r, i) => {
          const isNow = now >= r.s && now < r.e;
          const past = now >= r.e;
          return (
            <li key={r.time + r.title} className={`relative pb-8 pl-6 sm:pl-8 ${past ? 'opacity-60' : ''}`}>
              <m.span aria-hidden initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.4, ease: EASE, delay: 0.15 + i * 0.09 }} className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ${isNow ? 'bg-accent ring-4 ring-[color-mix(in_srgb,var(--accent-brand)_25%,transparent)]' : 'border border-ink bg-surface'}`} />
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-sm text-accent">{r.time}</span>
                <h3 className="font-serif text-2xl">{r.title}</h3>
                {isNow && <Tag strong>Happening now</Tag>}
                {r.dress && <Tag>{r.dress}</Tag>}
              </div>
              <p className="mt-1 text-ink-2">{r.detail}{place(r.place) ? ` · ${place(r.place)}` : ''}</p>
              {r.committeeRow && (
                <ul className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                  {shown.map((c) => {
                    const mine = c.code === focus;
                    const state = isNow ? st.sessions[c.code] : undefined;
                    return (
                      <li key={c.code} className={`border bg-surface-elevated p-3.5 ${mine ? 'border-accent' : 'border-hairline'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm">{c.code}{mine && <span className="ml-2 text-accent">yours</span>}</span>
                          {state && <Tag>{state}</Tag>}
                        </div>
                        {(() => {
                          const k = `${day.id}:${r.title}`, key = `${c.code}|${k}`, base = plan[c.code]?.[k] ?? '';
                          const text = st.plan[key] ?? base;
                          if (editing === key) return (
                            <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); setPlanEntry(key, draft === base ? '' : draft, who ?? c.code); setEditing(null); }}>
                              <textarea aria-label={`What ${c.code} is doing: ${r.title}`} rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full border border-hairline bg-surface px-2.5 py-2 text-[16px]" />
                              <div className="flex gap-2"><button className={btnSolid}>Save</button><button type="button" onClick={() => setEditing(null)} className={btnLine}>Cancel</button></div>
                            </form>
                          );
                          return (
                            <>
                              <p className="mt-1.5 text-sm">{text}{st.plan[key] && <span className="meta ml-2 text-accent">updated by chair</span>}</p>
                              {editable === c.code && <button onClick={() => { setEditing(key); setDraft(text); }} className="meta mt-2 inline-flex items-center gap-1 text-accent hover:underline"><Pencil size={12} aria-hidden /> Change</button>}
                            </>
                          );
                        })()}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </m.ol>
    </div>
  );
}
