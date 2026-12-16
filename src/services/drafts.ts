import { rpc } from './cloud';

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Remembers an unfinished registration once a valid email has been typed, so one reminder a week can follow. Silent if it fails. */
export function saveDraft(form: HTMLFormElement, kind: string, orgField: string) {
  const f = new FormData(form), v = (k: string) => String(f.get(k) ?? '').trim();
  if (!emailRe.test(v('email'))) return;
  rpc('save_draft', { p_kind: kind, p_name: v('name'), p_email: v('email'), p_org: v(orgField) }).catch(() => {});
}
export const DRAFT_NOTE = 'If you start and do not finish, we may email you a reminder once a week. Every one has an unsubscribe link.';
