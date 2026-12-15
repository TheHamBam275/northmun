/** What each committee is doing in each programme slot. Keys match `schedule` row titles in conference.ts. */
export const dayDate: Record<string, string> = { d1: '2027-04-23', d2: '2027-04-24', d3: '2027-04-25' };

export const plan: Record<string, Record<string, string>> = {
  UNSC: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Formal debate on freedom of navigation. Quick caucuses begin at once.',
    'Committee Session II': 'Drafting in earnest. Negotiation away from the floor.',
    'Committee Session III': 'Draft resolution on the floor. Amendments heard one at a time.',
    'Free lobbying': 'Negotiating with members who hold a veto.',
    'Committee Session IV': 'Final amendments and the vote. A single veto ends a draft.',
    'Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  UNDP: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Agenda set. Opening speeches on financing development.',
    'Committee Session II': 'Working papers on funding and local ownership; blocs begin to form.',
    'Committee Session III': 'Draft resolutions tabled, then amended clause by clause.',
    'Free lobbying': 'Last chance to gather signatories before the final session.',
    'Committee Session IV': 'Final amendments, then voting procedure on every draft resolution.',
    'Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  HOC: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'The Speaker opens the House. Second reading of the bill.',
    'Committee Session II': 'Committee stage: the bill is examined and amendments are tabled.',
    'Committee Session III': 'Report stage. Amendments are debated and divided upon.',
    'Free lobbying': 'Whips and backbenchers count the votes.',
    'Committee Session IV': 'Third reading and the final division.',
    'Closing Ceremony': 'The Speaker presents the House’s verdict.',
  },
  G20: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Leaders’ opening statements on debt and the global economy.',
    'Committee Session II': 'Sherpa-level talks on the draft communiqué; positions harden.',
    'Committee Session III': 'Leaders’ session. Contested paragraphs are negotiated line by line.',
    'Free lobbying': 'Bilateral meetings between delegations.',
    'Committee Session IV': 'Final text agreed by consensus, or not at all.',
    'Closing Ceremony': 'Leaders present the communiqué.',
  },
};
