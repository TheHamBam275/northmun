import type { MotionType } from '../services/portalStore';

export type Field = 'minutes' | 'speaking' | 'topic';
export interface MotionKind { type: MotionType; label: string; hint: string; vote: boolean; fields: Field[] }

/** The usual Model UN motions. Points need no vote: the Chair rules on them. */
export const MOTIONS: MotionKind[] = [
  { type: 'moderated', label: 'Moderated caucus', hint: 'Timed speeches on one topic.', vote: true, fields: ['minutes', 'speaking', 'topic'] },
  { type: 'unmoderated', label: 'Unmoderated caucus', hint: 'Free movement to lobby and draft.', vote: true, fields: ['minutes'] },
  { type: 'extend', label: 'Extend the caucus', hint: 'Add time to the current caucus.', vote: true, fields: ['minutes'] },
  { type: 'close', label: 'Close debate', hint: 'Move on to voting procedure.', vote: true, fields: [] },
  { type: 'table', label: 'Table the debate', hint: 'Set the current topic aside.', vote: true, fields: [] },
  { type: 'suspend', label: 'Suspend the meeting', hint: 'A short recess.', vote: true, fields: ['minutes'] },
  { type: 'adjourn', label: 'Adjourn the meeting', hint: 'End the session.', vote: true, fields: [] },
  { type: 'order', label: 'Point of order', hint: 'Something breaks the rules of procedure.', vote: false, fields: ['topic'] },
  { type: 'info', label: 'Point of information', hint: 'A question to the Chair or a speaker.', vote: false, fields: ['topic'] },
  { type: 'privilege', label: 'Point of personal privilege', hint: 'You cannot hear or are uncomfortable.', vote: false, fields: ['topic'] },
];
