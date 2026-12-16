/**
 * Single source of truth for NORTHMUN I.
 * Anything in [square brackets] is genuinely unconfirmed and must be replaced by the Secretariat.
 * Committee agendas, delegation sizes and session times are drafted proposals pending Secretariat sign-off.
 */

export type DifficultyTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface Committee {
  code: string;
  title: string;
  tier: DifficultyTier;
  topic: string;
  delegation: string;
  brief: string;
  agenda: string[];
  dais: string[];
  /** Weekly sessions list their countries here; the conference derives them from its delegate codes. */
  countries?: string[];
}

export interface ScheduleRow { time: string; title: string; detail: string; place?: string; dress?: string }
export interface ScheduleDay { id: string; day: string; weekday: string; date: string; summary: string; dress: string; rows: ScheduleRow[] }
export interface Tier { id: string; name: string; audience: string; points: string[]; cta: string; open?: boolean }
export interface Faq { q: string; a: string }

export const isPlaceholder = (s: string) => s.startsWith('[');

const dais = ['Chair · [Chair Name TBA]', 'Vice-Chair · [Vice-Chair Name TBA]', 'Rapporteur · [Name TBA]'];

export const committees: Committee[] = [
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
    code: 'UNDP',
    title: 'United Nations Development Programme',
    tier: 'Beginner',
    topic: 'Paying for development in the world’s poorest countries.',
    delegation: 'Up to 60 delegates',
    brief:
      'Every country agrees that development matters. Few agree on who should fund it, and on what terms. UNDP asks how aid, investment and local ownership can work together, with a clear agenda and a dais happy to guide newer delegates. A good first committee.',
    agenda: ['Financing sustainable development in least developed countries', 'Strengthening local institutions and public services'],
    dais,
  },
  {
    code: 'HOC',
    title: 'House of Commons',
    tier: 'Intermediate',
    topic: 'Debating a bill before Parliament, the way Parliament does.',
    delegation: 'Up to 45 delegates',
    brief:
      'A different kind of committee. Delegates sit as Members of Parliament and take a bill through debate, amendment and division, under the conventions of the House. Party loyalty, backbench pressure and the Speaker’s eye all matter. Suited to delegates with a conference or two behind them.',
    agenda: ['Bill to be published in the Background Guide'],
    dais,
  },
  {
    code: 'G20',
    title: 'G20 Summit',
    tier: 'Expert',
    topic: 'The world’s largest economies, at one table.',
    delegation: 'Up to 30 delegates',
    brief:
      'Leaders of the major economies negotiate on debt, trade and the stability of the global financial system. There is no binding vote, only consensus, and a communiqué that every delegation can sign. Built for our most experienced delegates.',
    agenda: ['Debt sustainability for low-income economies', 'Reform of the international financial architecture'],
    dais,
  },
];

const rooms = '[Committee rooms TBC]';
const hall = '[Main hall TBC]';

export const schedule: ScheduleDay[] = [
  {
    id: 'd1', day: 'Day 01', weekday: 'Friday', date: '23 April',
    summary: 'Registration, the Opening Ceremony, opening speeches and an evening social.',
    dress: 'Western Business Attire',
    rows: [
      { time: '11:00', title: 'Registration opens', detail: 'Collect your badge, placard and delegate pack.', place: hall },
      { time: '12:00', title: 'Opening Ceremony', detail: 'Welcome from the Secretary-General, followed by our keynote speaker.', place: hall },
      { time: '13:30', title: 'Lunch', detail: 'A first chance to meet your committee.' },
      { time: '14:00', title: 'Opening speeches + lobbying', detail: 'Opening speeches in every committee, and the first chance to find allies.', place: rooms },
      { time: '16:00', title: 'End of Day 1', detail: 'Chairs brief their committees for tomorrow.' },
      { time: '19:00', title: 'Social', detail: 'An evening out in the city.', place: '[Venue TBC]', dress: 'Smart Casual' },
    ],
  },
  {
    id: 'd2', day: 'Day 02', weekday: 'Saturday', date: '24 April',
    summary: 'Three sessions of debate, a panel of speakers and an evening social.',
    dress: 'Western Business Attire',
    rows: [
      { time: '10:00', title: 'Session 1', detail: 'Working papers take shape and blocs form.', place: rooms },
      { time: '12:30', title: 'Lunch', detail: 'Break.' },
      { time: '13:15', title: 'Session 2', detail: 'Draft resolutions are tabled and amended.', place: rooms },
      { time: '14:45', title: 'Break + Panel of Speakers', detail: 'A break, then a panel of guest speakers.', place: hall },
      { time: '16:15', title: 'Session 3', detail: 'Debate continues towards the final day.', place: rooms },
      { time: '17:30', title: 'End of Day 2', detail: 'Time to win votes before the final day.' },
      { time: '19:30', title: 'Social', detail: 'An evening out in the city.', place: '[Venue TBC]', dress: 'Smart Casual' },
    ],
  },
  {
    id: 'd3', day: 'Day 03', weekday: 'Sunday', date: '25 April',
    summary: 'Final votes, the Closing Ceremony and farewells.',
    dress: 'Western Business Attire',
    rows: [
      { time: '10:00', title: 'Session 1', detail: 'Last amendments.', place: rooms },
      { time: '12:30', title: 'Lunch', detail: 'Break.' },
      { time: '13:15', title: 'Session 2', detail: 'Voting procedure on every draft.', place: rooms },
      { time: '14:45', title: 'Break', detail: 'A short break before the ceremony.' },
      { time: '15:00', title: 'Closing Ceremony', detail: 'Committee reports, awards and closing remarks.', place: hall },
      { time: '16:30', title: 'End of Conference', detail: 'Thank you for joining NORTHMUN I.' },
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
  {
    id: 'secretariat', name: 'Secretariat', audience: 'For organisers who want to build the conference with us.', open: true,
    points: ['Committees, logistics, media and delegate affairs', 'Work alongside the Secretary-General from now to April', 'Leadership experience at a new national conference'],
    cta: 'Apply to the Secretariat',
  },
];

export const secretariatRoles = ['Deputy Secretary-General', 'Under-Secretary-General (Committees)', 'Head of Logistics', 'Head of Media and Communications', 'Head of Finance and Sponsorship', 'Head of Delegate Affairs', 'Other'];

export const faqs: Faq[] = [
  { q: 'Who can attend?', a: 'NORTHMUN I is a university-level conference, open to students at UK and international universities. Full eligibility details will be published when applications open.' },
  { q: 'Do I need Model UN experience?', a: 'No. UNDP is the best place to start, and its chairs are there to help. The House of Commons suits delegates with a conference or two behind them. The Security Council is for experienced delegates, and the G20 Summit is for our most experienced.' },
  { q: 'What should I wear?', a: 'Western Business Attire for all sessions and ceremonies: a suit, or a blazer with tailored trousers or a skirt. The Saturday social is Smart Casual.' },
  { q: 'How much does it cost?', a: 'The delegate fee is [Delegate Fee TBA]. It will be announced when applications open. If you register your interest now, you will hear first.' },
  { q: 'Can my society bring a delegation?', a: 'Yes, and we would like you to. Every university delegation gets a named contact on the Secretariat for placements, travel and anything else.' },
  { q: 'How can I contact the Secretariat?', a: 'Email mustafa@northmun.com. Our contact email is the quickest way to reach us with any question.' },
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
    { label: 'Sponsors', href: '#sponsors' },
    { label: 'FAQ', href: '#faq' },
  ],
  hero: {
    lines: ['NORTHMUN I', 'Model UN comes', 'to the North East.'],
    tagline: 'Redefining Model United Nations in the United Kingdom.',
    statement:
      'Three days of debate at Northumbria University in the heart of Newcastle. Four committees, four levels of difficulty, and delegates from across the country.',
  },
  stats: [
    { value: 'I', label: 'Inaugural Edition' },
    { value: '03', label: 'Days of debate', note: '23–25 Apr 2027' },
    { value: String(committees.length).padStart(2, '0'), label: 'Committees' },
    { value: 'NCL', label: 'Northumbria City Campus, UK' },
  ],
  secretaryGeneral: {
    name: 'Mustafa Burawi',
    title: 'Secretary-General, NORTHMUN I',
    quote: 'We are redefining the way students simulate diplomacy and governance',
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
    email: 'mustafa@northmun.com',
    attribution: 'The flagship conference of the Northumbria Model United Nations Society, hosted at Northumbria University, Newcastle upon Tyne.',
    society: { handle: '@northumbriamunsoc', url: 'https://www.instagram.com/northumbriamunsoc/' },
  },
  studioCredit: { label: 'Designed & Engineered by', name: 'BURAWI LIMITED', url: '[BURAWI_LIMITED_URL]', email: 'mohamed.burawi275@gmail.com', code: 'NORTHMUN27' },
};
