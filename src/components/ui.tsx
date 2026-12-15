import { useEffect, type ReactNode, type RefObject } from 'react';
import type Lenis from 'lenis';
import { m } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export const EASE = [0.22, 1, 0.36, 1] as const;

export function Logo({ variant, width, className = '' }: { variant: 'white' | 'blue'; width: number; className?: string }) {
  // Trimmed assets are 420×343 (white) / 420×342 (blue); aspect reserved via width/height to hold CLS at 0.
  return (
    <img
      src={variant === 'white' ? './logo-white.webp' : './logo-blue.webp'}
      width={width}
      height={Math.round(width * 0.817)}
      alt=""
      decoding="async"
      className={className}
    />
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </m.div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="meta text-accent">{children}</p>;
}

export function SectionHead({ eyebrow, title, id, children }: { eyebrow: string; title: string; id: string; children?: ReactNode }) {
  return (
    <Reveal className="max-w-3xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="mt-4 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
        <span className="sr-only">{title}</span>
        <m.span aria-hidden className="block" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.6 }}>
          {title.split(' ').map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.1em] align-bottom">
              <m.span className="inline-block" variants={{ hide: { y: '110%' }, show: { y: 0 } }} transition={{ duration: 0.8, ease: EASE, delay: i * 0.07 }}>{w}&nbsp;</m.span>
            </span>
          ))}
        </m.span>
      </h2>
      {children && <p className="mt-5 max-w-2xl text-ink-2">{children}</p>}
    </Reveal>
  );
}

interface BtnProps { children: ReactNode; variant?: 'solid' | 'line'; href?: string; onClick?: () => void; type?: 'button' | 'submit'; className?: string }

export function Button({ children, variant = 'solid', href, onClick, type = 'button', className = '' }: BtnProps) {
  const base =
    'group relative inline-flex items-center justify-center gap-2 overflow-hidden px-6 py-3.5 text-sm font-semibold transition duration-300 ease-brand hover:-translate-y-0.5 active:translate-y-0';
  const look =
    variant === 'solid'
      ? 'bg-cta text-cta-ink hover:shadow-[0_10px_30px_-12px_var(--ink-primary)]'
      : 'border border-ink/40 text-ink hover:border-ink';
  const inner = (
    <>
      {variant === 'solid' && <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-[#1260b7]/30 transition-transform duration-700 ease-brand group-hover:translate-x-[400%]" />}
      {children}
      <ArrowRight size={16} aria-hidden className="transition-transform duration-300 ease-brand group-hover:translate-x-1" />
    </>
  );
  const cls = `${base} ${look} ${className}`;
  return href ? (
    <a href={href} className={cls}>{inner}</a>
  ) : (
    <button type={type} onClick={onClick} className={cls}>{inner}</button>
  );
}

/** Focus trap, ESC-to-close, scroll lock and focus restore for modals/drawers. Mount it only while open. */
export function useDialog(onClose: () => void, ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const sel = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
    const el = ref.current;
    el?.querySelector<HTMLElement>(sel)?.focus();
    const body = document.body;
    const prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    const lenis = (window as Window & { __lenis?: Lenis }).__lenis;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab' || !el) return;
      const f = Array.from(el.querySelectorAll<HTMLElement>(sel));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      body.style.overflow = prevOverflow;
      lenis?.start();
      prev?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
