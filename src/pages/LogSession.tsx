import { useCallback, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import ConfidenceIndicator from '../components/ConfidenceIndicator';
import SessionForm, { SessionFormValues } from '../components/SessionForm';
import { PageId, StudySession, StudySettings } from '../types';
import {
  formatDurationCompact,
  formatFullDate,
  getLocalDateString,
} from '../utils/dateUtils';

interface LogSessionProps {
  sessions: StudySession[];
  settings: StudySettings;
  prefillSubject?: string;
  onAddSession: (values: SessionFormValues) => void;
  onNavigate: (page: PageId) => void;
}

export default function LogSession({
  sessions,
  settings,
  prefillSubject,
  onAddSession,
  onNavigate,
}: LogSessionProps) {
  const [preview, setPreview] = useState<SessionFormValues>({
    date: getLocalDateString(),
    subject: prefillSubject || settings.subjects[0] || '',
    durationMinutes: settings.defaultDurationMinutes,
    confidence: 3,
    notes: '',
  });
  const [lastSaved, setLastSaved] = useState<SessionFormValues | null>(null);

  const handlePreviewChange = useCallback((values: SessionFormValues) => {
    setPreview(values);
  }, []);

  const today = getLocalDateString();
  const todaySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date === today)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [sessions, today]
  );

  const todayMinutes = todaySessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  const handleSubmit = (values: SessionFormValues) => {
    onAddSession(values);
    setLastSaved(values);
  };

  return (
    <div className="space-y-6 view-enter">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
          Log Study Session
        </h1>
        <p className="mt-1 text-sm text-[#9898B0]">
          Record your focus time and confidence to update charts, goals, and smart alerts immediately.
        </p>
      </div>

      {lastSaved && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Saved <strong className="font-semibold">{formatDurationCompact(lastSaved.durationMinutes)}</strong> of{' '}
              <strong className="font-semibold">{lastSaved.subject}</strong> (confidence {lastSaved.confidence}/5).
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap"
            >
              View Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[#C4C4D8] hover:text-white whitespace-nowrap"
            >
              Study History
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Main Form Card */}
        <section className="rounded-xl border border-[#232333] bg-[#12121A] p-6 lg:col-span-7">
          <h2 className="mb-5 text-base font-semibold text-white">
            Session Details
          </h2>
          <SessionForm
            subjects={settings.subjects}
            initialValues={
              prefillSubject ? { subject: prefillSubject } : undefined
            }
            defaultDurationMinutes={settings.defaultDurationMinutes}
            submitLabel="Add Session"
            onSubmit={handleSubmit}
            onValuesChange={handlePreviewChange}
            resetOnSubmit
          />
        </section>

        {/* Right column: Preview + Today's Logged */}
        <div className="space-y-5 lg:col-span-5">
          {/* Live Summary Preview */}
          <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
            <h2 className="text-sm font-semibold text-white">Session Summary</h2>
            <dl className="mt-4 divide-y divide-[#1E1E2C] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9898B0]">Subject</dt>
                <dd className="font-medium text-white text-right truncate max-w-[180px]">
                  {preview.subject || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9898B0]">Date</dt>
                <dd className="font-mono text-xs text-[#E2E2EE] tabular-nums">
                  {preview.date ? formatFullDate(preview.date) : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9898B0]">Duration</dt>
                <dd className="font-mono font-medium text-violet-300 tabular-nums">
                  {preview.durationMinutes > 0
                    ? `${preview.durationMinutes} min (${(
                        preview.durationMinutes / 60
                      ).toFixed(1)}h)`
                    : '0 min'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9898B0]">Confidence</dt>
                <dd>
                  <ConfidenceIndicator rating={preview.confidence} showLabel />
                </dd>
              </div>
            </dl>
          </section>

          {/* Today's Sessions */}
          <section className="rounded-xl border border-[#232333] bg-[#12121A] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Logged Today</h2>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-[#9898B0] tabular-nums">
                <Clock className="h-3.5 w-3.5 text-violet-400" />
                {formatDurationCompact(todayMinutes)}
              </span>
            </div>

            {todaySessions.length === 0 ? (
              <p className="mt-4 text-xs leading-relaxed text-[#6E6E88]">
                Nothing logged for today yet. Add a session to start building today&apos;s total.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E1E2C]">
                {todaySessions.map((session) => (
                  <li key={session.id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[#F1F1F5] truncate">
                        {session.subject}
                      </span>
                      <span className="font-mono text-xs text-violet-300 tabular-nums shrink-0">
                        {formatDurationCompact(session.durationMinutes)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-xs text-[#6E6E88] truncate">
                        {session.notes || 'No notes'}
                      </span>
                      <ConfidenceIndicator rating={session.confidence} compact />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
