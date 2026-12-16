import { m, useReducedMotion } from 'framer-motion';

/** A ring of light that tears open behind the Portals heading, pulls sparks in, then keeps turning slowly. */
export function PortalRing() {
  const still = useReducedMotion();
  const rings: [number, string, number, number][] = [ // radius, dash, seconds per turn (negative = reverse), width
    [150, '2 10', 40, 2], [128, '90 30 8 30', -26, 3], [106, '4 6', 18, 1.5], [88, '160 60', -12, 4], [70, '1 5', 9, 2],
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-40px] -ml-[200px] h-[400px] w-[400px]">
      <m.div className="absolute inset-0 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(91,155,234,.55) 0%, rgba(18,96,183,.25) 35%, transparent 65%)', filter: 'blur(8px)' }}
        initial={still ? false : { scale: 0, opacity: 0 }} animate={{ scale: [0, 1.25, 1], opacity: [0, 1, 0.7] }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
      <m.svg viewBox="-200 -200 400 400" className="absolute inset-0 h-full w-full" style={{ filter: 'drop-shadow(0 0 6px #5B9BEA)' }}
        initial={still ? false : { scale: 0, rotate: -180, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}>
        {rings.map(([r, dash, s, w], i) => (
          <m.circle key={r} r={r} fill="none" stroke={i % 2 ? '#5B9BEA' : '#1260B7'} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" opacity={0.35 + i * 0.12}
            animate={still ? {} : { rotate: s > 0 ? 360 : -360 }} transition={{ duration: Math.abs(s), repeat: Infinity, ease: 'linear' }} />
        ))}
        {!still && Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <m.circle key={i} r={2} fill="#cfe2ff"
              animate={{ cx: [Math.cos(a) * 190, Math.cos(a + 1.4) * 30], cy: [Math.sin(a) * 190, Math.sin(a + 1.4) * 30], opacity: [0, 1, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: (i % 7) * 0.34, ease: 'easeIn' }} />
          );
        })}
      </m.svg>
    </div>
  );
}
