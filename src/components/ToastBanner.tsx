import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export default function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const isError = toast.tone === 'error';
  const isInfo = toast.tone === 'info';

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl border border-[#2E2E44] bg-[#161622] px-4 py-3 text-sm text-white shadow-xl view-enter"
      role="status"
      aria-live="polite"
    >
      {isError ? (
        <Info className="h-4 w-4 shrink-0 text-rose-400" />
      ) : isInfo ? (
        <Info className="h-4 w-4 shrink-0 text-violet-400" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
      )}
      <span className="flex-1 leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="text-[#6E6E88] hover:text-white"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
