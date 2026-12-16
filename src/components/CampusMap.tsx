import { useEffect, useRef } from 'react';

const CENTRE: [number, number] = [54.9776, -1.6068];
// shortcut: hand-drawn outline of City Campus, close but not surveyed; swap in exact coordinates if the Secretariat wants them.
const CAMPUS: [number, number][] = [[54.9794, -1.6098], [54.9796, -1.604], [54.9775, -1.6028], [54.9758, -1.6042], [54.9757, -1.6085], [54.9772, -1.6101]];

/** Grey city map with Northumbria's City Campus lit in the brand blue. Loads only when scrolled near, and never traps the page scroll. */
export function CampusMap() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let map: import('leaflet').Map | undefined;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const L = (await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');
      map = L.map(el, { center: CENTRE, zoom: 15, minZoom: 13, maxZoom: 18, scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomControl: true, attributionControl: true });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', attribution: '&copy; OpenStreetMap contributors &copy; CARTO' }).addTo(map);
      // Grey wash over everything except the campus, so only the campus keeps its colour.
      L.polygon([[[90, -180], [90, 180], [-90, 180], [-90, -180]], CAMPUS], { stroke: false, fillColor: '#8a8f98', fillOpacity: 0.55, interactive: false }).addTo(map);
      L.polygon(CAMPUS, { color: '#5B9BEA', weight: 2, fillColor: '#1260B7', fillOpacity: 0.55, className: 'campus-glow' }).addTo(map);
      L.marker(CENTRE, { keyboard: false, icon: L.divIcon({ className: 'campus-pin', html: '<span class="campus-pin-label">Northumbria University<br>City Campus</span>', iconSize: [0, 0] }) }).addTo(map);
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => { io.disconnect(); map?.remove(); };
  }, []);
  return <div ref={box} role="img" aria-label="Map of central Newcastle upon Tyne with Northumbria University City Campus highlighted" className="campus-map absolute inset-0 bg-[#16181c]" />;
}
