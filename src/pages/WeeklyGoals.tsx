import { useMemo, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import CircularProgress from '../components/CircularProgress';
import { PageId, StudySession, StudySettings } from '../types';
import {
  computeDailyActivity,
  computeSubjectStats,
  computeWeeklyHistory,
  filterSessionsByDays,
} from '../utils/analytics';

interface WeeklyGoalsProps {
  sessions: StudySession[];
  settings: StudySettings;
  onUpdateGoal: (hours: number) => void;
  onNavigate: (page: PageId) => void;
  onNotify: (msg: string) => void;
}

const GOAL_PRESETS = [10, 15, 20, 25, 30, 40];

export default function WeeklyGoals({
  sessions,
  settings,
  onUpdateGoal,
  onNavigate,
  onNotify,
}: WeeklyGoalsProps) {
  const [draftGoal, setDraftGoal] = useState<string>(
    String(settings.weeklyGoalHours)
  );
  const [error, setError] = useState('');

  const last7 = useMemo(() => filterSessionsByDays(sessions, 7), [sessions]);
  const totalMinutes7 = last7.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalHours7 = totalMinutes7 / 60;
  const remainingHours = Math.max(0, settings.weeklyGoalHours - totalHours7);
  const extraHours = Math.max(0, totalHours7 - settings.weeklyGoalHours);
  const goalPct =
    settings.weeklyGoalHours > 0
      ? Math.round((totalHours7 / settings.weeklyGoalHours) * 100)
      : 0;
  const dailyPace = settings.weeklyGoalHours / 7;

  const dailyData = useMemo(() => computeDailyActivity(sessions, 7), [sessions]);
  const subjectStats = useMemo(
    () =>
      computeSubjectStats(last7, sessions, settings).filter(
        (s) => s.sessionCount > 0
      ),
    [last7, sessions, settings]
  );
  const weeklyHistory = useMemo(
    () => computeWeeklyHistory(sessions, settings.weeklyGoalHours),
    [sessions, settings.weeklyGoalHours]
  );

  const applyGoal = (nextHours: number) => {
    if (!Number.isFinite(nextHours) || nextHours < 1 || nextHours > 80) {
      setError('Weekly target must be between 1 and 80 hours.');
      return;
    }
    const rounded = Math.round(nextHours * 2) / 2;
    setError('');
    setDraftGoal(String(rounded));
    onUpdateGoal(rounded);
    onNotify(`Weekly goal updated to ${rounded} hours.`);
  };

  return (
    <div className="space-y-6 view-enter">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
            Weekly Goals
          </h1>
          <p className="mt-1 text-sm text-[#9898B0]">
            Set your 7-day study target and track how close you are to reaching it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('log')}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Log Session
        </button>
      </div>

      {/* Hero Split: Large Circular Progress + Goal Editor */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        <section className="flex flex-col items-center justify-center gap-6 rounded-xl border border-[#232333] bg-[#12121A] p-7 sm:flex-row sm:justify-around lg:col-span-7">
          <CircularProgress
            percent={goalPct}
            size={208}
            strokeWidth={14}
            primaryText={`${goalPct}%`}
            secondaryText={`${totalHours7.toFixed(1)} / ${settings.weeklyGoalHours}h`}
          />

          <div className="max-w-xs space-y-4 text-center sm:text-left">
            <div>
              {goalPct >= 100 ? (
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Weekly target completed
                </div>
              ) : (
                <div className="text-xs font-medium text-violet-300">
                  Active 7-day rolling target
                </div>
              )}
              <div className="mt-1 font-mono text-3xl font-semibold text-white tabular-nums">
                {goalPct >= 100
                  ? `+${extraHours.toFixed(1)} hrs`
                  : `${remainingHours.toFixed(1)} hrs`}
              </div>
              <p className="mt-1 text-sm text-[#9898B0]">
                {goalPct >= 100
                  ? 'ahead of your weekly target this period.'
                  : 'remaining to reach your weekly goal.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-[#232333] pt-4 text-left">
              <div>
                <div className="text-xs text-[#6E6E88]">Daily pace</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
                  {dailyPace.toFixed(1)} hrs/day
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6E6E88]">Logged sessions</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
                  {last7.length}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Target Editor */}
        <section className="flex flex-col justify-between rounded-xl border border-[#232333] bg-[#12121A] p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-semibold text-white">
              Set Weekly Target
            </h2>
            <p className="mt-1 text-xs text-[#9898B0]">
              Adjust your target hours below. Charts and alerts update automatically.
            </p>

            <div className="mt-6">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="weekly-goal-slider"
                  className="text-sm font-medium text-[#E2E2EE]"
                >
                  Target hours
                </label>
                <span className="font-mono text-lg font-semibold text-violet-300 tabular-nums">
                  {draftGoal || settings.weeklyGoalHours}h
                </span>
              </div>

              <input
                id="weekly-goal-slider"
                type="range"
                min={1}
                max={60}
                step={1}
                value={Math.min(60, Math.max(1, Number(draftGoal) || settings.weeklyGoalHours))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraftGoal(String(val));
                  setError('');
                  onUpdateGoal(val);
                }}
                className="sprint-slider mt-3 w-full"
              />

              <div className="mt-1.5 flex justify-between font-mono text-[11px] text-[#6E6E88] tabular-nums">
                <span>1h</span>
                <span>30h</span>
                <span>60h</span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyGoal(Number(draftGoal));
              }}
              className="mt-5 flex items-start gap-2.5"
            >
              <div className="flex-1">
                <input
                  type="number"
                  min={1}
                  max={80}
                  step={0.5}
                  value={draftGoal}
                  onChange={(e) => {
                    setDraftGoal(e.target.value);
                    if (error) setError('');
                  }}
                  aria-label="Custom weekly study goal in hours"
                  className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3.5 py-2 font-mono text-sm text-white tabular-nums focus:border-violet-500 focus:outline-none"
                />
                {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
              >
                Update Goal
              </button>
            </form>
          </div>

          <div className="mt-5 border-t border-[#232333] pt-4">
            <div className="mb-2 text-xs text-[#6E6E88]">Quick presets</div>
            <div className="flex flex-wrap gap-1.5">
              {GOAL_PRESETS.map((preset) => {
                const active = settings.weeklyGoalHours === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyGoal(preset)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                      active
                        ? 'border-violet-500/70 bg-violet-600/20 text-violet-200'
                        : 'border-[#232333] bg-[#0E0E15] text-[#9898B0] hover:border-[#34344C] hover:text-white'
                    }`}
                  >
                    {preset}h
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Split: Daily Progress Bar Chart + Subject Contribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5 lg:col-span-7">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-white">
              Last 7 Days vs. Daily Pace
            </h2>
            <p className="mt-0.5 text-xs text-[#9898B0]">
              Dashed line marks your {dailyPace.toFixed(1)}h daily target
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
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
                  formatter={(value) => [`${Number(value).toFixed(2)} hrs`, 'Studied']}
                />
                <ReferenceLine
                  y={dailyPace}
                  stroke="#A78BFA"
                  strokeDasharray="4 4"
                />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]} maxBarSize={42}>
                  {dailyData.map((d) => (
                    <Cell
                      key={d.date}
                      fill={d.hours >= dailyPace ? '#34D399' : '#7C3AED'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-white">
            4-Week Goal Consistency
          </h2>
          <p className="mt-0.5 text-xs text-[#9898B0]">
            Rolling 7-day totals compared to your current {settings.weeklyGoalHours}h target
          </p>

          <div className="mt-5 space-y-4">
            {weeklyHistory.map((week) => (
              <div key={week.label}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium text-[#F1F1F5]">{week.label}</span>
                    <span className="ml-2 font-mono text-[11px] text-[#6E6E88]">
                      {week.range}
                    </span>
                  </div>
                  <span className="font-mono font-medium text-[#E2E2EE] tabular-nums">
                    {week.hours.toFixed(1)}h · {week.percent}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#232333]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      week.percent >= 100 ? 'bg-emerald-400' : 'bg-violet-500'
                    }`}
                    style={{ width: `${week.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {subjectStats.length > 0 && (
            <div className="mt-6 border-t border-[#232333] pt-4">
              <div className="mb-3 text-xs font-medium text-[#9898B0]">
                Contribution this week
              </div>
              <div className="space-y-2.5">
                {subjectStats.slice(0, 4).map((s) => (
                  <div key={s.subject} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate text-[#E2E2EE]">{s.subject}</span>
                    </div>
                    <span className="font-mono text-[#9898B0] tabular-nums shrink-0">
                      {s.totalHours.toFixed(1)}h ({s.sharePercent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
