import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { rpc } from '../services/cloud';
import { DRAFT_NOTE, saveDraft } from '../services/drafts';
import { Button, Reveal, SectionHead } from './ui';
import { benefitRows, budgetSplit, packages, sponsorDates, sponsorWhy } from '../data/sponsors';

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Sponsors() {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state !== 'idle') return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? '').trim();
    if (get('org').length < 2 || get('name').length < 2 || !emailRe.test(get('email'))) { setErr('Enter your organisation, your name and a valid email.'); return; }
    setState('busy'); setErr('');
    try { await rpc('submit_form', { p_kind: 'sponsor', p_name: get('name'), p_email: get('email'), p_org: get('org'), p_details: { package: get('package'), message: get('message').slice(0, 3000) } }); setState('done'); }
    catch { setState('idle'); setErr('Could not send. Check your connection and try again.'); }
  };
  const input = 'mt-2 w-full border border-hairline bg-surface px-4 py-3 text-ink';
  return (
    <section id="sponsors" aria-labelledby="sponsors-title" className="bg-surface py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="lg:col-span-6">
          <SectionHead id="sponsors-title" eyebrow="Sponsorship" title="Partner with NORTHMUN I.">
            Support the North East's first university Model UN conference and meet the students who will lead what comes next.
          </SectionHead>
          <ul className="mt-10 space-y-6 border-t border-hairline pt-8">
            {sponsorWhy.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06}><li className="flex gap-3"><Check size={18} aria-hidden className="mt-1.5 shrink-0 text-accent" /><span><span className="block font-serif text-2xl leading-tight">{t}</span><span className="mt-1 block text-[15px] text-ink-2">{d}</span></span></li></Reveal>
            ))}
          </ul>
        </div>
        <Reveal delay={0.1} className="border border-hairline bg-surface-elevated p-7 sm:p-9 lg:col-span-5 lg:col-start-8">
          {state === 'done' ? (
            <div role="status"><h3 className="text-3xl">Thank you.</h3><p className="mt-3 text-ink-2">Your interest has been received. The Secretariat will send you the sponsorship pack.</p></div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-5" onBlurCapture={(e) => { const n = (e.target as HTMLElement).getAttribute('name'); if (n === 'email' || n === 'org') saveDraft(e.currentTarget, 'sponsor', 'org'); }}>
              <h3 className="text-3xl">Register interest in sponsoring</h3>
              <div><label htmlFor="sp-org" className="meta text-ink-2">Organisation</label><input id="sp-org" name="org" autoComplete="organization" className={input} /></div>
              <div><label htmlFor="sp-name" className="meta text-ink-2">Your name</label><input id="sp-name" name="name" autoComplete="name" className={input} /></div>
              <div><label htmlFor="sp-email" className="meta text-ink-2">Email</label><input id="sp-email" name="email" type="email" autoComplete="email" className={input} /></div>
              <div><label htmlFor="sp-pkg" className="meta text-ink-2">Package you are considering</label>
                <select id="sp-pkg" name="package" className={input} defaultValue="Not sure yet">{[...packages.map((p) => `${p.name} (${p.from}+)`), 'Something bespoke', 'Not sure yet'].map((o) => <option key={o}>{o}</option>)}</select></div>
              <div><label htmlFor="sp-msg" className="meta text-ink-2">Anything we should know (optional)</label><textarea id="sp-msg" name="message" rows={4} maxLength={3000} className={input} /></div>
              <p className="text-xs text-ink-2">{DRAFT_NOTE}</p>
              {err && <p role="alert" className="text-sm text-[#b42318]">{err}</p>}
              <Button type="submit" className="w-full">{state === 'busy' ? 'Sending…' : 'Register interest'}</Button>
            </form>
          )}
        </Reveal>
      </div>
      <div className="mx-auto mt-20 max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <p className="meta text-accent">Packages</p>
        <h3 className="mt-3 text-4xl leading-tight sm:text-5xl">Choose how you appear.</h3>
        <div className="mt-8 overflow-x-auto border border-hairline" data-lenis-prevent>
          <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="bg-surface-elevated">
                <th scope="col" className="p-4 font-normal text-ink-2">Benefit</th>
                {packages.map((p) => <th key={p.name} scope="col" className="p-4"><span className="block font-serif text-2xl">{p.name}</span><span className="meta text-accent">{p.from}+</span></th>)}
              </tr>
            </thead>
            <tbody>
              {benefitRows.map(([b, v]) => (
                <tr key={b} className="border-t border-hairline">
                  <th scope="row" className="p-4 font-normal">{b}</th>
                  {v.map((on, i) => <td key={i} className="p-4">{on ? <Check size={18} aria-label="Included" className="text-accent" /> : <span aria-label="Not included" className="text-ink-2">–</span>}</td>)}
                </tr>
              ))}
              <tr className="border-t border-hairline">
                <th scope="row" className="p-4 font-normal">Social media features</th>
                {packages.map((p) => <td key={p.name} className="p-4 font-mono">{p.social}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-14 grid gap-12 lg:grid-cols-2">
          <div>
            <p className="meta text-accent">Where your money goes</p>
            <p className="mt-3 max-w-xl text-ink-2">Every pound goes directly into delivering the conference. We will share the full budget with any prospective sponsor on request.</p>
            <ul className="mt-6 border-t border-hairline">
              {budgetSplit.map(([a, b]) => <li key={a} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-hairline py-4"><span className="font-serif text-xl">{a}</span><span className="text-ink-2">{b}</span></li>)}
            </ul>
          </div>
          <div>
            <p className="meta text-accent">Key dates</p>
            <ul className="mt-6 border-t border-hairline">
              {sponsorDates.map(([a, b]) => <li key={a} className="grid gap-1 border-b border-hairline py-4 sm:grid-cols-[1fr_auto] sm:gap-6"><span>{a}</span><span className="font-mono text-sm text-accent">{b}</span></li>)}
            </ul>
            <p className="mt-4 text-sm text-ink-2">Committing early gives your brand more time to be seen.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
