export type PageId =
  | 'dashboard'
  | 'log'
  | 'analytics'
  | 'history'
  | 'goals'
  | 'settings';

export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD in local time
  subject: string;
  durationMinutes: number;
  confidence: ConfidenceRating;
  notes: string;
  createdAt: string;
}

export interface StudySettings {
  studentName: string;
  weeklyGoalHours: number;
  reminderDaysThreshold: number;
  defaultDurationMinutes: number;
  subjects: string[];
}

export interface SubjectStats {
  subject: string;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
  avgConfidence: number;
  lastStudiedDate: string | null;
  daysSinceLastStudy: number | null;
  trend: 'up' | 'down' | 'stable';
  trendDelta: number;
  isNeglected: boolean;
  isLowConfidence: boolean;
  sharePercent: number;
  color: string;
}

export type AlertSeverity = 'danger' | 'warning' | 'info' | 'success';

export interface SmartAlert {
  id: string;
  severity: AlertSeverity;
  category: string;
  message: string;
  detail: string;
  actionLabel: string;
  actionTarget: PageId;
  actionSubject?: string;
}

export const CONFIDENCE_LABELS: Record<ConfidenceRating, string> = {
  1: 'Struggling',
  2: 'Shaky',
  3: 'Steady',
  4: 'Confident',
  5: 'Mastered',
};

export const SUBJECT_COLORS: string[] = [
  '#8B5CF6', // Violet
  '#38BDF8', // Sky
  '#34D399', // Emerald
  '#F59E0B', // Amber
  '#F472B6', // Pink
  '#FB7185', // Rose
  '#818CF8', // Indigo
  '#2DD4BF', // Teal
];
