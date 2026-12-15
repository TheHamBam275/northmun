import { useEffect, useState } from 'react';
import { AnimatePresence, m, useScroll, useSpring } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { conference } from '../data/conference';
import { EASE, Logo } from './ui';

export function Nav({ onApply }: { onApply: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });

  // Highlight the nav link for the section crossing the middle of the screen.
  useEffect(() => {
    const els = conference.nav.map((l) => document.getElementById(l.href.slice(1))).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-45% 0px -50% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <header
      data-surface="inverse"
      className={`fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled || open ? 'border-hairline bg-[rgba(10,11,13,0.92)] backdrop-blur-xl' : 'border-transparent bg-transparent'
      }`}
    >
      <nav aria-label="Primary" className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <a href="#top" className="flex items-center gap-3 text-ink" aria-label="NORTHMUN I, home">
          <Logo variant="white" width={44} />
          <span className="font-serif text-2xl tracking-display">NORTHMUN</span>
        </a>

        <ul className="hidden items-center gap-9 md:flex">
          {conference.nav.map((l) => (
            <li key={l.href}>
              <a href={l.href} aria-current={active === l.href.slice(1) ? 'location' : undefined}
                className="link-draw text-sm text-ink-2 transition-colors hover:text-ink focus-visible:text-ink aria-[current]:text-ink">{l.label}</a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <a href="#portal" className="hidden border border-hairline px-4 py-2.5 text-sm text-ink transition-colors hover:border-ink sm:block">Portals</a>
          <button
            onClick={onApply}
            className="hidden bg-cta px-5 py-2.5 text-sm font-semibold text-cta-ink transition duration-300 ease-brand hover:-translate-y-0.5 sm:block"
          >
            Apply Now
          </button>
          <button
            className="grid h-11 w-11 place-items-center text-ink md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>
      <m.div aria-hidden className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-accent" style={{ scaleX: progress }} />

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-nav"
            className="overflow-hidden border-t border-hairline bg-surface md:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)', opacity: 0 }}
            animate={{ clipPath: 'inset(0 0 0% 0)', opacity: 1 }}
            exit={{ clipPath: 'inset(0 0 100% 0)', opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <ul className="px-5 py-4">
              {conference.nav.map((l) => (
                <li key={l.href} className="border-b border-hairline">
                  <a href={l.href} onClick={() => setOpen(false)} className="block py-4 font-serif text-3xl tracking-display">{l.label}</a>
                </li>
              ))}
              <li className="border-b border-hairline">
                <a href="#portal" onClick={() => setOpen(false)} className="block py-4 font-serif text-3xl tracking-display">Conference Portals</a>
              </li>
              <li className="pt-5 pb-3">
                <button
                  onClick={() => { setOpen(false); onApply(); }}
                  className="w-full bg-cta px-5 py-4 text-sm font-semibold text-cta-ink"
                >
                  Apply Now
                </button>
              </li>
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
