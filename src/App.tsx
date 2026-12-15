import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// Portals load on demand so the public homepage stays light.
const Portal = lazy(() => import('./portal/Portal'));
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Address, StatGrid } from './components/Overview';
import { Committees } from './components/Committees';
import { Schedule } from './components/Schedule';
import { Applications, InterestModal } from './components/Apply';
import { Faq, Venue } from './components/Venue';
import { Footer, StudioCredit } from './components/Footer';
import { Manifesto } from './components/Manifesto';
import { OutlineBand } from './components/Flourish';
import { Marquee } from './components/Marquee';
import { PortalWarp, ToonWarp, TOON_MS, TOON_SWAP, WARP_MS, WARP_SWAP } from './components/PortalWarp';

const isPortal = (h: string) => h === 'portal' || h === 'weekly' || h.startsWith('weekly-') || h.startsWith('portal-') || h.startsWith('projector-');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
type Win = Window & { __lenis?: Lenis };

export default function App() {
  const [tier, setTier] = useState<string | null>(null);
  const apply = (id = 'individual') => setTier(id);
  const [hash, setHash] = useState(() => location.hash.slice(1));
  const hashRef = useRef(hash);
  const swap = useRef(0), done = useRef(0);
  const [warp, setWarp] = useState(0);
  const toon = useRef(false);
  useEffect(() => {
    // Moving into, out of or around the portals cross-fades the whole page (View Transitions API, where supported).
    const on = () => {
      const next = location.hash.slice(1);
      const prev = hashRef.current;
      hashRef.current = next;
      const kind = (h: string) => (h === 'portal' ? 'start' : h.startsWith('weekly') ? 'weekly' : h.startsWith('projector-') ? 'projector' : h.startsWith('portal-') ? 'conf' : '');
      clearTimeout(swap.current); clearTimeout(done.current);
      if ((isPortal(next) || isPortal(prev)) && kind(next) !== kind(prev) && !calm()) {
        // The portal covers the screen, the page changes underneath it, then it opens.
        toon.current = kind(next) === 'weekly' || kind(prev) === 'weekly'; // Weekly MUN gets the cartoon portal, the conference gets the caution tape
        setWarp((n) => n + 1);
        swap.current = window.setTimeout(() => flushSync(() => setHash(next)), toon.current ? TOON_SWAP : WARP_SWAP);
        done.current = window.setTimeout(() => setWarp(0), (toon.current ? TOON_MS : WARP_MS) + 50);
      } else { setWarp(0); setHash(next); }
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // Replay the intro animations whenever the page is shown again: tab becomes visible, page is restored
  // from the back/forward cache, or the hosting frame goes from hidden (0 width) back to visible.
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    let w = window.innerWidth;
    const again = () => { setReplay((n) => n + 1); window.scrollTo({ top: 0, behavior: 'instant' }); };
    const vis = () => { if (document.visibilityState === 'visible') again(); };
    const show = (e: PageTransitionEvent) => { if (e.persisted) again(); };
    const size = () => { if (w === 0 && window.innerWidth > 0) again(); w = window.innerWidth; };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pageshow', show);
    window.addEventListener('resize', size);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pageshow', show);
      window.removeEventListener('resize', size);
    };
  }, []);
  const inPortal = isPortal(hash);
  // Smooth, weighted scrolling on the public site for mouse and trackpad users only. Touch keeps native
  // momentum, reduced-motion users keep instant scrolling, and the portals stay native for fast reading.
  useEffect(() => {
    if (inPortal || calm() || !matchMedia('(pointer: fine)').matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
    (window as Win).__lenis = lenis;
    return () => { lenis.destroy(); delete (window as Win).__lenis; };
  }, [inPortal]);
  // Section anchors don't exist while the portal is mounted, so scroll once the site renders.
  useEffect(() => {
    if (inPortal) { window.scrollTo(0, 0); return; }
    const el = hash ? document.getElementById(hash) : null;
    if (!el) return;
    const lenis = (window as Win).__lenis;
    if (lenis) lenis.scrollTo(el); else el.scrollIntoView(); // html scroll-padding-top clears the fixed nav
  }, [hash, inPortal]);

  if (inPortal) return <><Suspense fallback={<div className="min-h-screen bg-[#0a0b0d]" />}><Portal route={hash} /></Suspense>{warp > 0 && (toon.current ? <ToonWarp key={warp} /> : <PortalWarp key={warp} />)}</>;
  return (
    <div key={replay}>
      {warp > 0 && (toon.current ? <ToonWarp key={warp} /> : <PortalWarp key={warp} />)}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-white focus:px-4 focus:py-2 focus:text-black">Skip to content</a>
      <Nav onApply={() => apply()} />
      <main id="main">
        <Hero />
        <StatGrid />
        <Manifesto />
        <Address />
        <Marquee />
        <OutlineBand />
        <Committees />
        <Schedule />
        <Applications onApply={apply} />
        <Venue />
        <Faq />
      </main>
      <StudioCredit />
      <Footer />
      <InterestModal tierId={tier} onClose={() => setTier(null)} />
    </div>
  );
}
