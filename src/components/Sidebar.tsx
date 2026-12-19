import {
  BarChart3,
  Clock,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { PageId } from '../types';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  weeklyHours: number;
  weeklyGoalHours: number;
  studentName: string;
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'log', label: 'Log Study Session', icon: PlusCircle },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'history', label: 'Study History', icon: Clock },
  { id: 'goals', label: 'Weekly Goals', icon: Target },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  weeklyHours,
  weeklyGoalHours,
  studentName,
}: SidebarProps) {
  const goalPct =
    weeklyGoalHours > 0
      ? Math.min(100, Math.round((weeklyHours / weeklyGoalHours) * 100))
      : 0;

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#232333] bg-[#0F0F16] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center justify-between px-6">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white shadow-sm shadow-violet-950/60">
              <Zap className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              StudySprint
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9898B0] hover:bg-[#1E1E2C] hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  isActive
                    ? 'bg-violet-600/15 text-[#E9D5FF]'
                    : 'text-[#9898B0] hover:bg-[#1A1A26] hover:text-[#F1F1F5]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive
                      ? 'text-violet-400'
                      : 'text-[#6E6E88] group-hover:text-[#B4B4CC]'
                  }`}
                  strokeWidth={isActive ? 2.2 : 1.85}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quiet weekly progress footer */}
        <div className="shrink-0 border-t border-[#232333] p-4">
          <button
            type="button"
            onClick={() => handleSelect('goals')}
            className="w-full rounded-lg bg-[#151520] p-3.5 text-left transition-colors hover:bg-[#1B1B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-[#9898B0]">Weekly Goal</span>
              <span className="font-mono text-xs font-medium text-violet-300 tabular-nums">
                {goalPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#242436]">
              <div
                className="h-full rounded-full bg-violet-500 transition-all duration-300 ease-out"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[#6E6E88]">
              <span className="font-mono tabular-nums">
                {weeklyHours.toFixed(1)} / {weeklyGoalHours}h
              </span>
              <span className="truncate max-w-[90px]">{studentName}</span>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
}
