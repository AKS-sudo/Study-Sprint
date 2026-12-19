import {
  SmartAlert,
  StudySession,
  StudySettings,
  SUBJECT_COLORS,
  SubjectStats,
} from '../types';
import {
  daysBetween,
  formatShortDate,
  formatWeekdayShort,
  getLastNDates,
  getLocalDateString,
  getRelativeDateString,
} from './dateUtils';

export function getSubjectColor(subject: string, allSubjects: string[]): string {
  const index = allSubjects.indexOf(subject);
  if (index >= 0) {
    return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
  }
  let hash = 0;
  for (let i = 0; i < subject.length; i++) {
    hash = (hash * 31 + subject.charCodeAt(i)) % SUBJECT_COLORS.length;
  }
  return SUBJECT_COLORS[Math.abs(hash)];
}

export function getAllKnownSubjects(
  sessions: StudySession[],
  configuredSubjects: string[]
): string[] {
  const set = new Set<string>(configuredSubjects);
  sessions.forEach((s) => set.add(s.subject));
  return Array.from(set);
}

export function filterSessionsByDays(
  sessions: StudySession[],
  days: number | null
): StudySession[] {
  if (days === null) return sessions;
  const cutoff = getRelativeDateString(days - 1);
  return sessions.filter((s) => s.date >= cutoff && s.date <= getLocalDateString());
}

export function getPreviousWindowSessions(
  sessions: StudySession[],
  days: number
): StudySession[] {
  const start = getRelativeDateString(days * 2 - 1);
  const end = getRelativeDateString(days);
  return sessions.filter((s) => s.date >= start && s.date <= end);
}

export function calculateStreakDays(sessions: StudySession[]): number {
  const datesSet = new Set(sessions.map((s) => s.date));
  if (datesSet.size === 0) return 0;

  let streak = 0;
  let offset = 0;

  // If no session today, check starting from yesterday so streak doesn't abruptly reset mid-day
  if (!datesSet.has(getRelativeDateString(0)) && datesSet.has(getRelativeDateString(1))) {
    offset = 1;
  }

  while (datesSet.has(getRelativeDateString(offset))) {
    streak += 1;
    offset += 1;
  }

  return streak;
}

export function computeDailyActivity(
  sessions: StudySession[],
  days: number
): Array<{
  date: string;
  label: string;
  shortDate: string;
  hours: number;
  minutes: number;
  sessions: number;
  avgConfidence: number;
}> {
  const dates = getLastNDates(days);
  return dates.map((date) => {
    const daySessions = sessions.filter((s) => s.date === date);
    const totalMinutes = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const avgConfidence =
      daySessions.length > 0
        ? daySessions.reduce((sum, s) => sum + s.confidence, 0) / daySessions.length
        : 0;

    return {
      date,
      label: days <= 7 ? formatWeekdayShort(date) : formatShortDate(date),
      shortDate: formatShortDate(date),
      hours: Number((totalMinutes / 60).toFixed(2)),
      minutes: totalMinutes,
      sessions: daySessions.length,
      avgConfidence: Number(avgConfidence.toFixed(1)),
    };
  });
}

export function computeSubjectStats(
  sessions: StudySession[],
  allSessionsForRecency: StudySession[],
  settings: StudySettings
): SubjectStats[] {
  const subjects = getAllKnownSubjects(allSessionsForRecency, settings.subjects);
  const totalMinutesAll = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const today = getLocalDateString();

  return subjects
    .map((subject) => {
      const subjectSessions = sessions
        .filter((s) => s.subject === subject)
        .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

      const allSubjectSessions = allSessionsForRecency
        .filter((s) => s.subject === subject)
        .sort((a, b) => b.date.localeCompare(a.date));

      const totalMinutes = subjectSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
      const sessionCount = subjectSessions.length;
      const avgConfidence =
        sessionCount > 0
          ? subjectSessions.reduce((sum, s) => sum + s.confidence, 0) / sessionCount
          : 0;

      const lastStudiedDate = allSubjectSessions.length > 0 ? allSubjectSessions[0].date : null;
      const daysSinceLastStudy = lastStudiedDate ? Math.max(0, daysBetween(lastStudiedDate, today)) : null;

      // Compute confidence trend across recent vs earlier sessions (all time for stability)
      const chronological = [...allSubjectSessions].sort(
        (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
      );
      let trend: 'up' | 'down' | 'stable' = 'stable';
      let trendDelta = 0;
      if (chronological.length >= 2) {
        const split = Math.floor(chronological.length / 2);
        const earlier = chronological.slice(0, split);
        const recent = chronological.slice(split);
        const earlierAvg = earlier.reduce((s, r) => s + r.confidence, 0) / earlier.length;
        const recentAvg = recent.reduce((s, r) => s + r.confidence, 0) / recent.length;
        trendDelta = Number((recentAvg - earlierAvg).toFixed(2));
        if (trendDelta <= -0.5) trend = 'down';
        else if (trendDelta >= 0.5) trend = 'up';
      }

      const isNeglected =
        daysSinceLastStudy === null
          ? allSubjectSessions.length === 0
          : daysSinceLastStudy >= settings.reminderDaysThreshold;

      const isLowConfidence = sessionCount > 0 && avgConfidence < 3;

      return {
        subject,
        totalMinutes,
        totalHours: Number((totalMinutes / 60).toFixed(1)),
        sessionCount,
        avgConfidence: Number(avgConfidence.toFixed(1)),
        lastStudiedDate,
        daysSinceLastStudy,
        trend,
        trendDelta,
        isNeglected,
        isLowConfidence,
        sharePercent:
          totalMinutesAll > 0 ? Math.round((totalMinutes / totalMinutesAll) * 100) : 0,
        color: getSubjectColor(subject, subjects),
      };
    })
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function getWeakestSubject(stats: SubjectStats[]): SubjectStats | null {
  const studied = stats.filter((s) => s.sessionCount > 0);
  if (studied.length === 0) return null;
  return [...studied].sort(
    (a, b) =>
      a.avgConfidence - b.avgConfidence ||
      (b.daysSinceLastStudy ?? 999) - (a.daysSinceLastStudy ?? 999)
  )[0];
}

export function computeWeeklyHistory(
  sessions: StudySession[],
  weeklyGoalHours: number
): Array<{
  label: string;
  range: string;
  hours: number;
  goal: number;
  percent: number;
}> {
  const weeks: Array<{
    label: string;
    range: string;
    hours: number;
    goal: number;
    percent: number;
  }> = [];

  for (let w = 3; w >= 0; w--) {
    const startDaysAgo = w * 7 + 6;
    const endDaysAgo = w * 7;
    const startDate = getRelativeDateString(startDaysAgo);
    const endDate = getRelativeDateString(endDaysAgo);

    const mins = sessions
      .filter((s) => s.date >= startDate && s.date <= endDate)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const hours = Number((mins / 60).toFixed(1));
    const percent =
      weeklyGoalHours > 0 ? Math.min(100, Math.round((hours / weeklyGoalHours) * 100)) : 0;

    weeks.push({
      label: w === 0 ? 'This week' : w === 1 ? 'Last week' : `${w} weeks ago`,
      range: `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`,
      hours,
      goal: weeklyGoalHours,
      percent,
    });
  }

  return weeks;
}

export function generateSmartAlerts(
  sessions: StudySession[],
  settings: StudySettings
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const last7 = filterSessionsByDays(sessions, 7);
  const allStats = computeSubjectStats(sessions, sessions, settings);

  // 1. Weekly goal progress alert
  const totalMinutes7 = last7.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalHours7 = totalMinutes7 / 60;
  const goalPct =
    settings.weeklyGoalHours > 0
      ? Math.round((totalHours7 / settings.weeklyGoalHours) * 100)
      : 0;
  const remaining = Math.max(0, settings.weeklyGoalHours - totalHours7);

  if (sessions.length === 0) {
    return [
      {
        id: 'empty-start',
        severity: 'info',
        category: 'Getting Started',
        message: 'Log your first study session to unlock smart alerts.',
        detail: 'StudySprint automatically detects neglected subjects, confidence dips, and weekly pace.',
        actionLabel: 'Log Session',
        actionTarget: 'log',
      },
    ];
  }

  // 2. Neglected subjects (>= threshold days)
  const neglected = allStats
    .filter((s) => s.daysSinceLastStudy !== null && s.daysSinceLastStudy >= settings.reminderDaysThreshold)
    .sort((a, b) => (b.daysSinceLastStudy ?? 0) - (a.daysSinceLastStudy ?? 0));

  if (neglected.length > 0) {
    const top = neglected[0];
    alerts.push({
      id: `neglected-${top.subject}`,
      severity: 'warning',
      category: 'Neglected Subject',
      message: `You haven't studied ${top.subject} in ${top.daysSinceLastStudy} ${
        top.daysSinceLastStudy === 1 ? 'day' : 'days'
      }.`,
      detail: `Last session was on ${formatShortDate(top.lastStudiedDate!)}. A short 30-minute review keeps retention strong.`,
      actionLabel: `Log ${top.subject}`,
      actionTarget: 'log',
      actionSubject: top.subject,
    });
  }

  // 3. Decreasing confidence alert
  const declining = allStats
    .filter((s) => s.trend === 'down' && s.sessionCount >= 2)
    .sort((a, b) => a.trendDelta - b.trendDelta);

  if (declining.length > 0) {
    const subject = declining[0];
    alerts.push({
      id: `declining-${subject.subject}`,
      severity: 'danger',
      category: 'Confidence Drop',
      message: `Your confidence in ${subject.subject} is decreasing.`,
      detail: `Recent sessions dropped by ${Math.abs(subject.trendDelta).toFixed(
        1
      )} points on average. Inspect session notes to spot recurring roadblocks.`,
      actionLabel: 'View Analytics',
      actionTarget: 'analytics',
    });
  }

  // 4. Weekly goal progress alert
  if (goalPct >= 100) {
    alerts.push({
      id: 'goal-complete',
      severity: 'success',
      category: 'Weekly Goal',
      message: `Weekly goal reached at ${goalPct}% completion.`,
      detail: `You logged ${totalHours7.toFixed(1)} hours against your ${settings.weeklyGoalHours} hour target.`,
      actionLabel: 'Adjust Goal',
      actionTarget: 'goals',
    });
  } else {
    alerts.push({
      id: 'goal-progress',
      severity: goalPct >= 65 ? 'info' : 'warning',
      category: 'Weekly Goal',
      message: `You are ${goalPct}% towards your weekly goal.`,
      detail: `${remaining.toFixed(1)} hours remaining to hit your ${settings.weeklyGoalHours}-hour 7-day target.`,
      actionLabel: 'Open Goals',
      actionTarget: 'goals',
    });
  }

  // 5. Weakest subject alert
  const weakest = getWeakestSubject(allStats);
  if (weakest && weakest.avgConfidence <= 3.2) {
    alerts.push({
      id: `weakest-${weakest.subject}`,
      severity: 'danger',
      category: 'Priority Focus',
      message: `Consider revising your weakest subject, ${weakest.subject}, today.`,
      detail: `Average confidence is ${weakest.avgConfidence.toFixed(1)}/5 across ${weakest.sessionCount} ${
        weakest.sessionCount === 1 ? 'session' : 'sessions'
      }.`,
      actionLabel: `Revise ${weakest.subject}`,
      actionTarget: 'log',
      actionSubject: weakest.subject,
    });
  }

  // 6. Never-studied configured subject alert if space allows
  const neverStudied = allStats.find((s) => s.sessionCount === 0);
  if (neverStudied && alerts.length < 5) {
    alerts.push({
      id: `unstarted-${neverStudied.subject}`,
      severity: 'info',
      category: 'Upcoming Subject',
      message: `No sessions recorded for ${neverStudied.subject} yet.`,
      detail: 'Add a quick introductory block to keep your study balance accurate.',
      actionLabel: `Start ${neverStudied.subject}`,
      actionTarget: 'log',
      actionSubject: neverStudied.subject,
    });
  }

  return alerts;
}
