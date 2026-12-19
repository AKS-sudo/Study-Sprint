interface CircularProgressProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  primaryText: string;
  secondaryText?: string;
}

export default function CircularProgress({
  percent,
  size = 180,
  strokeWidth = 12,
  primaryText,
  secondaryText,
}: CircularProgressProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const isComplete = clamped >= 100;
  const strokeColor = isComplete ? '#34D399' : '#8B5CF6';
  const trackColor = '#232333';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 480ms cubic-bezier(0.16, 1, 0.3, 1), stroke 250ms ease',
          }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <span
          className={`font-mono font-semibold text-white tabular-nums tracking-tight ${
            size >= 180 ? 'text-4xl' : size >= 130 ? 'text-2xl' : 'text-lg'
          }`}
        >
          {primaryText}
        </span>
        {secondaryText && (
          <span
            className={`mt-1 text-[#9898B0] tabular-nums ${
              size >= 180 ? 'text-xs' : 'text-[11px]'
            }`}
          >
            {secondaryText}
          </span>
        )}
      </div>
    </div>
  );
}
