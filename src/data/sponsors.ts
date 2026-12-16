/** From the NORTHMUN I Sponsorship Prospectus. */
export const sponsorWhy: [string, string][] = [
  ['Reach talent early', 'Your brand sits in front of a focused group of motivated university students for three days, not a few seconds at a careers fair.'],
  ['Be a founding partner', 'The first edition sets the tone for every one after it. Gold and Platinum partners get first right of renewal for NORTHMUN II.'],
  ['Back civic education in the North East', 'Supporting student debate, diplomacy and policy thinking is a clear and credible contribution to your community and CSR commitments.'],
  ['Associate with something new', 'A first-of-its-kind connected format gives you a story worth telling, on our channels and on yours.'],
];

export const packages = [
  { name: 'Bronze', from: '£250', social: '1' },
  { name: 'Silver', from: '£500', social: '2' },
  { name: 'Gold', from: '£1,000', social: '5' },
  { name: 'Platinum', from: '£3,500', social: '10' },
] as const;

/** Which packages include each benefit: Bronze, Silver, Gold, Platinum. */
export const benefitRows: [string, [boolean, boolean, boolean, boolean]][] = [
  ['Logo on the conference website', [true, true, true, true]],
  ['Promotional insert in the welcome pack', [false, true, true, true]],
  ['Logo on lanyards and the welcome pack', [false, false, true, true]],
  ['Sponsor slide at the opening and/or closing', [false, false, true, true]],
  ['Banner or display at the venue', [false, false, true, true]],
  ['Named conference award', [false, false, true, true]],
  ['Post-conference impact report', [false, false, true, true]],
  ['First right of renewal for NORTHMUN II', [false, false, true, true]],
  ['Speaking slot at a ceremony', [false, false, false, true]],
  ['Stall on site', [false, false, false, true]],
];

export const budgetSplit: [string, string][] = [
  ['About half', 'Catering across all three days'],
  ['About a fifth', 'Delegate welcome packs: lanyards, printed background guides, programmes and stationery'],
  ['The rest', 'Awards, marketing and day-to-day operations, with a small contingency held back'],
];

export const sponsorDates: [string, string][] = [
  ['Sponsorship confirmed, in all pre-conference marketing', 'End of December 2026'],
  ['Logos and branding assets received', 'Mid-January 2027'],
  ['Final materials and inserts delivered', '1 April 2027'],
  ['NORTHMUN I', '23–25 April 2027'],
  ['Post-conference impact report', 'Within 30 days of the conference'],
];
