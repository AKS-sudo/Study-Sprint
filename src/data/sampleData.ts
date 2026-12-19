import { StudySession, StudySettings } from '../types';
import { getRelativeDateString } from '../utils/dateUtils';

export const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Computer Science',
  'Organic Chemistry',
  'Linear Algebra',
  'English Literature',
];

export const DEFAULT_SETTINGS: StudySettings = {
  studentName: 'Alex',
  weeklyGoalHours: 20,
  reminderDaysThreshold: 3,
  defaultDurationMinutes: 60,
  subjects: DEFAULT_SUBJECTS,
};

export function createSampleSessions(): StudySession[] {
  const raw: Array<{
    daysAgo: number;
    subject: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes: string;
  }> = [
    // Today (0)
    {
      daysAgo: 0,
      subject: 'Computer Science',
      durationMinutes: 90,
      confidence: 5,
      notes: 'Implemented Dijkstra shortest path and binary heap priority queue.',
    },
    {
      daysAgo: 0,
      subject: 'Physics',
      durationMinutes: 60,
      confidence: 2,
      notes: 'Worked through electromagnetic induction problems; Faraday sign conventions still tricky.',
    },
    // Yesterday (1)
    {
      daysAgo: 1,
      subject: 'Organic Chemistry',
      durationMinutes: 75,
      confidence: 2,
      notes: 'Practiced SN1 vs SN2 reaction mechanisms and stereochemistry inversions.',
    },
    {
      daysAgo: 1,
      subject: 'Linear Algebra',
      durationMinutes: 60,
      confidence: 4,
      notes: 'Reviewed eigenvalues, diagonalization, and orthogonal projections.',
    },
    // 2 days ago (2)
    {
      daysAgo: 2,
      subject: 'English Literature',
      durationMinutes: 60,
      confidence: 4,
      notes: 'Drafted comparative thesis outline on Modernist narrative structures.',
    },
    {
      daysAgo: 2,
      subject: 'Computer Science',
      durationMinutes: 90,
      confidence: 5,
      notes: 'Dynamic programming memoization patterns and knapsack variations.',
    },
    {
      daysAgo: 2,
      subject: 'Physics',
      durationMinutes: 60,
      confidence: 2,
      notes: 'Struggled with Gauss law symmetry arguments for non-uniform charge distributions.',
    },
    // 3 days ago (3) — Mathematics last studied here!
    {
      daysAgo: 3,
      subject: 'Mathematics',
      durationMinutes: 90,
      confidence: 3,
      notes: 'Solved multivariable partial derivatives and chain rule practice sets.',
    },
    {
      daysAgo: 3,
      subject: 'Organic Chemistry',
      durationMinutes: 45,
      confidence: 2,
      notes: 'Flashcard drill on functional group nomenclature and IR spectroscopy peaks.',
    },
    // 4 days ago (4)
    {
      daysAgo: 4,
      subject: 'Linear Algebra',
      durationMinutes: 75,
      confidence: 4,
      notes: 'Null space, column space, and rank-nullity theorem proofs.',
    },
    {
      daysAgo: 4,
      subject: 'Computer Science',
      durationMinutes: 60,
      confidence: 4,
      notes: 'SQL query optimization and B-tree indexing notes.',
    },
    // 5 days ago (5)
    {
      daysAgo: 5,
      subject: 'Mathematics',
      durationMinutes: 60,
      confidence: 4,
      notes: 'Double integrals in polar coordinates and Jacobian review.',
    },
    // 6 days ago (6)
    {
      daysAgo: 6,
      subject: 'English Literature',
      durationMinutes: 45,
      confidence: 5,
      notes: 'Annotated chapters 4-6 and pulled supporting textual quotes.',
    },
    {
      daysAgo: 6,
      subject: 'Organic Chemistry',
      durationMinutes: 60,
      confidence: 3,
      notes: 'Alkene addition reactions and Markovnikov rule summaries.',
    },
    // Prior week (7–13 days ago)
    {
      daysAgo: 7,
      subject: 'Physics',
      durationMinutes: 90,
      confidence: 4,
      notes: 'Harmonic oscillators and damped resonance derivations.',
    },
    {
      daysAgo: 8,
      subject: 'Computer Science',
      durationMinutes: 105,
      confidence: 4,
      notes: 'Graph traversal BFS/DFS and topological sorting exercises.',
    },
    {
      daysAgo: 9,
      subject: 'Mathematics',
      durationMinutes: 75,
      confidence: 3,
      notes: 'Taylor series convergence tests and error bounds.',
    },
    {
      daysAgo: 10,
      subject: 'Physics',
      durationMinutes: 75,
      confidence: 4,
      notes: 'Electrostatics potential energy and capacitor networks.',
    },
    {
      daysAgo: 11,
      subject: 'Linear Algebra',
      durationMinutes: 60,
      confidence: 3,
      notes: 'Determinants, cofactors, and invertible matrix theorem.',
    },
    {
      daysAgo: 12,
      subject: 'Organic Chemistry',
      durationMinutes: 60,
      confidence: 2,
      notes: 'Chirality centers and R/S priority assignment drills.',
    },
    {
      daysAgo: 13,
      subject: 'English Literature',
      durationMinutes: 60,
      confidence: 4,
      notes: 'Peer feedback revisions on rhetorical analysis essay.',
    },
    // 2 weeks ago (14–20 days ago)
    {
      daysAgo: 14,
      subject: 'Computer Science',
      durationMinutes: 90,
      confidence: 5,
      notes: 'OS scheduling algorithms and mutex deadlock examples.',
    },
    {
      daysAgo: 15,
      subject: 'Mathematics',
      durationMinutes: 90,
      confidence: 4,
      notes: 'Improper integrals and integration by parts set.',
    },
    {
      daysAgo: 16,
      subject: 'Physics',
      durationMinutes: 60,
      confidence: 4,
      notes: 'Thermodynamics entropy changes and Carnot cycle efficiency.',
    },
    {
      daysAgo: 18,
      subject: 'Linear Algebra',
      durationMinutes: 90,
      confidence: 4,
      notes: 'Vector spaces, basis transformations, and Gram-Schmidt.',
    },
    {
      daysAgo: 19,
      subject: 'Organic Chemistry',
      durationMinutes: 75,
      confidence: 3,
      notes: 'Acid-base strength trends and resonance stabilization.',
    },
    // 3 weeks ago (21–27 days ago)
    {
      daysAgo: 21,
      subject: 'Computer Science',
      durationMinutes: 120,
      confidence: 4,
      notes: 'Built REST API routing layer and unit tests for course project.',
    },
    {
      daysAgo: 23,
      subject: 'Mathematics',
      durationMinutes: 90,
      confidence: 3,
      notes: 'Vector-valued functions and arc length parameterization.',
    },
    {
      daysAgo: 24,
      subject: 'Physics',
      durationMinutes: 90,
      confidence: 4,
      notes: 'Wave optics interference and single-slit diffraction.',
    },
    {
      daysAgo: 26,
      subject: 'English Literature',
      durationMinutes: 60,
      confidence: 5,
      notes: 'Reading log synthesis for seminar discussion.',
    },
  ];

  return raw.map((item, idx) => {
    const date = getRelativeDateString(item.daysAgo);
    return {
      id: `sample-${idx + 1}`,
      date,
      subject: item.subject,
      durationMinutes: item.durationMinutes,
      confidence: item.confidence,
      notes: item.notes,
      createdAt: new Date(Date.now() - item.daysAgo * 86400000).toISOString(),
    };
  });
}
