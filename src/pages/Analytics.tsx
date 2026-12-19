import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ConfidenceIndicator, {
  getConfidenceColor,
} from '../components/ConfidenceIndicator';
import { PageId, StudySession, StudySettings } from '../types';
import {
  computeSubjectStats,
  filterSessionsByDays,
  getWeakestSubject,
} from '../utils/analytics';
import {
  formatRelativeDay,
  formatShortDate,
} from '../utils/dateUtils';

interface AnalyticsProps {
  sessions: StudySession[];
  settings: StudySettings;
  onNavigate: (page: PageId, prefillSubject?: string) => void;
}

type RangeOption = 7 | 14 | 30 | 'all';

export default function Analytics({
  sessions,
  settings,
  onNavigate,
}: AnalyticsProps) {
  const [range, setRange] = useState<RangeOption>(30);
  const [trendSubject, setTrendSubject] = useState<string>('ALL');

  const scopedSessions = useMemo(
    () => filterSessionsByDays(sessions, range === 'all' ? null : range),
    [sessions, range]
  );

  const stats = useMemo(
    () => computeSubjectStats(scopedSessions, sessions, settings),
    [scopedSessions, sessions, settings]
  );

  const studiedStats = stats.filter((s) => s.sessionCount > 0);
  const weakest = getWeakestSubject(stats);
  const topSubject = studiedStats[0] || null;
  const neglectedSubjects = stats.filter((s) => s.isNeglected);
  const lowConfidenceSubjects = studiedStats.filter((s) => s.isLowConfidence);
  const totalHours = scopedSessions.reduce((s, r) => s + r.durationMinutes, 0) / 60;

  const trendData = useMemo(() => {
    const relevant =
      trendSubject === 'ALL'
        ? scopedSessions
        : scopedSessions.filter((s) => s.subject === trendSubject);

    const byDate = new Map<string, { sum: number; count: number }>();
    relevant.forEach((s) => {
      const existing = byDate.get(s.date) || { sum: 0, count: 0 };
      byDate.set(s.date, {
        sum: existing.sum + s.confidence,
        count: existing.count + 1,
      });
    });

    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date,
        label: formatShortDate(date),
        confidence: Number((val.sum / val.count).toFixed(2)),
        sessions: val.count,
      }));
  }, [scopedSessions, trendSubject]);

  const timeChartData = studiedStats.map((s) => ({
    subject: s.subject,
    shortName: s.subject.length > 14 ? `${s.subject.slice(0, 12)}…` : s.subject,
    hours: s.totalHours,
    sessions: s.sessionCount,
    confidence: s.avgConfidence,
    color: s.color,
  }));

  const confidenceChartData = [...studiedStats]
    .sort((a, b) => a.avgConfidence - b.avgConfidence)
    .map((s) => ({
      subject: s.subject,
      shortName: s.subject.length > 14 ? `${s.subject.slice(0, 12)}…` : s.subject,
      confidence: s.avgConfidence,
      sessions: s.sessionCount,
      color: getConfidenceColor(s.avgConfidence),
    }));

  return (
    <div className="space-y-6 view-enter">
      {/* Header + Range selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
            Subject Analytics
          </h1>
          <p className="mt-1 text-sm text-[#9898B0]">
            Compare study volume, confidence trends, and neglected subjects across your curriculum.
          </p>
        </div>

        <div className="inline-flex self-start rounded-lg border border-[#232333] bg-[#12121A] p-0.5 sm:self-auto">
          {(
            [
              { id: 7, label: '7 Days' },
              { id: 14, label: '14 Days' },
              { id: 30, label: '30 Days' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((opt) => (
            <button
              key={String(opt.id)}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                range === opt.id
                  ? 'bg-violet-600 text-white'
                  : 'text-[#9898B0] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="text-xs font-medium text-[#9898B0]">Total study time</div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {totalHours.toFixed(1)}
            </span>
            <span className="text-xs text-[#6E6E88]">hours</span>
          </div>
          <p className="mt-1.5 text-xs text-[#6E6E88] tabular-nums">
            {scopedSessions.length} sessions across {studiedStats.length} subjects
          </p>
        </div>

        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="text-xs font-medium text-[#9898B0]">Most studied</div>
          <div className="mt-2.5 truncate text-xl font-semibold text-white">
            {topSubject ? topSubject.subject : '—'}
          </div>
          <p className="mt-1.5 text-xs text-[#6E6E88] tabular-nums">
            {topSubject
              ? `${topSubject.totalHours.toFixed(1)}h · ${topSubject.sharePercent}% of total`
              : 'No data yet'}
          </p>
        </div>

        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="text-xs font-medium text-[#9898B0]">Low confidence</div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-rose-300 tabular-nums">
              {lowConfidenceSubjects.length}
            </span>
            <span className="text-xs text-[#6E6E88]">
              {lowConfidenceSubjects.length === 1 ? 'subject' : 'subjects'} &lt; 3.0
            </span>
          </div>
          <p className="mt-1.5 truncate text-xs text-[#6E6E88]">
            {weakest ? `Lowest: ${weakest.subject} (${weakest.avgConfidence.toFixed(1)})` : 'All subjects steady'}
          </p>
        </div>

        <div className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
          <div className="text-xs font-medium text-[#9898B0]">Neglected subjects</div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-amber-300 tabular-nums">
              {neglectedSubjects.length}
            </span>
            <span className="text-xs text-[#6E6E88] tabular-nums">
              &ge; {settings.reminderDaysThreshold}d gap
            </span>
          </div>
          <p className="mt-1.5 truncate text-xs text-[#6E6E88]">
            {neglectedSubjects.length > 0
              ? neglectedSubjects.map((s) => s.subject).slice(0, 2).join(', ')
              : 'All subjects studied recently'}
          </p>
        </div>
      </div>

      {studiedStats.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2A2A3D] bg-[#12121A] px-6 py-16 text-center">
          <p className="text-base font-medium text-white">
            No study data in this timeframe
          </p>
          <p className="mt-1 text-sm text-[#8888A4]">
            Expand the timeframe or log a study session to view subject breakdowns.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="mt-5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 transition-colors"
          >
            Log Study Session
          </button>
        </div>
      ) : (
        <>
          {/* Charts Split: Study Time per Subject + Confidence per Subject */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-white">
                  Study Time by Subject
                </h2>
                <p className="mt-0.5 text-xs text-[#9898B0]">
                  Total hours logged per subject in selected range
                </p>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={timeChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid
                      stroke="#232333"
                      strokeDasharray="3 3"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
                      tickFormatter={(v) => `${v}h`}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={108}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#D4D4E4', fontSize: 12 }}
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
                      formatter={(value, _name, item) => [
                        `${Number(value).toFixed(1)} hrs (${item?.payload?.sessions ?? 0} sessions)`,
                        item?.payload?.subject ?? 'Subject',
                      ]}
                    />
                    <Bar dataKey="hours" radius={[0, 6, 6, 0]} maxBarSize={26}>
                      {timeChartData.map((entry) => (
                        <Cell key={entry.subject} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-white">
                  Confidence by Subject
                </h2>
                <p className="mt-0.5 text-xs text-[#9898B0]">
                  Subjects below the 3.0 line need targeted review
                </p>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={confidenceChartData}
                    margin={{ top: 10, right: 14, left: -16, bottom: 16 }}
                  >
                    <CartesianGrid
                      stroke="#232333"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortName"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#C4C4D8', fontSize: 11 }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis
                      domain={[0, 5]}
                      ticks={[0, 1, 2, 3, 4, 5]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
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
                      formatter={(value, _name, item) => [
                        `${Number(value).toFixed(1)} / 5.0`,
                        item?.payload?.subject ?? 'Confidence',
                      ]}
                    />
                    <ReferenceLine
                      y={3}
                      stroke="#F59E0B"
                      strokeDasharray="4 4"
                      strokeOpacity={0.8}
                    />
                    <Bar dataKey="confidence" radius={[6, 6, 0, 0]} maxBarSize={38}>
                      {confidenceChartData.map((entry) => (
                        <Cell key={entry.subject} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Confidence Trend Line Chart */}
          <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Confidence Trend Over Time
                </h2>
                <p className="mt-0.5 text-xs text-[#9898B0]">
                  Spot whether your understanding is improving or slipping
                </p>
              </div>
              <select
                value={trendSubject}
                onChange={(e) => setTrendSubject(e.target.value)}
                aria-label="Filter confidence trend by subject"
                className="self-start rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3 py-1.5 text-xs text-white focus:border-violet-500 focus:outline-none sm:self-auto"
              >
                <option value="ALL" className="bg-[#12121A]">
                  All subjects (daily avg)
                </option>
                {stats.map((s) => (
                  <option key={s.subject} value={s.subject} className="bg-[#12121A]">
                    {s.subject}
                  </option>
                ))}
              </select>
            </div>

            <div className="h-[230px] w-full">
              {trendData.length < 2 ? (
                <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[#2A2A3D] text-xs text-[#8888A4]">
                  Log at least two days of sessions for this subject to plot a trend line.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={trendData}
                    margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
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
                    />
                    <YAxis
                      domain={[1, 5]}
                      ticks={[1, 2, 3, 4, 5]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#8888A4', fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#161622',
                        borderColor: '#2E2E44',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#F1F1F5',
                      }}
                      formatter={(value) => [`${Number(value).toFixed(1)} / 5`, 'Confidence']}
                    />
                    <ReferenceLine
                      y={3}
                      stroke="#525270"
                      strokeDasharray="3 3"
                    />
                    <Line
                      type="monotone"
                      dataKey="confidence"
                      stroke="#A78BFA"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#8B5CF6', stroke: '#12121A', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#C4B5FD', stroke: '#12121A', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          {/* Subject Health Breakdown Table */}
          <section className="rounded-xl border border-[#232333] bg-[#12121A] overflow-hidden">
            <div className="border-b border-[#232333] px-5 py-4">
              <h2 className="text-base font-semibold text-white">
                Subject Health Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-[#9898B0]">
                Prioritize subjects flagged as low confidence, declining, or neglected
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#232333] bg-[#151520] text-xs font-medium text-[#8888A4]">
                    <th className="py-3 pl-5 pr-4 font-medium">Subject</th>
                    <th className="py-3 pr-4 font-medium text-right">Time</th>
                    <th className="py-3 pr-4 font-medium text-right">Sessions</th>
                    <th className="py-3 pr-4 font-medium">Confidence</th>
                    <th className="py-3 pr-4 font-medium">Last Studied</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pl-2 pr-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1D2B]">
                  {stats.map((row) => {
                    const statusLabel = row.isLowConfidence
                      ? 'Low confidence'
                      : row.trend === 'down'
                      ? 'Declining'
                      : row.isNeglected
                      ? 'Neglected'
                      : row.sessionCount === 0
                      ? 'Not started'
                      : row.avgConfidence >= 4
                      ? 'Strong'
                      : 'Steady';

                    const statusClass =
                      row.isLowConfidence || row.trend === 'down'
                        ? 'text-rose-300'
                        : row.isNeglected
                        ? 'text-amber-300'
                        : row.sessionCount === 0
                        ? 'text-[#6E6E88]'
                        : row.avgConfidence >= 4
                        ? 'text-emerald-300'
                        : 'text-[#C4C4D8]';

                    return (
                      <tr
                        key={row.subject}
                        className="transition-colors hover:bg-[#171722]"
                      >
                        <td className="py-3.5 pl-5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: row.color }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-white">
                              {row.subject}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono text-xs text-[#E2E2EE] tabular-nums">
                          {row.totalHours.toFixed(1)}h
                          <span className="ml-1.5 text-[#6E6E88]">
                            ({row.sharePercent}%)
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono text-xs text-[#A8A8C0] tabular-nums">
                          {row.sessionCount}
                        </td>
                        <td className="py-3.5 pr-4">
                          {row.sessionCount > 0 ? (
                            <div className="inline-flex items-center gap-2">
                              <ConfidenceIndicator rating={row.avgConfidence} compact />
                              {row.trend === 'down' && (
                                <TrendingDown
                                  className="h-3.5 w-3.5 text-rose-400"
                                  aria-label="Confidence declining"
                                />
                              )}
                              {row.trend === 'up' && (
                                <TrendingUp
                                  className="h-3.5 w-3.5 text-emerald-400"
                                  aria-label="Confidence improving"
                                />
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[#6E6E88]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#A8A8C0] tabular-nums whitespace-nowrap">
                          {formatRelativeDay(row.daysSinceLastStudy)}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusClass}`}
                          >
                            {(row.isLowConfidence || row.trend === 'down') && (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            )}
                            {row.isNeglected && !row.isLowConfidence && row.trend !== 'down' && (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-3.5 pl-2 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() => onNavigate('log', row.subject)}
                            className="rounded-md px-2.5 py-1 text-xs font-medium text-violet-300 transition-colors hover:bg-violet-600/20 hover:text-violet-100 whitespace-nowrap"
                          >
                            Log session
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
