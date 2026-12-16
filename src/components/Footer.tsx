import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { conference, isPlaceholder } from '../data/conference';
import { Logo } from './ui';

// A real link when a URL is configured, plain text while it is still a placeholder.
function Link({ url, className, children }: { url: string | null; className?: string; children: ReactNode }) {
  return url
    ? <a href={url} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <span className={className}>{children}</span>;
}

export function StudioCredit() {
  const s = conference.studioCredit;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const copy = () => { navigator.clipboard?.writeText(s.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => {}); };
  const live = !isPlaceholder(s.url);
  return (
    <section aria-label="Website credit" data-surface="inverse" className="border-t border-hairline bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <p className="text-sm text-ink-2">
          {s.label} <Link url={live ? s.url : null} className="font-semibold tracking-[0.2em] text-ink">{s.name}</Link>.
          {' '}Get a discount with code <span className="font-mono font-semibold text-accent">{s.code}</span>.
        </p>
        <button type="button" onClick={() => setOpen(true)} className="link-draw inline-flex items-center gap-1 text-sm text-accent">Contact <ArrowUpRight size={14} aria-hidden /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/70 p-5" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={`Contact ${s.name}`} onClick={(e) => e.stopPropagation()} className="w-full max-w-md border border-hairline bg-surface-elevated p-7 text-ink">
            <p className="meta text-accent">Contact</p>
            <h3 className="mt-2 text-3xl">{s.name}</h3>
            <p className="mt-3 text-ink-2">Want a website like this one? Get in touch and mention the code <span className="font-mono font-semibold text-accent">{s.code}</span>.</p>
            <p className="mt-5 break-all font-mono text-sm">{s.email}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`mailto:${s.email}`} className="bg-accent px-5 py-3 text-sm font-semibold text-white">Send an email</a>
              <button type="button" onClick={copy} className="border border-hairline px-5 py-3 text-sm">{copied ? 'Copied' : 'Copy address'}</button>
              <button type="button" onClick={() => setOpen(false)} className="px-3 py-3 text-sm text-ink-2 underline underline-offset-4">Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function Footer() {
  const { footer, studioCredit: s } = conference;
  const igLive = !isPlaceholder(footer.instagram.url);
  const studioLive = !isPlaceholder(s.url);
  return (
    <footer data-surface="inverse" className="border-t border-hairline bg-surface">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 lg:px-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-4">
            <Logo variant="white" width={72} />
            <div>
              <p className="font-serif text-3xl tracking-display">NORTHMUN I</p>
              <p className="meta text-ink-2">Northumbria Model United Nations</p>
            </div>
          </div>
          <p className="mt-6 max-w-sm text-sm text-ink-2">{footer.attribution}</p>
          <a href={footer.society.url} target="_blank" rel="noopener noreferrer" className="link-draw meta mt-3 inline-block text-accent">{footer.society.handle}</a>
        </div>
        <nav aria-label="Footer" className="md:col-span-3 md:col-start-7">
          <p className="meta text-ink-2">Explore</p>
          <ul className="mt-4 grid grid-cols-2 gap-y-2 md:grid-cols-1">
            {conference.nav.map((l) => (
              <li key={l.href}><a href={l.href} className="link-draw text-sm">{l.label}</a></li>
            ))}
            <li><a href="#apply" className="link-draw text-sm">Applications</a></li>
            <li><a href="#portal" className="link-draw text-sm">Conference Portals</a></li>
          </ul>
        </nav>
        <div className="md:col-span-3">
          <p className="meta text-ink-2">Contact email</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link url={igLive ? footer.instagram.url : null} className="link-draw inline-flex items-center gap-1">
                Instagram {footer.instagram.handle} <ArrowUpRight size={14} aria-hidden />
              </Link>
            </li>
            <li>
              <a href={`mailto:${footer.email}`} className="link-draw select-all">{footer.email}</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
          <p className="meta text-ink-2">© 2026 NORTHMUN · All Rights Reserved · Contact email: <a href={`mailto:${footer.email}`} className="text-ink">{footer.email}</a></p>
          <p className="meta text-ink-2">
            {s.label}{' '}
            <Link
              url={studioLive ? s.url : null}
className="link-draw font-semibold tracking-[0.2em] text-ink"
            >
              {s.name}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
