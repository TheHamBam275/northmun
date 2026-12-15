import { useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { BedDouble, MapPin, Plane, Plus, TrainFront } from 'lucide-react';
import { conference, faqs } from '../data/conference';
import { Reveal, SectionHead } from './ui';

const icons = { rail: TrainFront, air: Plane, bed: BedDouble, pin: MapPin };

export function Venue() {
  const v = conference.venue;
  const mapRef = useRef<SVGSVGElement>(null);
  const mapSeen = useInView(mapRef, { once: true, amount: 0.4 });
  return (
    <section id="venue" data-surface="inverse" aria-labelledby="venue-title" className="relative overflow-hidden bg-surface py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="lg:col-span-5">
          <SectionHead id="venue-title" eyebrow="Venue & Newcastle" title={v.heading}>{v.intro}</SectionHead>
          <Reveal delay={0.1} className="mt-10">
            <svg ref={mapRef} aria-hidden viewBox="0 0 400 200" className="hidden w-full max-w-md text-ink sm:block" fill="none" stroke="currentColor" strokeWidth="1">
              {[90, 65, 40, 15].map((r) => <circle key={r} cx="200" cy="100" r={r} opacity={0.25} />)}
              <path d="M0 100h400M200 0v200" opacity={0.25} />
              <circle cx="200" cy="100" r="14" fill="none" stroke="var(--accent-brand)" className={mapSeen ? 'ping' : 'opacity-0'} />
              <circle cx="200" cy="100" r="14" fill="none" stroke="var(--accent-brand)" className={mapSeen ? 'ping' : 'opacity-0'} style={{ animationDelay: '1.2s' }} />
              <circle cx="200" cy="100" r="4" fill="var(--accent-brand)" stroke="none" />
            </svg>
            <p className="meta mt-3 text-accent">{conference.coordinates}</p>
          </Reveal>
        </div>
        <div className="grid gap-px self-start border border-hairline bg-[var(--border-hairline)] sm:grid-cols-2 lg:col-span-7">
          {v.cards.map((c, i) => {
            const Icon = icons[c.icon as keyof typeof icons];
            return (
              <Reveal key={c.title} delay={i * 0.06} className="bg-surface p-7 sm:p-8">
                <Icon size={22} aria-hidden className="text-accent" strokeWidth={1.5} />
                <h3 className="mt-6 text-2xl leading-tight">{c.title}</h3>
                <p className="mt-3 text-[15px] text-ink-2">{c.body}</p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-surface py-24 sm:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="lg:col-span-4">
          <SectionHead id="faq-title" eyebrow="FAQ" title="Questions, answered." />
        </div>
        <div className="border-t border-hairline lg:col-span-7 lg:col-start-6">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="border-b border-hairline">
                <h3>
                  <button
                    id={`faq-b-${i}`} aria-expanded={isOpen} aria-controls={`faq-p-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left font-serif text-2xl tracking-display sm:text-3xl"
                  >
                    {f.q}
                    <Plus size={22} aria-hidden className={`shrink-0 text-accent transition-transform duration-300 ease-brand ${isOpen ? 'rotate-45' : ''}`} />
                  </button>
                </h3>
                {/* grid-rows 0fr→1fr gives a smooth height reveal without measuring in JS */}
                <div
                  id={`faq-p-${i}`} role="region" aria-labelledby={`faq-b-${i}`} aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-brand ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden"><p className="max-w-2xl pb-6 text-ink-2">{f.a}</p></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
