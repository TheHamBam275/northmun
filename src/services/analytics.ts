import { rpc } from './cloud';

/** Counts a page view on the live site only. A random id in this browser tells repeat visitors apart; it holds nothing personal. */
export function trackView(path: string) {
  if (location.hostname !== 'northmun.com' && location.hostname !== 'www.northmun.com') return;
  try {
    let id = localStorage.getItem('northmun-vid');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('northmun-vid', id); }
    let ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch { /* bad referrer */ }
    if (ref === location.hostname) ref = '';
    void rpc('track_view', { p_visitor: id, p_path: path || '/', p_ref: ref, p_mobile: matchMedia('(max-width: 768px)').matches }).catch(() => undefined);
  } catch { /* storage blocked: skip counting */ }
}

export interface ViewStats {
  views: number; visitors: number; views_today: number; visitors_today: number; views_7d: number; visitors_7d: number; mobile_pct: number; since: string | null;
  days: { day: string; views: number; visitors: number }[]; pages: { path: string; views: number }[]; refs: { ref: string; views: number }[];
}
export const viewStats = (secret: string) => rpc<ViewStats>('view_stats', { p_code: secret });
