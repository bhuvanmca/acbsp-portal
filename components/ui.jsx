// Shared, styling-only building blocks. All colors adapt to light/dark mode.

export const TONES = {
  success: 'bg-success-bg text-success-ink',
  info: 'bg-info-bg text-info-ink',
  warning: 'bg-warning-bg text-warning-ink',
  neutral: 'bg-neutral-bg text-neutral-ink',
};

export function Badge({ tone = 'neutral', children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone] || TONES.neutral}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

export function ProgressBar({ value, height = 'h-2' }) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-track ${height}`}>
      <div className="h-full rounded-full bg-linear-to-r from-teal-500 to-cyan-300" style={{ width: `${value}%` }} />
    </div>
  );
}

export function Card({ className = '', children, ...rest }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(7,27,50,0.04)] ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ children, icon }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-ink">
      {icon && <i className={`bi ${icon} text-accent-ink`} />}
      {children}
    </h2>
  );
}

export function StatCard({ label, value, icon, tone = 'neutral' }) {
  return (
    <Card className="flex h-full items-center justify-between transition-shadow hover:shadow-[0_8px_24px_rgba(7,27,50,0.08)]">
      <div>
        <div className="text-[13px] font-medium text-muted">{label}</div>
        <div className="mt-1 text-3xl font-extrabold tabular-nums text-ink">{value}</div>
      </div>
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${TONES[tone] || TONES.neutral}`}>
        <i className={`bi ${icon}`} />
      </div>
    </Card>
  );
}

export function Spinner({ className = '' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

export function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size * 0.875} viewBox="0 0 64 56" fill="none" aria-hidden="true">
      <path d="M16 44C9 39 7 29 10 19M13 38C9 35 8 28 11 22M18 46C12 43 10 38 11 33" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M48 44C55 39 57 29 54 19M51 38C55 35 56 28 53 22M46 46C52 43 54 38 53 33" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M32 7L46 12.5V25.5C46 35 39.8 42.2 32 45.5C24.2 42.2 18 35 18 25.5V12.5L32 7Z" fill="rgba(16,185,174,0.18)" stroke="#5CE1D5" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 26.5L30.2 30.8L38.5 21.5" stroke="#5CE1D5" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Table helpers, so both dashboards' tables look the same.
export const th = 'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted';
export const td = 'px-3 py-3';
