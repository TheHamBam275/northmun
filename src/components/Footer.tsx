import type { ReactNode } from 'react';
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
  const live = !isPlaceholder(s.url);
  return (
    <section aria-label="Website credit" data-surface="inverse" className="border-t border-hairline bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <p className="text-sm text-ink-2">
          {s.label} <Link url={live ? s.url : null} className="font-semibold tracking-[0.2em] text-ink">{s.name}</Link>.
          {' '}Get a discount with code <span className="font-mono font-semibold text-accent">{s.code}</span>.
        </p>
        <a href={`mailto:${s.email}`} className="link-draw inline-flex items-center gap-1 text-sm text-accent">{s.email} <ArrowUpRight size={14} aria-hidden /></a>
      </div>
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
