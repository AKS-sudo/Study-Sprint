import { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import ConfidenceIndicator from '../components/ConfidenceIndicator';
import ConfirmModal from '../components/ConfirmModal';
import EditSessionModal from '../components/EditSessionModal';
import { SessionFormValues } from '../components/SessionForm';
import { PageId, StudySession, StudySettings } from '../types';
import { getAllKnownSubjects } from '../utils/analytics';
import {
  formatDurationCompact,
  formatShortDate,
} from '../utils/dateUtils';
import { exportSessionsToCSV } from '../utils/exportUtils';

interface StudyHistoryProps {
  sessions: StudySession[];
  settings: StudySettings;
  onUpdateSession: (id: string, values: SessionFormValues) => void;
  onDeleteSession: (id: string) => void;
  onNavigate: (page: PageId) => void;
  onNotify: (msg: string) => void;
}

type SortOption =
  | 'date-desc'
  | 'date-asc'
  | 'duration-desc'
  | 'confidence-asc'
  | 'confidence-desc';

export default function StudyHistory({
  sessions,
  settings,
  onUpdateSession,
  onDeleteSession,
  onNavigate,
  onNotify,
}: StudyHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [confidenceFilter, setConfidenceFilter] = useState<'ALL' | 'LOW' | 'HIGH'>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [deletingSession, setDeletingSession] = useState<StudySession | null>(null);

  const allSubjects = useMemo(
    () => getAllKnownSubjects(sessions, settings.subjects).sort(),
    [sessions, settings.subjects]
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions
      .filter((session) => {
        if (subjectFilter !== 'ALL' && session.subject !== subjectFilter) {
          return false;
        }
        if (dateFrom && session.date < dateFrom) return false;
        if (dateTo && session.date > dateTo) return false;
        if (confidenceFilter === 'LOW' && session.confidence >= 3) return false;
        if (confidenceFilter === 'HIGH' && session.confidence < 4) return false;
        if (q) {
          const matchSubject = session.subject.toLowerCase().includes(q);
          const matchNotes = session.notes.toLowerCase().includes(q);
          if (!matchSubject && !matchNotes) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date-asc':
            return a.date.localeCompare(b.date);
          case 'duration-desc':
            return b.durationMinutes - a.durationMinutes;
          case 'confidence-asc':
            return a.confidence - b.confidence || b.date.localeCompare(a.date);
          case 'confidence-desc':
            return b.confidence - a.confidence || b.date.localeCompare(a.date);
          case 'date-desc':
          default:
            return (
              b.date.localeCompare(a.date) ||
              b.createdAt.localeCompare(a.createdAt)
            );
        }
      });
  }, [sessions, searchQuery, subjectFilter, dateFrom, dateTo, confidenceFilter, sortBy]);

  const totalFilteredMinutes = filteredSessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    subjectFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    confidenceFilter !== 'ALL';

  const clearFilters = () => {
    setSearchQuery('');
    setSubjectFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setConfidenceFilter('ALL');
  };

  const handleExport = () => {
    if (filteredSessions.length === 0) return;
    exportSessionsToCSV(filteredSessions);
    onNotify(`Exported ${filteredSessions.length} sessions to CSV.`);
  };

  return (
    <div className="space-y-6 view-enter">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
            Study History
          </h1>
          <p className="mt-1 text-sm text-[#9898B0] tabular-nums">
            {filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'} ·{' '}
            {(totalFilteredMinutes / 60).toFixed(1)} hours total
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={filteredSessions.length === 0}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#2A2A3D] bg-[#12121A] px-4 py-2 text-xs font-medium text-[#E2E2EE] transition-colors hover:bg-[#1E1E2C] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Filters Toolbar */}
      <section className="rounded-xl border border-[#232333] bg-[#12121A] p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E88]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject or notes..."
              aria-label="Search study sessions"
              className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] py-2 pl-9 pr-3 text-sm text-white placeholder-[#5B5B73] focus:border-violet-500 focus:outline-none"
            />
          </div>

          {/* Subject Filter */}
          <div className="md:col-span-3">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              <option value="ALL" className="bg-[#12121A]">
                All subjects
              </option>
              {allSubjects.map((subject) => (
                <option key={subject} value={subject} className="bg-[#12121A]">
                  {subject}
                </option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter from date"
              className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          {/* Date To */}
          <div className="md:col-span-3">
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Filter to date"
              className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Confidence Segmented Filter */}
          <div className="inline-flex rounded-lg border border-[#232333] bg-[#0D0D14] p-0.5">
            {(
              [
                { id: 'ALL', label: 'All confidence' },
                { id: 'LOW', label: 'Low (1–2)' },
                { id: 'HIGH', label: 'High (4–5)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setConfidenceFilter(tab.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  confidenceFilter === tab.id
                    ? 'bg-[#232336] text-white'
                    : 'text-[#9898B0] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-violet-200 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort sessions"
              className="rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3 py-1.5 text-xs text-[#E2E2EE] focus:border-violet-500 focus:outline-none"
            >
              <option value="date-desc" className="bg-[#12121A]">
                Sort: Newest first
              </option>
              <option value="date-asc" className="bg-[#12121A]">
                Sort: Oldest first
              </option>
              <option value="duration-desc" className="bg-[#12121A]">
                Sort: Longest first
              </option>
              <option value="confidence-asc" className="bg-[#12121A]">
                Sort: Lowest confidence
              </option>
              <option value="confidence-desc" className="bg-[#12121A]">
                Sort: Highest confidence
              </option>
            </select>
          </div>
        </div>
      </section>

      {/* Results Table */}
      <section className="rounded-xl border border-[#232333] bg-[#12121A] overflow-hidden">
        {filteredSessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-white">
              {sessions.length === 0
                ? 'No study sessions recorded yet'
                : 'No sessions match your current filters'}
            </p>
            <p className="mt-1 text-xs text-[#8888A4]">
              {sessions.length === 0
                ? 'Start logging sessions to build your study timeline.'
                : 'Try broadening your date range, subject, or search term.'}
            </p>
            {sessions.length === 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('log')}
                className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition-colors"
              >
                Log First Session
              </button>
            ) : (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-[#2A2A3D] px-4 py-2 text-xs font-medium text-[#E2E2EE] hover:bg-[#1E1E2C] transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#232333] bg-[#151520] text-xs font-medium text-[#8888A4]">
                  <th className="py-3 pl-5 pr-4 font-medium">Date</th>
                  <th className="py-3 pr-4 font-medium">Subject</th>
                  <th className="py-3 pr-4 font-medium text-right">Duration</th>
                  <th className="py-3 pr-4 font-medium">Confidence</th>
                  <th className="py-3 pr-4 font-medium">Notes</th>
                  <th className="py-3 pl-2 pr-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D1D2B]">
                {filteredSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="transition-colors hover:bg-[#171722]"
                  >
                    <td className="py-3.5 pl-5 pr-4 font-mono text-xs text-[#A8A8C0] tabular-nums whitespace-nowrap">
                      {formatShortDate(session.date)}
                      <div className="text-[11px] text-[#6E6E88]">
                        {session.date}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-white whitespace-nowrap">
                      {session.subject}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs font-medium text-[#E2E2EE] tabular-nums whitespace-nowrap">
                      {formatDurationCompact(session.durationMinutes)}
                      <div className="text-[11px] font-normal text-[#6E6E88]">
                        {session.durationMinutes} min
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <ConfidenceIndicator rating={session.confidence} showLabel compact />
                    </td>
                    <td className="py-3.5 pr-4 max-w-[260px]">
                      <p
                        className={`text-xs leading-relaxed line-clamp-2 ${
                          session.notes ? 'text-[#A8A8C0]' : 'text-[#55556D]'
                        }`}
                      >
                        {session.notes || 'No notes recorded'}
                      </p>
                    </td>
                    <td className="py-3.5 pl-2 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingSession(session)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9898B0] transition-colors hover:bg-[#232336] hover:text-white"
                          aria-label={`Edit ${session.subject} session from ${session.date}`}
                          title="Edit session"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSession(session)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9898B0] transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                          aria-label={`Delete ${session.subject} session from ${session.date}`}
                          title="Delete session"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <EditSessionModal
        session={editingSession}
        subjects={settings.subjects}
        onClose={() => setEditingSession(null)}
        onSave={(id, values) => {
          onUpdateSession(id, values);
          onNotify(`Updated ${values.subject} session.`);
        }}
      />

      <ConfirmModal
        open={Boolean(deletingSession)}
        title="Delete study session?"
        description={
          deletingSession
            ? `This will permanently remove your ${formatDurationCompact(
                deletingSession.durationMinutes
              )} ${deletingSession.subject} session from ${formatShortDate(
                deletingSession.date
              )}. Charts and weekly progress will recalculate automatically.`
            : ''
        }
        confirmLabel="Delete Session"
        variant="danger"
        onCancel={() => setDeletingSession(null)}
        onConfirm={() => {
          if (deletingSession) {
            onDeleteSession(deletingSession.id);
            onNotify(`Deleted ${deletingSession.subject} session.`);
          }
        }}
      />
    </div>
  );
}
