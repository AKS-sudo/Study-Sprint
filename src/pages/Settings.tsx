import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { StudySession, StudySettings } from '../types';
import {
  exportBackupToJSON,
  exportSessionsToCSV,
} from '../utils/exportUtils';

interface SettingsProps {
  sessions: StudySession[];
  settings: StudySettings;
  onUpdateSettings: (partial: Partial<StudySettings>) => void;
  onAddSubject: (name: string) => boolean;
  onRemoveSubject: (name: string) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onImportBackup: (data: {
    sessions: StudySession[];
    settings?: Partial<StudySettings>;
  }) => number;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

export default function Settings({
  sessions,
  settings,
  onUpdateSettings,
  onAddSubject,
  onRemoveSubject,
  onResetSampleData,
  onClearAllData,
  onImportBackup,
  onNotify,
}: SettingsProps) {
  const [name, setName] = useState(settings.studentName);
  const [threshold, setThreshold] = useState(
    String(settings.reminderDaysThreshold)
  );
  const [defaultDuration, setDefaultDuration] = useState(
    String(settings.defaultDurationMinutes)
  );
  const [newSubject, setNewSubject] = useState('');
  const [subjectError, setSubjectError] = useState('');

  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(settings.studentName);
    setThreshold(String(settings.reminderDaysThreshold));
    setDefaultDuration(String(settings.defaultDurationMinutes));
  }, [
    settings.studentName,
    settings.reminderDaysThreshold,
    settings.defaultDurationMinutes,
  ]);

  const handleSavePreferences = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Student';
    const cleanThreshold = Math.max(1, Math.min(14, Number(threshold) || 3));
    const cleanDuration = Math.max(
      10,
      Math.min(240, Number(defaultDuration) || 60)
    );

    setName(cleanName);
    setThreshold(String(cleanThreshold));
    setDefaultDuration(String(cleanDuration));

    onUpdateSettings({
      studentName: cleanName,
      reminderDaysThreshold: cleanThreshold,
      defaultDurationMinutes: cleanDuration,
    });
    onNotify('Preferences saved.');
  };

  const handleAddSubjectSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newSubject.trim();
    if (!trimmed) {
      setSubjectError('Enter a subject name.');
      return;
    }
    if (trimmed.length > 50) {
      setSubjectError('Keep subject name under 50 characters.');
      return;
    }
    if (
      settings.subjects.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      setSubjectError('That subject is already in your list.');
      return;
    }
    onAddSubject(trimmed);
    setNewSubject('');
    setSubjectError('');
    onNotify(`Added "${trimmed}" to subjects.`);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const count = onImportBackup(parsed);
      onNotify(`Imported ${count} study sessions from backup.`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to parse backup JSON file.';
      onNotify(message, 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 view-enter max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#9898B0]">
          Customize your planner preferences, subject list, and local browser data.
        </p>
      </div>

      {/* General Preferences */}
      <section className="rounded-xl border border-[#232333] bg-[#12121A] p-6">
        <h2 className="text-base font-semibold text-white">
          Planner Preferences
        </h2>
        <p className="mt-0.5 text-xs text-[#9898B0]">
          Used to personalize your dashboard greeting and smart alert sensitivity.
        </p>

        <form onSubmit={handleSavePreferences} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="pref-name"
                className="mb-1.5 block text-sm font-medium text-[#E2E2EE]"
              >
                Display name
              </label>
              <input
                id="pref-name"
                type="text"
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pref-threshold"
                className="mb-1.5 block text-sm font-medium text-[#E2E2EE]"
              >
                Neglected alert (days)
              </label>
              <input
                id="pref-threshold"
                type="number"
                min={1}
                max={14}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3.5 py-2.5 font-mono text-sm text-white tabular-nums focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pref-duration"
                className="mb-1.5 block text-sm font-medium text-[#E2E2EE]"
              >
                Default duration (min)
              </label>
              <input
                id="pref-duration"
                type="number"
                min={10}
                max={240}
                step={5}
                value={defaultDuration}
                onChange={(e) => setDefaultDuration(e.target.value)}
                className="w-full rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3.5 py-2.5 font-mono text-sm text-white tabular-nums focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-violet-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </section>

      {/* Subject Manager */}
      <section className="rounded-xl border border-[#232333] bg-[#12121A] p-6">
        <h2 className="text-base font-semibold text-white">Subjects</h2>
        <p className="mt-0.5 text-xs text-[#9898B0]">
          Manage the subject options shown when logging new study sessions. Removing a subject keeps its past sessions intact.
        </p>

        <form
          onSubmit={handleAddSubjectSubmit}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={newSubject}
            onChange={(e) => {
              setNewSubject(e.target.value);
              if (subjectError) setSubjectError('');
            }}
            placeholder="Add a new subject (e.g., Microeconomics)"
            aria-label="New subject name"
            className="flex-1 rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white placeholder-[#5B5B73] focus:border-violet-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#232336] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-600 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
        </form>
        {subjectError && (
          <p className="mt-1.5 text-xs text-rose-400">{subjectError}</p>
        )}

        <ul className="mt-5 divide-y divide-[#1D1D2B] border-t border-[#232333]">
          {settings.subjects.map((subject) => {
            const count = sessions.filter((s) => s.subject === subject).length;
            return (
              <li
                key={subject}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <div className="min-w-0">
                  <span className="text-sm font-medium text-[#F1F1F5]">
                    {subject}
                  </span>
                  <span className="ml-2.5 font-mono text-xs text-[#6E6E88] tabular-nums">
                    {count} {count === 1 ? 'session' : 'sessions'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveSubject(subject);
                    onNotify(`Removed "${subject}" from quick list.`, 'info');
                  }}
                  disabled={settings.subjects.length <= 1}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E6E88] transition-colors hover:bg-rose-500/15 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label={`Remove ${subject}`}
                  title={
                    settings.subjects.length <= 1
                      ? 'Keep at least one subject'
                      : `Remove ${subject}`
                  }
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Data Management */}
      <section className="rounded-xl border border-[#232333] bg-[#12121A] p-6">
        <h2 className="text-base font-semibold text-white">Data Management</h2>
        <p className="mt-0.5 text-xs text-[#9898B0]">
          All StudySprint data is stored locally in your browser using LocalStorage ({sessions.length} saved sessions).
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              exportBackupToJSON(sessions, settings);
              onNotify('Downloaded JSON backup.');
            }}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#2A2A3D] bg-[#151520] px-4 py-2 text-xs font-medium text-[#E2E2EE] transition-colors hover:bg-[#1E1E2C] whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-violet-400" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => {
              exportSessionsToCSV(sessions);
              onNotify('Downloaded sessions CSV.');
            }}
            disabled={sessions.length === 0}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#2A2A3D] bg-[#151520] px-4 py-2 text-xs font-medium text-[#E2E2EE] transition-colors hover:bg-[#1E1E2C] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#2A2A3D] bg-[#151520] px-4 py-2 text-xs font-medium text-[#E2E2EE] transition-colors hover:bg-[#1E1E2C] whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-sky-400" />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-[#232333] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-medium text-white">
              Reset demo data
            </div>
            <p className="mt-0.5 text-xs text-[#8888A4]">
              Restore realistic sample sessions or wipe all recorded history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#2E2E44] bg-[#181824] px-4 py-2 text-xs font-medium text-[#E2E2EE] transition-colors hover:bg-[#232336] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Sample Data
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Data
            </button>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmReset}
        title="Reset to sample data?"
        description="Your current study sessions and preferences will be replaced with fresh demo data tailored for StudySprint."
        confirmLabel="Reset Data"
        variant="primary"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetSampleData();
          onNotify('Restored sample study data.');
        }}
      />

      <ConfirmModal
        open={confirmClear}
        title="Clear all study sessions?"
        description="This permanently removes every logged study session from your browser. Your subject list and goal settings will remain."
        confirmLabel="Clear Everything"
        variant="danger"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          onClearAllData();
          onNotify('All study sessions cleared.', 'info');
        }}
      />
    </div>
  );
}
