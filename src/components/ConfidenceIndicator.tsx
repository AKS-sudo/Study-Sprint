import { CONFIDENCE_LABELS, ConfidenceRating } from '../types';

interface ConfidenceIndicatorProps {
  rating: number;
  showLabel?: boolean;
  compact?: boolean;
}

export function getConfidenceColor(rating: number): string {
  if (rating < 2.5) return '#FB7185'; // Rose
  if (rating < 3.5) return '#FBBF24'; // Amber
  return '#34D399'; // Emerald
}

export function getConfidenceLabel(rating: number): string {
  const rounded = Math.max(1, Math.min(5, Math.round(rating))) as ConfidenceRating;
  return CONFIDENCE_LABELS[rounded];
}

export default function ConfidenceIndicator({
  rating,
  showLabel = false,
  compact = false,
}: ConfidenceIndicatorProps) {
  const activeCount = Math.round(rating);
  const color = getConfidenceColor(rating);

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className="flex items-end gap-0.5"
        aria-label={`Confidence ${rating.toFixed(1)} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((level) => {
          const filled = level <= activeCount;
          return (
            <span
              key={level}
              className="block rounded-[1px] transition-colors"
              style={{
                width: compact ? 3 : 4,
                height: compact ? 6 + level * 1.5 : 6 + level * 2,
                backgroundColor: filled ? color : '#2A2A3D',
              }}
            />
          );
        })}
      </div>
      <span className="font-mono text-xs font-medium text-[#E2E2EE] tabular-nums">
        {Number.isInteger(rating) ? `${rating}/5` : rating.toFixed(1)}
      </span>
      {showLabel && (
        <span className="text-xs text-[#9898B0]">{getConfidenceLabel(rating)}</span>
      )}
    </div>
  );
}
