import { X } from 'lucide-react';
import { useEffect } from 'react';
import { StudySession } from '../types';
import SessionForm, { SessionFormValues } from './SessionForm';

interface EditSessionModalProps {
  session: StudySession | null;
  subjects: string[];
  onClose: () => void;
  onSave: (id: string, values: SessionFormValues) => void;
}

export default function EditSessionModal({
  session,
  subjects,
  onClose,
  onSave,
}: EditSessionModalProps) {
  useEffect(() => {
    if (!session) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, onClose]);

  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[#2A2A3D] bg-[#12121A] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#232333] pb-4">
          <div>
            <h2
              id="edit-session-title"
              className="text-lg font-semibold text-white"
            >
              Edit Study Session
            </h2>
            <p className="mt-0.5 text-xs text-[#9898B0]">
              Update session details to keep charts and alerts accurate.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9898B0] hover:bg-[#1E1E2C] hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <SessionForm
          subjects={subjects}
          initialValues={{
            date: session.date,
            subject: session.subject,
            durationMinutes: session.durationMinutes,
            confidence: session.confidence,
            notes: session.notes,
          }}
          submitLabel="Save Changes"
          onCancel={onClose}
          onSubmit={(values) => {
            onSave(session.id, values);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
