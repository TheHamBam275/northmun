/** What each committee is doing in each programme slot. Keys match `schedule` row titles in conference.ts. */
export const dayDate: Record<string, string> = { d1: '2027-04-23', d2: '2027-04-24', d3: '2027-04-25' };

export const plan: Record<string, Record<string, string>> = {
  DISC: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Agenda set. Opening speeches on lethal autonomous weapons systems.',
    'Committee Session II': 'Working papers on meaningful human control; blocs begin to form.',
    'Committee Session III': 'Draft resolutions tabled, then amended clause by clause.',
    'Free lobbying': 'Last chance to gather signatories before the final session.',
    'Committee Session IV': 'Final amendments, then voting procedure on every draft resolution.',
    'Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  SOCHUM: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Agenda set. Opening speeches on climate-displaced persons.',
    'Committee Session II': 'Working papers on protection frameworks and who pays; coalitions form.',
    'Committee Session III': 'Draft resolutions tabled, then amended clause by clause.',
    'Free lobbying': 'Last chance to gather signatories before the final session.',
    'Committee Session IV': 'Final amendments, then voting procedure on every draft resolution.',
    'Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  UNHRC: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Agenda set. Opening speeches on accountability for conflict-related crimes.',
    'Committee Session II': 'Working papers on fact-finding and referrals; blocs begin to form.',
    'Committee Session III': 'Draft resolutions tabled, then amended clause by clause.',
    'Free lobbying': 'Last chance to gather signatories before the final session.',
    'Committee Session IV': 'Final amendments, then voting procedure on every draft resolution.',
    'Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  UNSC: {
    'Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'Committee Session I': 'Formal debate on freedom of navigation. Quick caucuses begin at once.',
    'Committee Session II': 'Drafting in earnest. Negotiation away from the floor.',
    'Committee Session III': 'Draft resolution on the floor. Amendments heard one at a time.',
    'Free lobbying': 'Negotiating with members who hold a veto.',
    'Committee Session IV': 'Final amendments and the vote. A single veto ends a draft.',
    'Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  JCC: {
    'Opening Ceremony': 'The Arctic scenario is revealed to both cabinets.',
    'Committee Session I': 'Cabinets convene. First directives are issued.',
    'Committee Session II': 'Directives, private deals and their consequences. Updates arrive from the crisis team.',
    'Committee Session III': 'The emergency escalates. Joint and rival cabinet directives are resolved.',
    'Free lobbying': 'Back-room diplomacy between the two cabinets.',
    'Committee Session IV': 'Final directives and the outcome of the crisis.',
    'Closing Ceremony': 'Cabinets present their outcomes.',
  },
};
