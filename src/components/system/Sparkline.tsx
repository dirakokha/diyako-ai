import { useId } from 'react';

/** Lightweight, dependency-free SVG sparkline with jade gradient fill. */
export function Sparkline({
  data,
  min = 0,
  max = 100,
  height = 56,
  tone = 'jade',
  showGrid = true,
  className,
}: {
  data: number[];
  min?: number;
  max?: number;
  height?: number;
  tone?: 'jade' | 'warn';
  showGrid?: boolean;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, '');
  const width = 300;
  const span = Math.max(max - min, 0.001);
  const points = data.map((value, index) => {
    const x = (index / Math.max(data.length - 1, 1)) * width;
    const y = height - ((value - min) / span) * (height - 6) - 3;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const path = points.length ? `M${points.join(' L')}` : '';
  const area = points.length ? `${path} L${width},${height} L0,${height} Z` : '';
  const stroke = tone === 'warn' ? '#ffb357' : '#5cf2c0';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
      style={{ height, width: '100%' }}
      aria-hidden
    >
      <defs>
        <linearGradient id={`grad-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.34" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {showGrid &&
        [0.25, 0.5, 0.75].map((p) => (
          <line
            key={p}
            x1="0"
            y1={height * p}
            x2={width}
            y2={height * p}
            stroke="rgba(67,216,164,0.09)"
            strokeWidth="0.6"
            strokeDasharray="3 7"
          />
        ))}
      <path d={area} fill={`url(#grad-${gradientId})`} />
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      {points.length > 0 && (
        <circle
          cx={width}
          cy={height - ((data[data.length - 1] - min) / span) * (height - 6) - 3}
          r="2.2"
          fill="#eafff6"
        />
      )}
    </svg>
  );
}
