import { useRef, type PointerEvent, type ReactNode } from 'react';
import { Magnetic } from './Magnetic';
import { m } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { conference, isPlaceholder } from '../data/conference';
import { EASE, Logo } from './ui';

// A real link when a URL is configured, plain text while it is still a placeholder.
function Link({ url, className, children }: { url: string | null; className?: string; children: ReactNode }) {
  return url
    ? <a href={url} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <span className={className}>{children}</span>;
}

const WORD = 'BURAWI LIMITED';

export function StudioCredit() {
  const s = conference.studioCredit;
  const live = !isPlaceholder(s.url);
  const letters = useRef<(HTMLSpanElement | null)[]>([]);
  const raf = useRef(0);
  // Letters lean toward the cursor, strongest directly underneath it (mouse only).
  const move = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { clientX: px, clientY: py } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => letters.current.forEach((el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
      const k = Math.max(0, 1 - d / 260);
      el.style.transform = `translateY(${-22 * k}px) scale(${1 + 0.12 * k})`;
    }));
  };
  const reset = () => letters.current.forEach((el) => el && (el.style.transform = ''));
  return (
    <section aria-label="Website credit" data-surface="inverse" onPointerMove={move} onPointerLeave={reset}
      className="relative overflow-hidden border-t border-hairline bg-surface">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(60% 120% at 50% 120%, rgba(18,96,183,0.25), transparent 70%)' }} />
      <div className="relative mx-auto max-w-[1440px] px-5 py-20 text-center sm:px-8 sm:py-28 lg:px-12">
        <m.p className="meta text-ink-2" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          {s.label}
        </m.p>
        <Link url={live ? s.url : null} className="mt-6 inline-block">
          <span className="sr-only">{WORD}</span>
          <m.span aria-hidden className="flex flex-wrap justify-center gap-x-[0.28em] font-sans text-[clamp(2.4rem,9vw,8.5rem)] font-extrabold leading-none tracking-[-0.04em] text-ink"
            initial="hide" whileInView="show" viewport={{ once: true, amount: 0.4 }}>
            {WORD.split(' ').map((word, w) => (
              <span key={word} className="flex whitespace-nowrap">
                {[...word].map((ch, j) => {
                  const i = w * 7 + j; // 'BURAWI ' is 7 characters, so indices stay unique and in reading order
                  return (
                    <span key={j} className="overflow-hidden pb-[0.08em]">
                      <m.span className="inline-block" variants={{ hide: { y: '110%' }, show: { y: 0 } }} transition={{ duration: 0.9, ease: EASE, delay: i * 0.045 }}>
                        <span ref={(el) => (letters.current[i] = el)} className={`inline-block transition-transform duration-300 ease-brand ${w ? 'text-accent' : ''}`}>{ch}</span>
                      </m.span>
                    </span>
                  );
                })}
              </span>
            ))}
          </m.span>
        </Link>
        <p className="mx-auto mt-8 max-w-lg text-[17px] text-ink-2">
          This website was designed and engineered by BURAWI LIMITED. Planning a conference, a launch or a brand? We build sites people remember.
        </p>
        <div className="mt-8 flex justify-center">
          <Magnetic><Link url={live ? s.url : null} className="inline-flex items-center gap-2 bg-cta px-7 py-4 text-sm font-semibold text-cta-ink">Start a project with BURAWI <ArrowUpRight size={16} aria-hidden /></Link></Magnetic>
        </div>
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
          <p className="meta text-ink-2">Contact</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link url={igLive ? footer.instagram.url : null} className="link-draw inline-flex items-center gap-1">
                Instagram {footer.instagram.handle} <ArrowUpRight size={14} aria-hidden />
              </Link>
            </li>
            <li>
              <span className="select-all">{footer.email}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
          <p className="meta text-ink-2">© 2026 NORTHMUN · All Rights Reserved</p>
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
