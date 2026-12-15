import { useRef, type PointerEvent, type ReactNode } from 'react';
import { m, useMotionValue, useSpring } from 'framer-motion';

/** Pulls its child gently toward the cursor (mouse only), springing back on leave. */
export function Magnetic({ children, strength = 0.3 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18, mass: 0.6 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18, mass: 0.6 });
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = ref.current!.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const leave = () => { x.set(0); y.set(0); };
  return (
    <m.div ref={ref} style={{ x, y }} onPointerMove={move} onPointerLeave={leave} className="grid sm:inline-grid">
      {children}
    </m.div>
  );
}
