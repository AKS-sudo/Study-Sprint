import { FormEvent, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { CONFIDENCE_LABELS, ConfidenceRating } from '../types';
import { getLocalDateString, getRelativeDateString } from '../utils/dateUtils';

export interface SessionFormValues {
  date: string;
  subject: string;
  durationMinutes: number;
  confidence: ConfidenceRating;
  notes: string;
}

interface SessionFormProps {
  subjects: string[];
  initialValues?: Partial<SessionFormValues>;
  defaultDurationMinutes?: number;
  submitLabel?: string;
  onSubmit: (values: SessionFormValues) => void;
  onCancel?: () => void;
  onValuesChange?: (values: SessionFormValues) => void;
  resetOnSubmit?: boolean;
}

const DURATION_PRESETS = [25, 45, 60, 90, 120];
const CUSTOM_SUBJECT_VALUE = '__custom__';

export default function SessionForm({
  subjects,
  initialValues,
  defaultDurationMinutes = 60,
  submitLabel = 'Add Session',
  onSubmit,
  onCancel,
  onValuesChange,
  resetOnSubmit = false,
}: SessionFormProps) {
  const [date, setDate] = useState(initialValues?.date || getLocalDateString());
  const [subject, setSubject] = useState(
    initialValues?.subject || subjects[0] || ''
  );
  const [customSubject, setCustomSubject] = useState('');
  const [isCustomSubject, setIsCustomSubject] = useState(
    Boolean(initialValues?.subject && !subjects.includes(initialValues.subject))
  );
  const [durationStr, setDurationStr] = useState(
    String(initialValues?.durationMinutes ?? defaultDurationMinutes)
  );
  const [confidence, setConfidence] = useState<ConfidenceRating>(
    initialValues?.confidence || 3
  );
  const [notes, setNotes] = useState(initialValues?.notes || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialValues?.subject) {
      if (subjects.includes(initialValues.subject)) {
        setSubject(initialValues.subject);
        setIsCustomSubject(false);
        setCustomSubject('');
      } else {
        setSubject(CUSTOM_SUBJECT_VALUE);
        setIsCustomSubject(true);
        setCustomSubject(initialValues.subject);
      }
    }
    if (initialValues?.date) setDate(initialValues.date);
    if (initialValues?.durationMinutes)
      setDurationStr(String(initialValues.durationMinutes));
    if (initialValues?.confidence) setConfidence(initialValues.confidence);
    if (initialValues?.notes !== undefined) setNotes(initialValues.notes);
  }, [
    initialValues?.date,
    initialValues?.subject,
    initialValues?.durationMinutes,
    initialValues?.confidence,
    initialValues?.notes,
    subjects,
  ]);

  const effectiveSubject = isCustomSubject ? customSubject.trim() : subject.trim();
  const parsedDuration = Number(durationStr);

  useEffect(() => {
    if (onValuesChange) {
      onValuesChange({
        date,
        subject: effectiveSubject || 'Select subject',
        durationMinutes: Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : 0,
        confidence,
        notes,
      });
    }
  }, [date, effectiveSubject, parsedDuration, confidence, notes, onValuesChange]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const today = getLocalDateString();

    if (!date) {
      nextErrors.date = 'Please select a study date.';
    } else if (date > today) {
      nextErrors.date = 'Study date cannot be in the future.';
    }

    if (!effectiveSubject) {
      nextErrors.subject = isCustomSubject
        ? 'Enter a subject name.'
        : 'Please select a subject.';
    } else if (effectiveSubject.length > 50) {
      nextErrors.subject = 'Subject name must be 50 characters or fewer.';
    }

    if (!durationStr.trim() || !Number.isFinite(parsedDuration)) {
      nextErrors.duration = 'Enter duration in minutes.';
    } else if (parsedDuration < 5) {
      nextErrors.duration = 'Minimum session duration is 5 minutes.';
    } else if (parsedDuration > 720) {
      nextErrors.duration = 'Maximum single session duration is 720 minutes (12 hours).';
    }

    if (confidence < 1 || confidence > 5) {
      nextErrors.confidence = 'Choose a confidence rating from 1 to 5.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      date,
      subject: effectiveSubject,
      durationMinutes: Math.round(parsedDuration),
      confidence,
      notes: notes.trim(),
    });

    if (resetOnSubmit) {
      setNotes('');
      setDurationStr(String(defaultDurationMinutes));
      setConfidence(3);
      setCustomSubject('');
      if (isCustomSubject) {
        setIsCustomSubject(false);
        setSubject(effectiveSubject);
      }
      setErrors({});
    }
  };

  const handleSubjectSelect = (value: string) => {
    if (value === CUSTOM_SUBJECT_VALUE) {
      setIsCustomSubject(true);
      setSubject(CUSTOM_SUBJECT_VALUE);
    } else {
      setIsCustomSubject(false);
      setSubject(value);
      setCustomSubject('');
    }
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Date */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="session-date"
            className="text-sm font-medium text-[#E2E2EE]"
          >
            Date
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDate(getLocalDateString());
                if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
              }}
              className={`rounded-md px-2 py-0.5 text-xs transition-colors whitespace-nowrap ${
                date === getLocalDateString()
                  ? 'bg-violet-600/20 text-violet-300'
                  : 'text-[#9898B0] hover:bg-[#1E1E2C] hover:text-white'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                setDate(getRelativeDateString(1));
                if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
              }}
              className={`rounded-md px-2 py-0.5 text-xs transition-colors whitespace-nowrap ${
                date === getRelativeDateString(1)
                  ? 'bg-violet-600/20 text-violet-300'
                  : 'text-[#9898B0] hover:bg-[#1E1E2C] hover:text-white'
              }`}
            >
              Yesterday
            </button>
          </div>
        </div>
        <input
          id="session-date"
          type="date"
          max={getLocalDateString()}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
          }}
          className={`w-full rounded-lg border bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white font-mono tabular-nums transition-colors focus:border-violet-500 focus:outline-none ${
            errors.date ? 'border-rose-500/80' : 'border-[#2A2A3D]'
          }`}
        />
        {errors.date && (
          <p className="mt-1.5 text-xs text-rose-400">{errors.date}</p>
        )}
      </div>

      {/* Subject */}
      <div>
        <label
          htmlFor="session-subject"
          className="mb-1.5 block text-sm font-medium text-[#E2E2EE]"
        >
          Subject
        </label>
        <select
          id="session-subject"
          value={isCustomSubject ? CUSTOM_SUBJECT_VALUE : subject}
          onChange={(e) => handleSubjectSelect(e.target.value)}
          className={`w-full rounded-lg border bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white transition-colors focus:border-violet-500 focus:outline-none ${
            errors.subject && !isCustomSubject ? 'border-rose-500/80' : 'border-[#2A2A3D]'
          }`}
        >
          {subjects.map((subj) => (
            <option key={subj} value={subj} className="bg-[#12121A] text-white">
              {subj}
            </option>
          ))}
          <option value={CUSTOM_SUBJECT_VALUE} className="bg-[#12121A] text-violet-300">
            + Add new subject...
          </option>
        </select>

        {isCustomSubject && (
          <div className="mt-2.5">
            <input
              type="text"
              placeholder="e.g., Microeconomics, Biology, Statistics"
              value={customSubject}
              onChange={(e) => {
                setCustomSubject(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
              }}
              className={`w-full rounded-lg border bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white placeholder-[#5B5B73] transition-colors focus:border-violet-500 focus:outline-none ${
                errors.subject ? 'border-rose-500/80' : 'border-[#2A2A3D]'
              }`}
              autoFocus
            />
          </div>
        )}
        {errors.subject && (
          <p className="mt-1.5 text-xs text-rose-400">{errors.subject}</p>
        )}
      </div>

      {/* Duration */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="session-duration"
            className="text-sm font-medium text-[#E2E2EE]"
          >
            Duration (minutes)
          </label>
          <span className="font-mono text-xs text-[#9898B0] tabular-nums">
            {Number.isFinite(parsedDuration) && parsedDuration > 0
              ? `${(parsedDuration / 60).toFixed(1)} hrs`
              : '0.0 hrs'}
          </span>
        </div>
        <input
          id="session-duration"
          type="number"
          min={5}
          max={720}
          step={5}
          value={durationStr}
          onChange={(e) => {
            setDurationStr(e.target.value);
            if (errors.duration) setErrors((prev) => ({ ...prev, duration: '' }));
          }}
          placeholder="60"
          className={`w-full rounded-lg border bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white font-mono tabular-nums placeholder-[#5B5B73] transition-colors focus:border-violet-500 focus:outline-none ${
            errors.duration ? 'border-rose-500/80' : 'border-[#2A2A3D]'
          }`}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DURATION_PRESETS.map((preset) => {
            const active = Number(durationStr) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setDurationStr(String(preset));
                  if (errors.duration) setErrors((prev) => ({ ...prev, duration: '' }));
                }}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                  active
                    ? 'border-violet-500/70 bg-violet-600/20 text-violet-200'
                    : 'border-[#232333] bg-[#151520] text-[#9898B0] hover:border-[#34344C] hover:text-white'
                }`}
              >
                {preset}m
              </button>
            );
          })}
        </div>
        {errors.duration && (
          <p className="mt-1.5 text-xs text-rose-400">{errors.duration}</p>
        )}
      </div>

      {/* Confidence Rating */}
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-[#E2E2EE]">
            Confidence rating
          </span>
          <span className="text-xs text-violet-300 font-medium">
            {confidence}/5 — {CONFIDENCE_LABELS[confidence]}
          </span>
        </div>
        <div
          className="grid grid-cols-5 gap-2"
          role="radiogroup"
          aria-label="Confidence rating from 1 to 5"
        >
          {([1, 2, 3, 4, 5] as ConfidenceRating[]).map((rating) => {
            const selected = confidence === rating;
            const toneClass =
              rating <= 2
                ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                : rating === 3
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200';

            return (
              <button
                key={rating}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setConfidence(rating)}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-lg border px-1 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  selected
                    ? toneClass
                    : 'border-[#232333] bg-[#0E0E15] text-[#9898B0] hover:border-[#34344C] hover:text-white'
                }`}
              >
                <span className="font-mono text-base font-semibold tabular-nums leading-none">
                  {rating}
                </span>
                <span className="mt-1 hidden text-[10px] sm:block truncate max-w-full">
                  {CONFIDENCE_LABELS[rating]}
                </span>
              </button>
            );
          })}
        </div>
        {errors.confidence && (
          <p className="mt-1.5 text-xs text-rose-400">{errors.confidence}</p>
        )}
      </div>

      {/* Notes */}
      <div>
        <label
          htmlFor="session-notes"
          className="mb-1.5 block text-sm font-medium text-[#E2E2EE]"
        >
          Notes <span className="font-normal text-[#6E6E88]">(optional)</span>
        </label>
        <textarea
          id="session-notes"
          rows={3}
          maxLength={400}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Key concepts covered, tricky problems, or what to review next..."
          className="w-full resize-none rounded-lg border border-[#2A2A3D] bg-[#0E0E15] px-3.5 py-2.5 text-sm text-white placeholder-[#5B5B73] transition-colors focus:border-violet-500 focus:outline-none"
        />
        <div className="mt-1 text-right font-mono text-[11px] text-[#6E6E88] tabular-nums">
          {notes.length}/400
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 whitespace-nowrap sm:flex-none"
        >
          <Plus className="h-4 w-4" />
          <span>{submitLabel}</span>
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[#2A2A3D] bg-transparent px-5 py-2.5 text-sm font-medium text-[#C4C4D8] transition-colors hover:bg-[#1E1E2C] hover:text-white whitespace-nowrap"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
