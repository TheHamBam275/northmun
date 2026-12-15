/** What each committee is doing in each programme slot. Keys match `schedule` row titles in conference.ts. */
export const dayDate: Record<string, string> = { d1: '2027-04-23', d2: '2027-04-24', d3: '2027-04-25' };

/** Keys are `day:row title`, matching the rows in conference.ts. */
export const plan: Record<string, Record<string, string>> = {
  UNSC: {
    'd1:Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'd1:Opening speeches + lobbying': 'Opening speeches on freedom of navigation. Quick caucuses begin at once.',
    'd2:Session 1': 'Drafting in earnest. Negotiation away from the floor.',
    'd2:Session 2': 'Draft resolution on the floor. Amendments heard one at a time.',
    'd2:Session 3': 'Debate resumes; last chance to gather signatories.',
    'd3:Session 1': 'Final amendments.',
    'd3:Session 2': 'Voting procedure. A single veto ends a draft.',
    'd3:Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  UNDP: {
    'd1:Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'd1:Opening speeches + lobbying': 'Opening speeches on financing development.',
    'd2:Session 1': 'Working papers on funding and local ownership; blocs begin to form.',
    'd2:Session 2': 'Draft resolutions tabled, then amended clause by clause.',
    'd2:Session 3': 'Debate resumes; last chance to gather signatories.',
    'd3:Session 1': 'Final amendments.',
    'd3:Session 2': 'Voting procedure on every draft resolution.',
    'd3:Closing Ceremony': 'The Rapporteur presents the committee report.',
  },
  HOC: {
    'd1:Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'd1:Opening speeches + lobbying': 'Opening speeches. The Speaker opens the House for the second reading.',
    'd2:Session 1': 'Committee stage: the bill is examined and amendments are tabled.',
    'd2:Session 2': 'Report stage. Amendments are debated and divided upon.',
    'd2:Session 3': 'Debate resumes; whips count the votes.',
    'd3:Session 1': 'Final amendments to the bill.',
    'd3:Session 2': 'Third reading and the final division.',
    'd3:Closing Ceremony': 'The Speaker presents the House’s verdict.',
  },
  G20: {
    'd1:Opening Ceremony': 'Seated together with the other committees; the dais are introduced.',
    'd1:Opening speeches + lobbying': 'Leaders’ opening statements on debt and the global economy.',
    'd2:Session 1': 'Talks on the draft communiqué; positions harden.',
    'd2:Session 2': 'Leaders’ session. Contested paragraphs are negotiated line by line.',
    'd2:Session 3': 'Bilateral meetings between delegations.',
    'd3:Session 1': 'Final amendments to the communiqué.',
    'd3:Session 2': 'Final text agreed by consensus, or not at all.',
    'd3:Closing Ceremony': 'Leaders present the communiqué.',
  },
};
