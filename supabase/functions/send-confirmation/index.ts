// Sends the confirmation email for a saved registration. Called by a database trigger (x-hook-secret) with {id},
// or with {retry:true} to send any that failed (for example before the sending domain was verified).
import { createClient } from 'npm:@supabase/supabase-js@2';

type Kind = 'individual' | 'university' | 'chair' | 'secretariat' | 'sponsor';
interface Sub { id: number; kind: Kind; name: string; email: string; org: string | null; details: Record<string, unknown> | null }

const FROM = 'NORTHMUN I <northmun@mail.northmun.com>';
const REPLY_TO = 'mustafa@northmun.com';
const BLUE = '#1260B7';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const clip = (s: unknown, n: number) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

/** The four registration drafts (plus sponsors). Each is a base that is filled in with the person's own details. */
const DRAFTS: Record<Kind, { label: string; subject: (f: string) => string; intro: (s: Sub, f: string) => string[]; next: (s: Sub) => string[] }> = {
  individual: {
    label: 'Individual Delegate',
    subject: (f) => `${f}, you are on the NORTHMUN I list`,
    intro: (s) => [
      'Thank you for registering your interest in NORTHMUN I as an Individual Delegate.',
      s.org ? `It is good to see a delegate from ${s.org} on the list.` : 'It is good to have you on the list.',
    ],
    next: () => [
      'We place every individual delegate in a committee once places are confirmed.',
      'Background Guides and position paper guidance will follow before the conference.',
      'We will email you the delegate fee and the registration deadline as soon as they are fixed.',
    ],
  },
  university: {
    label: 'University Delegation',
    subject: (f) => `${f}, your delegation is registered with NORTHMUN I`,
    intro: (s) => [
      `Thank you for registering ${s.org ? s.org : 'your delegation'} for NORTHMUN I.`,
      'We have you down as the head delegate and the main contact for the group.',
    ],
    next: (s) => [
      `We will write to you about the size of ${s.org ? s.org + "'s" : 'your'} delegation and how committee places are shared out.`,
      'Please keep this address as the single point of contact for your group.',
      'Fees and deadlines will follow by email once they are confirmed.',
    ],
  },
  chair: {
    label: 'Chair application',
    subject: (f) => `${f}, we have your application to chair at NORTHMUN I`,
    intro: (s) => [
      `Thank you for applying to chair at NORTHMUN I${s.org ? `, and for representing ${s.org}` : ''}.`,
      'Chairs, Vice-Chairs and Rapporteurs set the standard of every committee, so we read each application with care.',
    ],
    next: () => [
      'The Secretariat will review your application and write back about the next step.',
      'Everyone who chairs is trained before the conference.',
      'It helps to have your previous chairing or delegate record ready, with the conferences and committees named.',
    ],
  },
  secretariat: {
    label: 'Secretariat application',
    subject: (f) => `${f}, thank you for applying to the NORTHMUN I Secretariat`,
    intro: (s) => [
      `Thank you for applying to join the NORTHMUN I Secretariat${s.details?.position ? ` as ${clip(s.details.position, 80)}` : ''}.`,
      'The Secretariat builds the conference from now until April, so every application matters to us.',
    ],
    next: () => [
      'Mustafa Burawi, our Secretary-General, reads every application himself.',
      'We may ask to speak with you about your experience before offering a role.',
      'You do not need to do anything further for now.',
    ],
  },
  sponsor: {
    label: 'Sponsorship interest',
    subject: (f) => `${f}, thank you for your interest in sponsoring NORTHMUN I`,
    intro: (s) => [
      `Thank you for registering ${s.org ? s.org + "'s" : 'your'} interest in sponsoring NORTHMUN I.`,
      s.details?.message ? `You wrote: “${clip(s.details.message, 280)}”` : 'We would be glad to talk through what a partnership could look like.',
    ],
    next: (s) => [
      s.details?.package && !/not sure/i.test(String(s.details.package)) ? `We have noted your interest in ${clip(s.details.package, 40)}. We will confirm exactly what it includes and by when.` : 'We will send the sponsorship packages and what each includes to this address.',
      `A member of the Secretariat will get in touch to talk about what suits ${s.org || 'you'}.`,
      'Sponsors confirmed by the end of December 2026 appear in all of our pre-conference marketing. Logos are needed by mid-January 2027.',
    ],
  },
};


const pStyle = 'margin:0 0 14px;font-size:16px;line-height:1.6;color:#1b1d21';
const p = (t: string) => `<p style="${pStyle}">${esc(t)}</p>`;
const table = (rows: [string, string][]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;border-top:1px solid #e4dfce">${rows.map(([k, v]) => `<tr><td style="padding:9px 0;border-bottom:1px solid #e4dfce;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6b6f76;width:38%">${esc(k)}</td><td style="padding:9px 0;border-bottom:1px solid #e4dfce;font-size:15px;color:#0A0B0D">${esc(v)}</td></tr>`).join('')}</table>`;
const button = (label: string, href: string) => `<p style="margin:22px 0"><a href="${href}" style="display:inline-block;background:${BLUE};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 26px">${esc(label)}</a></p>`;
/** The shared NORTHMUN look: blue header, cream page, signed by the Secretary-General. */
const shell = (first: string, inner: string, foot = '') => `<!doctype html><html><body style="margin:0;background:#F4F0E4;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F0E4"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #d9d3c0">
<tr><td style="background:${BLUE};padding:26px 32px"><div style="font-size:12px;letter-spacing:.18em;color:#cfe0f7;text-transform:uppercase">Northumbria Model United Nations</div><div style="font-size:30px;font-weight:800;letter-spacing:-.02em;color:#ffffff;margin-top:6px">NORTHMUN I</div></td></tr>
<tr><td style="padding:32px">
<p style="margin:0 0 18px;font-size:20px;font-weight:700;color:#0A0B0D">Dear ${first},</p>
${inner}
<p style="margin:24px 0 0;font-size:16px;line-height:1.5;color:#1b1d21">With best wishes,<br><strong>Mustafa Burawi</strong><br><span style="color:#6b6f76">Secretary-General, NORTHMUN I</span></p>
</td></tr>
<tr><td style="padding:18px 32px;background:#0A0B0D;font-size:12px;line-height:1.6;color:#9aa0a8">NORTHMUN I &middot; Northumbria University, Newcastle upon Tyne &middot; 23&ndash;25 April 2027<br><a href="https://northmun.com" style="color:#5B9BEA;text-decoration:none">northmun.com</a> &middot; <a href="https://www.instagram.com/northmun.ncl/" style="color:#5B9BEA;text-decoration:none">@northmun.ncl</a>${foot}</td></tr>
</table></td></tr></table></body></html>`;

function render(s: Sub) {
  const d = DRAFTS[s.kind] ?? DRAFTS.individual;
  const first = esc(cap(s.name.trim().split(/\s+/)[0] || 'there'));
  const rows: [string, string][] = [['Name', s.name], ['Email', s.email], ['Registration', d.label]];
  if (s.org) rows.push([s.kind === 'sponsor' ? 'Organisation' : 'University / organisation', s.org]);
  if (s.kind === 'secretariat' && s.details?.position) rows.push(['Role applied for', clip(s.details.position, 80)]);
  if (s.kind === 'sponsor' && s.details?.package) rows.push(['Package', clip(s.details.package, 40)]);

  const intro = d.intro(s, first), next = d.next(s);
  const html = shell(first, [intro.map(p).join(''), table(rows), `<p style="margin:0 0 8px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${BLUE};font-weight:700">What happens next</p><ul style="margin:0 0 20px;padding-left:20px;font-size:16px;line-height:1.6;color:#1b1d21">${next.map((n) => `<li style="margin-bottom:6px">${esc(n)}</li>`).join('')}</ul>`, p('If anything above is wrong, or you have a question, just reply to this email. It reaches the Secretariat directly.')].join(''));

  const text = [`Dear ${s.name.trim().split(/\s+/)[0] || 'there'},`, '', ...intro.flatMap((t) => [t, '']), ...rows.map(([k, v]) => `${k}: ${v}`), '', 'What happens next:', ...next.map((n) => `- ${n}`), '', 'If anything above is wrong, or you have a question, just reply to this email.', '', 'With best wishes,', 'Mustafa Burawi', 'Secretary-General, NORTHMUN I', '', 'NORTHMUN I - Northumbria University, Newcastle upon Tyne - 23-25 April 2027 - northmun.com'].join('\n');
  return { subject: d.subject(cap(s.name.trim().split(/\s+/)[0] || 'Hello')), html, text };
}

const ORGANISER = 'mustafa@northmun.com';
const SITE = 'https://northmun.com';
const FN = 'https://plcigtxspjkssrsxspbb.supabase.co/functions/v1/send-confirmation';
const LABEL: Record<string, string> = { individual: 'Individual Delegate', university: 'University Delegation', chair: 'Chair application', secretariat: 'Secretariat application', sponsor: 'Sponsorship interest' };

async function bird(key: string, m: { to: { email: string; name?: string }[]; subject: string; html: string; text: string; id: string; tags?: Record<string, string>; headers?: Record<string, string> }) {
  const r = await fetch('https://eu1.platform.bird.com/v1/email/messages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': m.id },
    body: JSON.stringify({ from: FROM, to: m.to, reply_to: [REPLY_TO], subject: m.subject, html: m.html, text: m.text, category: 'transactional', metadata: m.tags, headers: m.headers }),
  });
  return r.ok ? 'sent' : `failed ${r.status}: ${(await r.text()).slice(0, 400)}`;
}

/** Tells the Secretariat the moment someone registers, with everything they entered. */
function alertMail(s: Sub) {
  const d = s.details ?? {};
  const rows: [string, string][] = [['Type', LABEL[s.kind] ?? s.kind], ['Name', s.name], ['Email', s.email], ['Organisation', s.org ?? '']];
  for (const [k, v] of Object.entries(d)) if (v) rows.push([k.charAt(0).toUpperCase() + k.slice(1), clip(v, 1200)]);
  const html = shell('Mustafa', p(`${s.name}${s.org ? ` (${s.org})` : ''} has just registered: ${LABEL[s.kind] ?? s.kind}.`) + table(rows) + button('Open the Applications tab', `${SITE}/#portal-secretariat`) + p('Reply goes to the applicant only if you write to their address above. Their confirmation email has already been sent.'));
  return { subject: `New ${LABEL[s.kind] ?? s.kind}: ${s.name}${s.org ? ` (${s.org})` : ''}`, html, text: [`New ${LABEL[s.kind]}`, ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n') };
}

const REMIND: Record<string, { subject: (f: string) => string; line: string }> = {
  individual: { subject: (f) => `${f}, your NORTHMUN I registration is nearly done`, line: 'It takes about a minute to finish, and then you are on the list for a committee place.' },
  university: { subject: (f) => `${f}, finish registering your delegation for NORTHMUN I`, line: 'Once it is done we will write to you about the size of your delegation and how committee places are shared out.' },
  chair: { subject: (f) => `${f}, your NORTHMUN I chair application is unfinished`, line: 'Every chair is trained before the conference, and we would like to read your application.' },
  secretariat: { subject: (f) => `${f}, your Secretariat application is waiting`, line: 'Applications are open now and we read them as they arrive. It only takes a few minutes to finish.' },
  sponsor: { subject: (f) => `${f}, your NORTHMUN I sponsorship enquiry is unfinished`, line: 'Sponsors confirmed by the end of December 2026 appear in all of our pre-conference marketing.' },
};

function reminderMail(d: { id: number; kind: string; name: string | null; org: string | null; token: string; reminders: number }) {
  const first = cap((d.name ?? '').trim().split(/\s+/)[0] || 'there');
  const r = REMIND[d.kind] ?? REMIND.individual;
  const link = `${SITE}/#${d.kind === 'sponsor' ? 'sponsors' : 'apply'}`, unsub = `${FN}?u=${d.token}`;
  const html = shell(esc(first), p(`You started a ${(LABEL[d.kind] ?? 'registration').toLowerCase()} for NORTHMUN I${d.org ? ` for ${d.org}` : ''} but did not send it.`) + p(r.line) + button('Finish where you left off', link) + p('If you have changed your mind, there is nothing you need to do.'),
    `<br><br><a href="${unsub}" style="color:#9aa0a8">Stop these reminders</a>`);
  return { subject: r.subject(first), html, text: `Dear ${first},\n\nYou started a ${(LABEL[d.kind] ?? 'registration').toLowerCase()} for NORTHMUN I but did not send it. ${r.line}\n\nFinish here: ${link}\n\nStop these reminders: ${unsub}\n\nMustafa Burawi, Secretary-General, NORTHMUN I`, unsub };
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const url = new URL(req.url);

  // Unsubscribe link from a reminder: no secret needed, the token is the proof.
  if (req.method === 'GET') {
    const t = url.searchParams.get('u') ?? '';
    let done = false;
    if (/^[0-9a-f-]{36}$/.test(t)) {
      const { data } = await db.from('drafts').select('email').eq('token', t).maybeSingle();
      if (data) { await db.from('drafts').update({ unsubscribed: true }).eq('email', data.email); done = true; }
    }
    const msg = done ? 'You will not receive any more reminders from NORTHMUN I.' : 'That link is not valid or has already been used.';
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NORTHMUN I</title><body style="font-family:Helvetica,Arial,sans-serif;background:#F4F0E4;color:#0A0B0D;display:grid;place-items:center;min-height:100vh;margin:0"><div style="max-width:420px;padding:32px;background:#fff;border:1px solid #d9d3c0"><div style="font-weight:800;font-size:28px;color:${BLUE}">NORTHMUN I</div><p style="font-size:17px;line-height:1.5">${msg}</p><a href="${SITE}" style="color:${BLUE}">northmun.com</a></div></body>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }

  const { data: sec } = await db.from('app_secrets').select('name,value').in('name', ['bird_key', 'hook_secret']);
  const get = (n: string) => sec?.find((x) => x.name === n)?.value as string | undefined;
  if (!get('hook_secret') || req.headers.get('x-hook-secret') !== get('hook_secret')) return new Response('forbidden', { status: 403 });
  const key = get('bird_key')!;
  const body = await req.json().catch(() => ({}));
  const out: Record<string, string> = {};

  if (body?.job === 'reminders') {
    // Unfinished for 3 days or more, at most one a week, at most three in all.
    const { data: ds } = await db.from('drafts').select('id,kind,name,email,org,token,reminders,last_reminded').eq('done', false).eq('unsubscribed', false).lt('reminders', 3)
      .lt('updated_at', new Date(Date.now() - 3 * 864e5).toISOString()).or(`last_reminded.is.null,last_reminded.lt.${new Date(Date.now() - 6 * 864e5).toISOString()}`).limit(100);
    for (const d of ds ?? []) {
      const { count } = await db.from('submissions').select('id', { count: 'exact', head: true }).eq('email', d.email).eq('kind', d.kind);
      if (count) { await db.from('drafts').update({ done: true }).eq('id', d.id); continue; }
      const m = reminderMail(d);
      const note = await bird(key, { to: [{ email: d.email, name: d.name ?? undefined }], subject: m.subject, html: m.html, text: m.text, id: `northmun-rem-${d.id}-${d.reminders}`, tags: { kind: d.kind, type: 'reminder' }, headers: { 'List-Unsubscribe': `<${m.unsub}>` } });
      if (note === 'sent') await db.from('drafts').update({ reminders: d.reminders + 1, last_reminded: new Date().toISOString() }).eq('id', d.id);
      out[`draft ${d.id}`] = note;
    }
    return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
  }

  if (body?.job === 'digest') {
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const { data: subs } = await db.from('submissions').select('kind,name,org').gte('at', since);
    const { count: waiting } = await db.from('drafts').select('id', { count: 'exact', head: true }).eq('done', false).eq('unsubscribed', false);
    const { count: failed } = await db.from('submissions').select('id', { count: 'exact', head: true }).like('email_status', 'failed%');
    const by: Record<string, number> = {};
    for (const x of subs ?? []) by[x.kind] = (by[x.kind] ?? 0) + 1;
    const rows: [string, string][] = Object.keys(LABEL).map((k) => [LABEL[k], String(by[k] ?? 0)]);
    rows.push(['Unfinished, waiting for reminders', String(waiting ?? 0)]);
    if (failed) rows.push(['Confirmation emails that failed', String(failed)]);
    const html = shell('Mustafa', p(`${subs?.length ?? 0} new registration${subs?.length === 1 ? '' : 's'} in the last seven days.`) + table(rows) + button('Open the Applications tab', `${SITE}/#portal-secretariat`));
    out.digest = await bird(key, { to: [{ email: ORGANISER }], subject: `NORTHMUN I weekly digest: ${subs?.length ?? 0} new`, html, text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'), id: `northmun-digest-${new Date().toISOString().slice(0, 10)}`, tags: { type: 'digest' } });
    return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
  }

  let q = db.from('submissions').select('id,kind,name,email,org,details,email_status,alerted_at');
  q = body?.retry ? q.or('email_status.is.null,email_status.like.failed%,alerted_at.is.null').order('id').limit(50) : q.eq('id', Number(body?.id)).limit(1);
  const { data: subs, error } = await q;
  if (error) return new Response(error.message, { status: 500 });
  for (const s of (subs ?? []) as (Sub & { email_status: string | null; alerted_at: string | null })[]) {
    if (s.email_status !== 'sent') {
      const m = render(s);
      const note = await bird(key, { to: [{ email: s.email, name: s.name }], subject: m.subject, html: m.html, text: m.text, id: `northmun-sub-${s.id}`, tags: { kind: s.kind } });
      await db.from('submissions').update({ email_status: note, emailed_at: note === 'sent' ? new Date().toISOString() : null }).eq('id', s.id);
      out[`confirmation ${s.id}`] = note;
    }
    if (!s.alerted_at) {
      const a = alertMail(s);
      const note = await bird(key, { to: [{ email: ORGANISER }], subject: a.subject, html: a.html, text: a.text, id: `northmun-alert-${s.id}`, tags: { kind: s.kind, type: 'alert' } });
      if (note === 'sent') await db.from('submissions').update({ alerted_at: new Date().toISOString() }).eq('id', s.id);
      out[`alert ${s.id}`] = note;
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
});
