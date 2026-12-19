import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ToastBanner, { ToastMessage } from './components/ToastBanner';
import { useStudyData } from './hooks/useStudyData';
import Analytics from './pages/Analytics';
import Dashboard from './pages/Dashboard';
import LogSession from './pages/LogSession';
import Settings from './pages/Settings';
import StudyHistory from './pages/StudyHistory';
import WeeklyGoals from './pages/WeeklyGoals';
import { PageId } from './types';
import { filterSessionsByDays } from './utils/analytics';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  log: 'Log Study Session',
  analytics: 'Analytics',
  history: 'Study History',
  goals: 'Weekly Goals',
  settings: 'Settings',
};

export default function App() {
  const {
    sessions,
    settings,
    addSession,
    updateSession,
    deleteSession,
    updateSettings,
    addSubject,
    removeSubject,
    resetToSampleData,
    clearAllData,
    importBackup,
  } = useStudyData();

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [prefillSubject, setPrefillSubject] = useState<string | undefined>(
    undefined
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback(
    (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleNavigate = useCallback(
    (page: PageId, subject?: string) => {
      setPrefillSubject(subject);
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const weeklyHours = useMemo(() => {
    const last7 = filterSessionsByDays(sessions, 7);
    return last7.reduce((sum, s) => sum + s.durationMinutes, 0) / 60;
  }, [sessions]);

  return (
    <div className="flex min-h-screen bg-[#0B0B10] text-[#F1F1F5]">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => handleNavigate(page)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        weeklyHours={weeklyHours}
        weeklyGoalHours={settings.weeklyGoalHours}
        studentName={settings.studentName}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#232333] bg-[#0B0B10]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#9898B0] hover:bg-[#1A1A26] hover:text-white lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden text-[#6E6E88] sm:inline whitespace-nowrap">
                StudySprint
              </span>
              <span className="hidden text-[#3E3E58] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-medium text-[#F1F1F5]">
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activePage !== 'log' && (
              <button
                type="button"
                onClick={() => handleNavigate('log')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <Plus className="h-4 w-4" />
                <span>Log Session</span>
              </button>
            )}
          </div>
        </header>

        {/* Main workspace viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">
            {activePage === 'dashboard' && (
              <Dashboard
                sessions={sessions}
                settings={settings}
                onNavigate={handleNavigate}
              />
            )}

            {activePage === 'log' && (
              <LogSession
                sessions={sessions}
                settings={settings}
                prefillSubject={prefillSubject}
                onAddSession={(values) => {
                  addSession(values);
                  notify(`Added ${values.subject} study session.`);
                }}
                onNavigate={(page) => handleNavigate(page)}
              />
            )}

            {activePage === 'analytics' && (
              <Analytics
                sessions={sessions}
                settings={settings}
                onNavigate={handleNavigate}
              />
            )}

            {activePage === 'history' && (
              <StudyHistory
                sessions={sessions}
                settings={settings}
                onUpdateSession={updateSession}
                onDeleteSession={deleteSession}
                onNavigate={(page) => handleNavigate(page)}
                onNotify={notify}
              />
            )}

            {activePage === 'goals' && (
              <WeeklyGoals
                sessions={sessions}
                settings={settings}
                onUpdateGoal={(hours) =>
                  updateSettings({ weeklyGoalHours: hours })
                }
                onNavigate={(page) => handleNavigate(page)}
                onNotify={notify}
              />
            )}

            {activePage === 'settings' && (
              <Settings
                sessions={sessions}
                settings={settings}
                onUpdateSettings={updateSettings}
                onAddSubject={addSubject}
                onRemoveSubject={removeSubject}
                onResetSampleData={resetToSampleData}
                onClearAllData={clearAllData}
                onImportBackup={importBackup}
                onNotify={notify}
              />
            )}
          </div>
        </main>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
