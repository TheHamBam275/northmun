/**
 * Single source of truth for NORTHMUN I.
 * Anything in [square brackets] is genuinely unconfirmed and must be replaced by the Secretariat.
 * Committee agendas, delegation sizes and session times are drafted proposals pending Secretariat sign-off.
 */

export type DifficultyTier = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Committee {
  code: string;
  title: string;
  tier: DifficultyTier;
  topic: string;
  delegation: string;
  brief: string;
  agenda: string[];
  dais: string[];
}

export interface ScheduleRow { time: string; title: string; detail: string; place?: string; dress?: string }
export interface ScheduleDay { id: string; day: string; weekday: string; date: string; summary: string; dress: string; rows: ScheduleRow[] }
export interface Tier { id: string; name: string; audience: string; points: string[]; cta: string }
export interface Faq { q: string; a: string }

export const isPlaceholder = (s: string) => s.startsWith('[');

const dais = ['Chair · [Chair Name TBA]', 'Vice-Chair · [Vice-Chair Name TBA]', 'Rapporteur · [Name TBA]'];

export const committees: Committee[] = [
  {
    code: 'DISC',
    title: 'Disarmament and International Security Committee',
    tier: 'Beginner',
    topic: 'Autonomous weapons and who answers for them.',
    delegation: 'Up to 60 delegates',
    brief:
      'Weapons that choose their own targets already exist. The rules that govern them do not. In DISC, delegates work towards a resolution that respects national security while holding to one principle: a human should remain accountable for the use of force. A good first committee, with a clear agenda and a dais happy to guide newer delegates.',
    agenda: ['Regulating lethal autonomous weapons systems', 'Transparency in conventional arms transfers'],
    dais,
  },
  {
    code: 'SOCHUM',
    title: 'Social, Humanitarian and Cultural Committee',
    tier: 'Beginner',
    topic: 'Protecting people displaced by climate change.',
    delegation: 'Up to 60 delegates',
    brief:
      'International law protects people who flee persecution, but not people who flee rising seas or failed harvests. SOCHUM asks how that gap should be closed, and who should pay for it. Expect wide coalitions, careful drafting and plenty of reward for delegates who know their region well.',
    agenda: ['Legal protection for climate-displaced persons', 'Digital identity and privacy in humanitarian response'],
    dais,
  },
  {
    code: 'UNHRC',
    title: 'United Nations Human Rights Council',
    tier: 'Intermediate',
    topic: 'Holding people to account for crimes committed in war.',
    delegation: 'Up to 45 delegates',
    brief:
      'Ordering an investigation is easy. Acting on what it finds is not. The Council looks at fact-finding missions, universal jurisdiction and referrals to international courts, and at the politics behind each. Delegates will need to make arguments that hold up legally and diplomatically.',
    agenda: ['Accountability for conflict-related crimes', 'Protecting investigators and witnesses'],
    dais,
  },
  {
    code: 'UNSC',
    title: 'United Nations Security Council',
    tier: 'Advanced',
    topic: 'Keeping shipping lanes open in disputed waters.',
    delegation: '15 delegates',
    brief:
      'Fifteen seats and five vetoes. The Council takes on the security of major sea routes where territorial claims, trade and naval forces overlap. Best suited to experienced delegates who are comfortable with strict procedure, quick drafting and negotiation away from the floor.',
    agenda: ['Freedom of navigation in contested waters'],
    dais,
  },
  {
    code: 'JCC',
    title: 'Joint Crisis Cabinet: High North Energy Emergency',
    tier: 'Advanced',
    topic: 'Two cabinets, one Arctic emergency, no script.',
    delegation: 'Up to 30 delegates',
    brief:
      'Two rival cabinets respond to an energy and security emergency in the Arctic as it unfolds. Speeches give way to directives, private deals and their consequences. The scenario is revealed at the Opening Ceremony, so preparation means knowing your character rather than an agenda.',
    agenda: ['Scenario revealed at the Opening Ceremony'],
    dais,
  },
];

const rooms = '[Committee rooms TBC]';
const hall = '[Main hall TBC]';

export const schedule: ScheduleDay[] = [
  {
    id: 'd1', day: 'Day 01', weekday: 'Friday', date: '23 April',
    summary: 'Arrivals, the Opening Ceremony and the first session.',
    dress: 'Western Business Attire',
    rows: [
      { time: '09:00', title: 'Registration', detail: 'Collect your badge, placard and delegate pack.', place: hall },
      { time: '10:30', title: 'Opening Ceremony', detail: 'Welcome from the Secretary-General, followed by our keynote speaker.', place: hall },
      { time: '12:30', title: 'Lunch', detail: 'A first chance to meet your committee.' },
      { time: '14:00', title: 'Committee Session I', detail: 'Setting the agenda, opening speeches and first caucuses.', place: rooms },
      { time: '17:30', title: 'Close of day', detail: 'Chairs brief their committees for tomorrow.' },
    ],
  },
  {
    id: 'd2', day: 'Day 02', weekday: 'Saturday', date: '24 April',
    summary: 'The longest day of debate, then an evening in Newcastle.',
    dress: 'Western Business Attire',
    rows: [
      { time: '09:30', title: 'Committee Session II', detail: 'Working papers take shape and blocs form.', place: rooms },
      { time: '12:30', title: 'Lunch', detail: 'Break.' },
      { time: '14:00', title: 'Committee Session III', detail: 'Draft resolutions are tabled and amended. The crisis escalates.', place: rooms },
      { time: '17:30', title: 'Free lobbying', detail: 'Time to win votes before the final day.' },
      { time: '19:30', title: 'Delegate Social', detail: 'An evening out in the city.', place: '[Venue TBC]', dress: 'Smart Casual' },
    ],
  },
  {
    id: 'd3', day: 'Day 03', weekday: 'Sunday', date: '25 April',
    summary: 'Final votes, awards and farewells.',
    dress: 'Western Business Attire',
    rows: [
      { time: '09:30', title: 'Committee Session IV', detail: 'Last amendments and voting procedure.', place: rooms },
      { time: '12:00', title: 'Closing Ceremony', detail: 'Committee reports, awards and closing remarks.', place: hall },
      { time: '13:30', title: 'Farewell lunch', detail: 'Departures from 14:30.' },
    ],
  },
];

export const tiers: Tier[] = [
  {
    id: 'individual', name: 'Individual Delegate', audience: 'For students applying on their own.',
    points: ['We place you in a committee', 'Open to first-timers and experienced delegates', 'Position paper guidance comes with the Background Guides'],
    cta: 'Register interest',
  },
  {
    id: 'university', name: 'University Delegation', audience: 'For societies and universities bringing a team.',
    points: ['One head delegate looks after the group', 'Committee places arranged together', 'A named contact on the Secretariat'],
    cta: 'Register a delegation',
  },
  {
    id: 'chair', name: 'Chairs and Dais', audience: 'For experienced delegates who would like to chair.',
    points: ['Chair, Vice-Chair and Rapporteur roles', 'Previous chairing or a strong delegate record', 'Training before the conference'],
    cta: 'Apply to chair',
  },
];

export const faqs: Faq[] = [
  { q: 'Who can attend?', a: 'NORTHMUN I is a university-level conference, open to students at UK and international universities. Full eligibility details will be published when applications open.' },
  { q: 'Do I need Model UN experience?', a: 'No. DISC and SOCHUM are good places to start, and their chairs are there to help. UNHRC suits delegates with a conference or two behind them. The Security Council and the Crisis Cabinet are for experienced delegates.' },
  { q: 'What should I wear?', a: 'Western Business Attire for all sessions and ceremonies: a suit, or a blazer with tailored trousers or a skirt. The Saturday social is Smart Casual.' },
  { q: 'How much does it cost?', a: 'The delegate fee is [Delegate Fee TBA]. It will be announced when applications open. If you register your interest now, you will hear first.' },
  { q: 'Can my society bring a delegation?', a: 'Yes, and we would like you to. Every university delegation gets a named contact on the Secretariat for placements, travel and anything else.' },
  { q: 'How do I get to Newcastle?', a: 'Newcastle Central Station is on the East Coast Main Line, under three hours from London. Newcastle International Airport is linked to the city centre by Metro. More in the Venue section.' },
];

export const conference = {
  name: 'NORTHMUN I',
  longName: 'Northumbria Model United Nations I',
  edition: 'Inaugural Edition',
  host: 'Northumbria University',
  city: 'Newcastle upon Tyne',
  dateLabel: '23–25 April 2027',
  startsAt: '2027-04-23T09:00:00+01:00',
  coordinates: '54.9783° N, 1.6178° W',
  nav: [
    { label: 'Overview', href: '#overview' },
    { label: 'Committees', href: '#committees' },
    { label: 'Schedule', href: '#schedule' },
    { label: 'Venue', href: '#venue' },
    { label: 'FAQ', href: '#faq' },
  ],
  hero: {
    lines: ['NORTHMUN I.', 'Model UN comes', 'to the North East.'],
    tagline: 'Redefining Model United Nations in the United Kingdom.',
    statement:
      'Three days of debate at Northumbria University in the heart of Newcastle. Five committees, one crisis, and delegates from across the country.',
  },
  stats: [
    { value: 'I', label: 'Inaugural Edition' },
    { value: '03', label: 'Days of debate', note: '23–25 Apr 2027' },
    { value: String(committees.length).padStart(2, '0'), label: 'Committees' },
    { value: 'NCL', label: 'Northumbria City Campus, UK' },
  ],
  secretaryGeneral: {
    name: '[Secretary-General Name]',
    title: 'Secretary-General, NORTHMUN I',
    quote: 'Good diplomacy turns disagreement into something useful.',
    paragraphs: [
      'Dear delegates, it is a pleasure to welcome you to the first Northumbria Model United Nations. We started NORTHMUN because we believe the North East deserves a conference that stands with the best in the country.',
      'Over three days you will represent a country’s interests, argue for them under formal procedure, and work with people who see the world very differently from you. You may find that the strongest resolutions are not the loudest ones, but the ones every delegation can live with.',
      'Newcastle has always been an outward-looking city. We are proud to host you here, and we hope NORTHMUN I is the start of something you will want to come back to.',
    ],
  },
  venue: {
    heading: 'Northumbria University City Campus, Newcastle upon Tyne.',
    intro:
      'The conference is held in central Newcastle, a compact city that is easy to get around on foot. Exact rooms will be confirmed closer to the date.',
    cards: [
      { icon: 'rail', title: 'By train and Metro', body: 'Newcastle Central Station is on the East Coast Main Line. Haymarket and Monument Metro stations are a short walk from campus.' },
      { icon: 'air', title: 'By air', body: 'Newcastle International Airport (NCL) is linked to the city centre by the Tyne and Wear Metro.' },
      { icon: 'bed', title: 'Where to stay', body: 'Hotels and student accommodation are within walking distance. [Partner accommodation details TBA]' },
      { icon: 'pin', title: 'Finding us', body: 'Central Newcastle upon Tyne, NE1. Building details will be shared with the final programme.' },
    ],
  },
  footer: {
    instagram: { handle: '@northmun.ncl', url: 'https://www.instagram.com/northmun.ncl/' },
    email: '[secretariat@northmun.org]',
    attribution: 'The flagship conference of the Northumbria Model United Nations Society, hosted at Northumbria University, Newcastle upon Tyne.',
    society: { handle: '@northumbriamunsoc', url: 'https://www.instagram.com/northumbriamunsoc/' },
  },
  studioCredit: { label: 'Designed & Engineered by', name: 'BURAWI LIMITED', url: '[BURAWI_LIMITED_URL]' },
};
