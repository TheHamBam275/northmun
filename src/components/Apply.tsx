import { DRAFT_NOTE, saveDraft } from '../services/drafts';
import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { secretariatRoles, tiers } from '../data/conference';
import { rpc } from '../services/cloud';
import { Button, Logo, Reveal, SectionHead, useDialog } from './ui';

export function Applications({ onApply }: { onApply: (tierId: string) => void }) {
  return (
    <section id="apply" aria-labelledby="apply-title" className="bg-surface py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <SectionHead id="apply-title" eyebrow="Applications" title="Take your seat.">
          Secretariat applications are open now. Delegate and chair applications open soon: register your interest and we will contact you first.
        </SectionHead>
        <div className="mt-14 grid gap-px border border-hairline bg-[var(--border-hairline)] md:grid-cols-2 xl:grid-cols-4">
          {tiers.map((t, i) => (
            <Reveal key={t.id} delay={i * 0.08} className="flex flex-col bg-surface p-7 sm:p-9">
              <p className="meta text-accent">0{i + 1}</p>
              <h3 className="mt-4 text-3xl leading-tight">{t.name}</h3>
              <p className="mt-2 text-ink-2">{t.audience}</p>
              <ul className="mt-6 flex-1 space-y-3 border-t border-hairline pt-6 text-[15px]">
                {t.points.map((p) => (
                  <li key={p} className="flex gap-3"><Check size={16} aria-hidden className="mt-1 shrink-0 text-accent" />{p}</li>
                ))}
              </ul>
              <p className={`meta mt-8 ${t.open ? 'text-accent' : 'text-ink-2'}`}>{t.open ? 'Applications open' : 'Applications Opening Soon · [Delegate Fee TBA]'}</p>
              <Button className="mt-4" onClick={() => onApply(t.id)}>{t.cta}</Button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Errors = Partial<Record<'name' | 'email' | 'university', string>>;

function Dialog({ tierId, onClose }: { tierId: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(onClose, ref);
  const [role, setRole] = useState(tierId);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');
  const sec = role === 'secretariat';

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') ?? '').trim();
    const email = String(f.get('email') ?? '').trim();
    const university = String(f.get('university') ?? '').trim();
    const next: Errors = {};
    if (name.length < 2) next.name = 'Enter your full name.';
    if (!emailRe.test(email)) next.email = 'Enter a valid email address.';
    if (university.length < 2) next.university = 'Enter your university or organisation.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true); setFail('');
    const details = sec ? { position: String(f.get('position') ?? ''), reason: String(f.get('reason') ?? '').slice(0, 2000), experience: String(f.get('experience') ?? '').slice(0, 2000) } : {};
    try { await rpc('submit_form', { p_kind: role, p_name: name, p_email: email, p_org: university, p_details: details }); setDone(name.split(' ')[0]); }
    catch (err) { setFail((err as Error).message.includes('too many') ? 'Too many submissions from this connection. Try again in an hour.' : 'Could not send. Check your connection and try again.'); }
    finally { setBusy(false); }
  };

  const field = (id: keyof Errors, label: string, type = 'text', auto?: string) => (
    <div>
      <label htmlFor={id} className="meta text-ink-2">{label}</label>
      <input
        id={id} name={id} type={type} autoComplete={auto}
        aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-err` : undefined}
        className="mt-2 w-full border border-hairline bg-surface px-4 py-3 text-ink aria-[invalid=true]:border-[#b42318]"
      />
      {errors[id] && <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm text-[#b42318]">{errors[id]}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <m.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <m.div
        ref={ref} role="dialog" aria-modal="true" aria-labelledby="interest-title"
        data-lenis-prevent className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain bg-surface-elevated p-7 text-ink shadow-2xl sm:p-9"
        initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}
        transition={{ type: 'spring', damping: 30, stiffness: 340 }}
      >
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-10 w-10 place-items-center text-ink-2 hover:text-ink"><X size={20} /></button>
        <Logo variant="blue" width={48} />
        {done ? (
          <div role="status" className="mt-6">
            <h2 id="interest-title" className="text-4xl leading-tight">Thank you, {done}.</h2>
            <p className="mt-4 text-ink-2">{sec ? 'Your Secretariat application has been received. The Secretary-General will be in touch.' : 'Your interest in NORTHMUN I has been noted. The Secretariat will be in touch when applications open.'}</p>
            <Button className="mt-8" onClick={onClose}>Close</Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-5" onBlurCapture={(e) => { const t = e.target as HTMLElement; if (t.getAttribute('name') === 'email' || t.getAttribute('name') === 'university') saveDraft(e.currentTarget, role, 'university'); }}>
            <div>
              <h2 id="interest-title" className="text-4xl leading-tight">{sec ? 'Apply to the Secretariat' : 'Register your interest'}</h2>
              <p className="mt-2 text-ink-2">{sec ? 'Tell us which role you want and what you would bring.' : 'No payment and no commitment. We will tell you first when applications open.'}</p>
            </div>
            {field('name', 'Full name', 'text', 'name')}
            {field('email', 'Email', 'email', 'email')}
            {field('university', 'University / organisation', 'text', 'organization')}
            <div>
              <label htmlFor="role" className="meta text-ink-2">I am interested as</label>
              <select id="role" value={role} onChange={(e) => setRole(e.target.value)} className="mt-2 w-full border border-hairline bg-surface px-4 py-3">
                {tiers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            {sec && (
              <>
                <div>
                  <label htmlFor="position" className="meta text-ink-2">Role</label>
                  <select id="position" name="position" className="mt-2 w-full border border-hairline bg-surface px-4 py-3">
                    {secretariatRoles.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="reason" className="meta text-ink-2">Why you want the role</label>
                  <textarea id="reason" name="reason" rows={4} maxLength={2000} className="mt-2 w-full border border-hairline bg-surface px-4 py-3" />
                </div>
                <div>
                  <label htmlFor="experience" className="meta text-ink-2">Your experience</label>
                  <textarea id="experience" name="experience" rows={4} maxLength={2000} className="mt-2 w-full border border-hairline bg-surface px-4 py-3" />
                </div>
              </>
            )}
            {fail && <p role="alert" className="text-sm text-[#b42318]">{fail}</p>}
            <p className="text-xs text-ink-2">{DRAFT_NOTE}</p>
            <Button type="submit" className="w-full">{busy ? 'Sending…' : sec ? 'Send application' : 'Submit interest'}</Button>
          </form>
        )}
      </m.div>
    </div>
  );
}

export function InterestModal({ tierId, onClose }: { tierId: string | null; onClose: () => void }) {
  return <AnimatePresence>{tierId && <Dialog key="dlg" tierId={tierId} onClose={onClose} />}</AnimatePresence>;
}
