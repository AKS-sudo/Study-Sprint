import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Info,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import CircularProgress from '../components/CircularProgress';
import ConfidenceIndicator from '../components/ConfidenceIndicator';
import { AlertSeverity, PageId, StudySession, StudySettings } from '../types';
import {
  calculateStreakDays,
  computeDailyActivity,
  computeSubjectStats,
  filterSessionsByDays,
  generateSmartAlerts,
  getPreviousWindowSessions,
  getWeakestSubject,
} from '../utils/analytics';
import {
  formatDurationCompact,
  formatRelativeDay,
  formatShortDate,
  getRelativeDateString,
} from '../utils/dateUtils';

interface DashboardProps {
  sessions: StudySession[];
  settings: StudySettings;
  onNavigate: (page: PageId, prefillSubject?: string) => void;
}

function getAlertMeta(severity: AlertSeverity) {
  switch (severity) {
    case 'danger':
      return {
        icon: AlertCircle,
        colorClass: 'text-rose-400',
        labelClass: 'text-rose-300',
      };
    case 'warning':
      return {
        icon: Info,
        colorClass: 'text-amber-400',
        labelClass: 'text-amber-300',
      };
    case 'success':
      return {
        icon: CheckCircle2,
        colorClass: 'text-emerald-400',
        labelClass: 'text-emerald-300',
      };
    default:
      return {
        icon: Info,
        colorClass: 'text-violet-400',
        labelClass: 'text-violet-300',
      };
  }
}

export default function Dashboard({
  sessions,
  settings,
  onNavigate,
}: DashboardProps) {
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');

  const last7 = useMemo(() => filterSessionsByDays(sessions, 7), [sessions]);
  const prev7 = useMemo(() => getPreviousWindowSessions(sessions, 7), [sessions]);

  const totalMinutes7 = last7.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalHours7 = totalMinutes7 / 60;
  const prevHours7 = prev7.reduce((sum, s) => sum + s.durationMinutes, 0) / 60;
  const hoursDelta = totalHours7 - prevHours7;

  const avgConf7 =
    last7.length > 0
      ? last7.reduce((sum, s) => sum + s.confidence, 0) / last7.length
      : 0;
  const prevAvgConf7 =
    prev7.length > 0
      ? prev7.reduce((sum, s) => sum + s.confidence, 0) / prev7.length
      : 0;
  const confDelta = prev7.length > 0 && last7.length > 0 ? avgConf7 - prevAvgConf7 : 0;

  const goalPct =
    settings.weeklyGoalHours > 0
      ? Math.round((totalHours7 / settings.weeklyGoalHours) * 100)
      : 0;
  const remainingHours = Math.max(0, settings.weeklyGoalHours - totalHours7);
  const dailyGoalTarget = Number((settings.weeklyGoalHours / 7).toFixed(1));

  const streak = useMemo(() => calculateStreakDays(sessions), [sessions]);

  const dailyData = useMemo(
    () => computeDailyActivity(sessions, chartDays),
    [sessions, chartDays]
  );

  const subjectStats = useMemo(
    () => computeSubjectStats(last7, sessions, settings),
    [last7, sessions, settings]
  );
  const allTimeStats = useMemo(
    () => computeSubjectStats(sessions, sessions, settings),
    [sessions, settings]
  );

  const weakest = useMemo(
    () => getWeakestSubject(subjectStats) || getWeakestSubject(allTimeStats),
    [subjectStats, allTimeStats]
  );

  const alerts = useMemo(
    () => generateSmartAlerts(sessions, settings).slice(0, 4),
    [sessions, settings]
  );

  const recentSessions = useMemo(
    () =>
      [...sessions]
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
        )
        .slice(0, 5),
    [sessions]
  );

  const rangeLabel = `${formatShortDate(getRelativeDateString(6))} – ${formatShortDate(
    getRelativeDateString(0)
  )}`;

  return (
    <div className="space-y-6 view-enter">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
            Welcome back, {settings.studentName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#9898B0]">
            <span className="font-mono tabular-nums text-xs sm:text-sm">
              {rangeLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="tabular-nums">
                {streak} day {streak === 1 ? 'streak' : 'streak'}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {sessions.length} total logged {sessions.length === 1 ? 'session' : 'sessions'}
            </span>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Study Hours */}
        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#9898B0]">
            <span>Study hours (7d)</span>
            {prev7.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  hoursDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {hoursDelta >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {hoursDelta >= 0 ? '+' : ''}
                {hoursDelta.toFixed(1)}h
              </span>
            )}
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
              {totalHours7.toFixed(1)}
            </span>
            <span className="text-sm text-[#6E6E88]">hrs</span>
          </div>
          <p className="mt-2 text-xs text-[#6E6E88] tabular-nums">
            Avg {(totalHours7 / 7).toFixed(1)}h per day · prev 7d {prevHours7.toFixed(1)}h
          </p>
        </div>

        {/* KPI 2: Total Sessions */}
        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#9898B0]">
            <span>Study sessions (7d)</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
              {last7.length}
            </span>
            <span className="text-sm text-[#6E6E88]">sessions</span>
          </div>
          <p className="mt-2 text-xs text-[#6E6E88] tabular-nums">
            {last7.length > 0
              ? `Avg ${Math.round(totalMinutes7 / last7.length)} min each`
              : 'No sessions this week'}
          </p>
        </div>

        {/* KPI 3: Weekly Goal */}
        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#9898B0]">
            <span>Weekly goal progress</span>
            <span className="font-mono tabular-nums text-violet-300">
              {settings.weeklyGoalHours}h target
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
              {goalPct}%
            </span>
            <span className="text-xs text-[#6E6E88] tabular-nums">
              {remainingHours > 0
                ? `${remainingHours.toFixed(1)}h left`
                : 'Goal reached'}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#232333]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                goalPct >= 100 ? 'bg-emerald-400' : 'bg-violet-500'
              }`}
              style={{ width: `${Math.min(100, goalPct)}%` }}
            />
          </div>
        </div>

        {/* KPI 4: Average Confidence */}
        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#9898B0]">
            <span>Average confidence</span>
            {prev7.length > 0 && last7.length > 0 && Math.abs(confDelta) >= 0.1 && (
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  confDelta > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {confDelta > 0 ? '+' : ''}
                {confDelta.toFixed(1)}
              </span>
            )}
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
              {last7.length > 0 ? avgConf7.toFixed(1) : '—'}
            </span>
            {last7.length > 0 && (
              <span className="font-mono text-sm text-[#6E6E88]">/ 5.0</span>
            )}
          </div>
          <p className="mt-2 text-xs text-[#6E6E88] truncate">
            {weakest ? `Weakest: ${weakest.subject} (${weakest.avgConfidence.toFixed(1)})` : 'Log sessions to calculate'}
          </p>
        </div>
      </div>

      {/* Primary Split: Daily Activity Chart + Weekly Goal / Weakest Subject */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        {/* Daily Study Activity Chart */}
        <section className="flex flex-col rounded-xl border border-[#232333] bg-[#12121A] p-5 lg:col-span-8">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Daily Study Activity
              </h2>
              <p className="mt-0.5 text-xs text-[#9898B0]">
                Hours studied per day compared to your {dailyGoalTarget}h daily pace
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-[#0D0D14] p-0.5 border border-[#232333]">
                <button
                  type="button"
                  onClick={() => setChartDays(7)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    chartDays === 7
                      ? 'bg-[#232336] text-white'
                      : 'text-[#9898B0] hover:text-white'
                  }`}
                >
                  7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setChartDays(14)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    chartDays === 14
                      ? 'bg-[#232336] text-white'
                      : 'text-[#9898B0] hover:text-white'
                  }`}
                >
                  14 Days
                </button>
              </div>
              <div className="inline-flex rounded-lg bg-[#0D0D14] p-0.5 border border-[#232333]">
                <button
                  type="button"
                  onClick={() => setChartType('area')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    chartType === 'area'
                      ? 'bg-[#232336] text-white'
                      : 'text-[#9898B0] hover:text-white'
                  }`}
                >
                  Area
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    chartType === 'bar'
                      ? 'bg-[#232336] text-white'
                      : 'text-[#9898B0] hover:text-white'
                  }`}
                >
                  Bar
                </button>
              </div>
            </div>
          </div>

          <div className="h-[260px] w-full flex-1">
            {sessions.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#2A2A3D] px-6 text-center">
                <p className="text-sm font-medium text-[#E2E2EE]">
                  No study activity recorded yet
                </p>
                <p className="mt-1 text-xs text-[#6E6E88]">
                  Log your first session to visualize your daily progress.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('log')}
                  className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition-colors"
                >
                  Log First Session
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'area' ? (
                  <AreaChart
                    data={dailyData}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="violetAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.38} />
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#232333"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
                      tickFormatter={(v) => `${v}h`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#161622',
                        borderColor: '#2E2E44',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#F1F1F5',
                      }}
                      itemStyle={{ color: '#C4B5FD' }}
                      labelFormatter={(_l, payload) => {
                        const row = payload?.[0]?.payload;
                        return row ? `${row.shortDate} · ${row.sessions} ${row.sessions === 1 ? 'session' : 'sessions'}` : '';
                      }}
                      formatter={(value) => [`${Number(value).toFixed(2)} hrs`, 'Studied']}
                    />
                    <ReferenceLine
                      y={dailyGoalTarget}
                      stroke="#6D28D9"
                      strokeDasharray="4 4"
                      strokeOpacity={0.85}
                    />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke="#8B5CF6"
                      strokeWidth={2.5}
                      fill="url(#violetAreaGrad)"
                      activeDot={{ r: 5, fill: '#A78BFA', stroke: '#12121A', strokeWidth: 2 }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={dailyData}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#232333"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
                      tickFormatter={(v) => `${v}h`}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                      contentStyle={{
                        backgroundColor: '#161622',
                        borderColor: '#2E2E44',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#F1F1F5',
                      }}
                      itemStyle={{ color: '#C4B5FD' }}
                      labelFormatter={(_l, payload) => {
                        const row = payload?.[0]?.payload;
                        return row ? `${row.shortDate} · ${row.sessions} ${row.sessions === 1 ? 'session' : 'sessions'}` : '';
                      }}
                      formatter={(value) => [`${Number(value).toFixed(2)} hrs`, 'Studied']}
                    />
                    <ReferenceLine
                      y={dailyGoalTarget}
                      stroke="#6D28D9"
                      strokeDasharray="4 4"
                      strokeOpacity={0.85}
                    />
                    <Bar
                      dataKey="hours"
                      fill="#7C3AED"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Weekly Goal + Weakest Subject Focus */}
        <section className="flex flex-col justify-between rounded-xl border border-[#232333] bg-[#12121A] p-5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Weekly Goal</h2>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200 transition-colors whitespace-nowrap"
            >
              Adjust
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="my-5 flex flex-col items-center justify-center">
            <CircularProgress
              percent={goalPct}
              size={148}
              strokeWidth={11}
              primaryText={`${Math.min(999, goalPct)}%`}
              secondaryText={`${totalHours7.toFixed(1)} of ${settings.weeklyGoalHours}h`}
            />
          </div>

          {/* Weakest subject spotlight (separated cleanly with hairline divider) */}
          <div className="border-t border-[#232333] pt-4">
            <div className="text-xs font-medium text-[#9898B0]">
              Weakest subject focus
            </div>
            {weakest ? (
              <div className="mt-2 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold text-white">
                    {weakest.subject}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#9898B0]">
                    <ConfidenceIndicator rating={weakest.avgConfidence} compact />
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {formatRelativeDay(weakest.daysSinceLastStudy)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('log', weakest.subject)}
                  className="shrink-0 rounded-lg bg-violet-600/20 px-3 py-1.5 text-xs font-medium text-violet-200 transition-colors hover:bg-violet-600 hover:text-white whitespace-nowrap"
                >
                  Revise
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#6E6E88]">
                Log study sessions to surface subjects needing extra revision.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Secondary Split: Smart Alerts + Recent Sessions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        {/* Smart Alerts */}
        <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Smart Alerts</h2>
            <span className="font-mono text-xs text-[#6E6E88] tabular-nums">
              {alerts.length} {alerts.length === 1 ? 'insight' : 'insights'}
            </span>
          </div>

          <div className="divide-y divide-[#1E1E2C]">
            {alerts.map((alert) => {
              const meta = getAlertMeta(alert.severity);
              const Icon = meta.icon;
              return (
                <div key={alert.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${meta.colorClass}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className={`text-[11px] font-medium ${meta.labelClass}`}>
                        {alert.category}
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-[#F1F1F5] leading-snug">
                        {alert.message}
                      </p>
                      <p className="mt-1 text-xs text-[#8888A4] leading-relaxed">
                        {alert.detail}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(alert.actionTarget, alert.actionSubject)
                        }
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-violet-300 transition-colors hover:text-violet-200 whitespace-nowrap"
                      >
                        {alert.actionLabel}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Study Sessions */}
        <section className="flex flex-col rounded-xl border border-[#232333] bg-[#12121A] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">
              Recent Study Sessions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 transition-colors hover:text-violet-200 whitespace-nowrap"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#2A2A3D] py-12 text-center">
              <p className="text-sm text-[#9898B0]">No study sessions yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('log')}
                className="mt-3 text-xs font-medium text-violet-300 hover:text-violet-200"
              >
                Add your first session
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#232333] text-xs font-medium text-[#6E6E88]">
                    <th className="pb-2.5 pr-4 font-medium">Subject</th>
                    <th className="pb-2.5 pr-4 font-medium">Date</th>
                    <th className="pb-2.5 pr-4 font-medium text-right">Duration</th>
                    <th className="pb-2.5 font-medium text-right">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C1C29]">
                  {recentSessions.map((session) => (
                    <tr
                      key={session.id}
                      onClick={() => onNavigate('history')}
                      className="cursor-pointer transition-colors hover:bg-[#171722]"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-medium text-[#F1F1F5]">
                          {session.subject}
                        </div>
                        {session.notes && (
                          <div className="mt-0.5 max-w-[260px] truncate text-xs text-[#6E6E88]">
                            {session.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#9898B0] tabular-nums whitespace-nowrap">
                        {formatShortDate(session.date)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs font-medium text-[#E2E2EE] tabular-nums whitespace-nowrap">
                        {formatDurationCompact(session.durationMinutes)}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <ConfidenceIndicator rating={session.confidence} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
