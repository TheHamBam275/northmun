import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { rpc } from '../services/cloud';
import { Button, Reveal, SectionHead } from './ui';

// shortcut: placeholder benefits until the Secretariat's sponsorship document arrives; replace this list with its tiers.
const benefits = [
  'Your brand in front of university delegates from across the UK',
  'Logo on the website, programme and conference materials',
  'Speaking or stall opportunities during the conference',
  'Recognition at the Opening and Closing Ceremonies',
];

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
    try { await rpc('submit_form', { p_kind: 'sponsor', p_name: get('name'), p_email: get('email'), p_org: get('org'), p_details: { message: get('message').slice(0, 3000) } }); setState('done'); }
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
          <ul className="mt-10 space-y-4 border-t border-hairline pt-8">
            {benefits.map((b, i) => (
              <Reveal key={b} delay={i * 0.06}><li className="flex gap-3 text-[17px]"><Check size={18} aria-hidden className="mt-1 shrink-0 text-accent" />{b}</li></Reveal>
            ))}
          </ul>
        </div>
        <Reveal delay={0.1} className="border border-hairline bg-surface-elevated p-7 sm:p-9 lg:col-span-5 lg:col-start-8">
          {state === 'done' ? (
            <div role="status"><h3 className="text-3xl">Thank you.</h3><p className="mt-3 text-ink-2">Your interest has been received. The Secretariat will send you the sponsorship pack.</p></div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-5">
              <h3 className="text-3xl">Register interest in sponsoring</h3>
              <div><label htmlFor="sp-org" className="meta text-ink-2">Organisation</label><input id="sp-org" name="org" autoComplete="organization" className={input} /></div>
              <div><label htmlFor="sp-name" className="meta text-ink-2">Your name</label><input id="sp-name" name="name" autoComplete="name" className={input} /></div>
              <div><label htmlFor="sp-email" className="meta text-ink-2">Email</label><input id="sp-email" name="email" type="email" autoComplete="email" className={input} /></div>
              <div><label htmlFor="sp-msg" className="meta text-ink-2">Anything we should know (optional)</label><textarea id="sp-msg" name="message" rows={4} maxLength={3000} className={input} /></div>
              {err && <p role="alert" className="text-sm text-[#b42318]">{err}</p>}
              <Button type="submit" className="w-full">{state === 'busy' ? 'Sending…' : 'Register interest'}</Button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
