// Shared, styling-only building blocks. All colors adapt to light/dark mode.
import Link from 'next/link';

export const TONES = {
  success: 'bg-success-bg text-success-ink',
  info: 'bg-info-bg text-info-ink',
  warning: 'bg-warning-bg text-warning-ink',
  neutral: 'bg-neutral-bg text-neutral-ink',
  danger: 'bg-danger-bg text-danger-ink',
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

export function CardTitle({ children, icon, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        {icon && <i className={`bi ${icon} text-accent-ink`} />}
        {children}
      </h2>
      {action}
    </div>
  );
}

export function StatCard({ label, value, icon, tone = 'neutral', href }) {
  const card = (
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
  return href ? <Link href={href} className="block h-full rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30">{card}</Link> : card;
}

export function ViewAllLink({ href, children }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-link hover:underline">
      {children}<i className="bi bi-arrow-right" />
    </Link>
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

// Table helpers, so every table looks the same.
export const th = 'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted';
export const td = 'px-3 py-3';

// Buttons and form fields.
const btnBase = 'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
export const btnPrimary = `${btnBase} bg-accent text-on-accent hover:bg-accent-hover`;
export const btnSecondary = `${btnBase} border border-line bg-surface text-ink hover:bg-subtle`;
export const btnDanger = `${btnBase} bg-danger-ink text-white hover:brightness-110 dark:text-navy-900`;
export const btnIcon = 'inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink disabled:cursor-not-allowed disabled:opacity-40';
export const inputCls = 'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20';
export const fieldLabel = 'mb-1.5 block text-sm font-semibold text-ink';
export const fieldError = 'mt-1 text-sm text-danger-ink';

export function EmptyState({ icon = 'bi-inbox', title, children }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-xl text-muted"><i className={`bi ${icon}`} /></div>
      <div className="font-semibold text-ink">{title}</div>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

const STEPS = ['Application', 'Self Assessment', 'Peer Review', 'Certified'];

export function LifecycleStepper({ stage }) {
  const current = Math.max(0, STEPS.indexOf(stage));
  return (
    <ol className="flex items-start">
      {STEPS.map((s, idx) => {
        const done = idx < current || (stage === 'Certified' && idx === current);
        const now = idx === current && !done;
        const dot = done
          ? 'bg-accent text-on-accent border-accent'
          : now
            ? 'bg-surface text-info-ink border-info-ink ring-4 ring-info-bg'
            : 'bg-surface text-muted border-line';
        return (
          <li key={s} className="relative flex flex-1 flex-col items-center text-center">
            {idx > 0 && (
              <span className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${idx <= current ? 'bg-accent' : 'bg-line'}`} aria-hidden="true" />
            )}
            <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${dot}`}>
              {done ? <i className="bi bi-check-lg" /> : idx + 1}
            </span>
            <span className={`mt-2 text-xs font-semibold sm:text-sm ${idx === current ? 'text-ink' : 'text-muted'}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

// Multi-step tracker that wraps on small screens (application progress).
export function StepTracker({ steps, current, complete = false }) {
  return (
    <ol className="grid grid-cols-3 gap-y-4 sm:grid-cols-6 xl:grid-cols-11" aria-label="Application progress">
      {steps.map((s, idx) => {
        const done = idx < current || (complete && idx === current);
        const now = idx === current && !done;
        return (
          <li key={s} className="relative flex flex-col items-center px-1 text-center" aria-current={now ? 'step' : undefined}>
            {idx > 0 && <span className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${idx <= current ? 'bg-accent' : 'bg-line'}`} aria-hidden="true" />}
            <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${done ? 'border-accent bg-accent text-on-accent' : now ? 'border-info-ink bg-surface text-info-ink ring-4 ring-info-bg' : 'border-line bg-surface text-muted'}`}>
              {done ? <i className="bi bi-check-lg" /> : idx + 1}
            </span>
            <span className={`mt-1.5 text-[11px] font-semibold leading-tight ${now ? 'text-ink' : 'text-muted'}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

// Compact KPI tile used on the institution dashboard.
export function KpiCard({ label, value, icon, tone = 'neutral', href }) {
  const body = (
    <div className="flex h-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(7,27,50,0.08)]">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${TONES[tone] || TONES.neutral}`}><i className={`bi ${icon}`} /></span>
      <span className="min-w-0">
        <span className="block truncate text-xl font-extrabold tabular-nums text-ink">{value}</span>
        <span className="block truncate text-xs font-medium text-muted">{label}</span>
      </span>
    </div>
  );
  return href ? <Link href={href} className="block h-full rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30">{body}</Link> : body;
}
