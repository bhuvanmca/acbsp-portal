'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import { resetData, saveData } from '@/lib/storage';
import { logActivity } from '@/lib/data';
import ThemeToggle from '@/components/ThemeToggle';
import { ConfirmDialog, ToastStack, notify } from '@/components/overlays';
import { Logo, TONES } from '@/components/ui';

export const ADMIN_LINKS = [
  { href: '/admin/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { href: '/admin/institutions', icon: 'bi-bank2', label: 'Institutions' },
  { href: '/admin/activity', icon: 'bi-clock-history', label: 'Recent Activity' },
];

// { section } entries start a titled group; `module` is the permission key (see lib/college.js).
export const COLLEGE_LINKS = [
  { section: 'Institution Overview' },
  { href: '/college/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { href: '/college/profile', icon: 'bi-bank', label: 'Institution Profile', module: 'profile' },
  { href: '/college/users', icon: 'bi-people', label: 'User Management', module: 'users' },
  { section: 'Accreditation Lifecycle' },
  { href: '/college/application', icon: 'bi-send', label: 'Accreditation Application', module: 'application' },
  { href: '/college/framework', icon: 'bi-diagram-3', label: 'Framework & Criteria', module: 'framework' },
  { href: '/college/self-assessment', icon: 'bi-clipboard-check', label: 'Self Assessment', module: 'assessment' },
  { href: '/college/documentation', icon: 'bi-folder2-open', label: 'Documentation', module: 'documentation' },
  { href: '/college/ai-assessment', icon: 'bi-stars', label: 'AI Self-Assessment', module: 'ai' },
  { section: 'Compliance & Outcome' },
  { href: '/college/payments', icon: 'bi-credit-card', label: 'Payments & Invoices', module: 'payments' },
  { href: '/college/inspection', icon: 'bi-calendar-check', label: 'Inspection & Visit', module: 'inspection' },
  { href: '/college/results', icon: 'bi-award', label: 'Accreditation Results', module: 'results' },
  { href: '/college/reports', icon: 'bi-bar-chart-line', label: 'Reports & Downloads', module: 'reports' },
];

// Drops section titles that have no links under them.
function visibleItems(links) {
  return links.filter((l, i) => !l.section || (links[i + 1] && !links[i + 1].section));
}

// Dashboard frame: collapsible sidebar (drawer on phones) + top bar.
// onReset: when given, shows "Reset Demo Data" (with confirmation) and is called after the reset.
// search(query) -> [{ group, label, icon, href }]; notices: [{ icon, text, href, tone }];
// roleLabel: shown as a badge; banner: shown above the page content.
export default function AppShell({ links, title, subtitle, userName, onReset, actions, search, notices, roleLabel, banner, children }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const [collapsed, setCollapsed] = useState(false);
  // Remember the collapsed/expanded sidebar across pages and visits.
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('accredPortal.sidebarCollapsed') === '1'); } catch { /* ignore */ }
  }, []);
  function setCollapsedSaved(next) {
    setCollapsed(next);
    try { localStorage.setItem('accredPortal.sidebarCollapsed', next ? '1' : '0'); } catch { /* ignore */ }
  }
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  function handleSignOut(e) {
    e.preventDefault();
    logout();
    router.push('/login');
  }

  function toggleMenu() {
    if (window.matchMedia('(min-width: 768px)').matches) setCollapsedSaved(!collapsed);
    else setMobileOpen((o) => !o);
  }

  function doReset() {
    const d = resetData();
    logActivity(d, { type: 'system', text: 'Demo data was reset' });
    saveData(d);
    setConfirmReset(false);
    onReset?.();
    notify('Demo data has been reset.');
  }

  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);
  const labelCls = collapsed ? 'md:hidden' : '';
  const linkBase = 'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors';
  const linkIdle = 'text-slate-300 hover:bg-white/6 hover:text-white';
  const linkActive = 'bg-teal-500/15 text-cyan-300 shadow-[inset_3px_0_0_#5CE1D5]';
  const center = collapsed ? 'md:justify-center' : '';
  const initial = (userName || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-page text-ink">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-navy-950/60 md:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 print:hidden flex-col border-r border-white/5 bg-navy-900 transition-all duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 ${collapsed ? 'md:w-18' : 'md:w-64'}`}
      >
        <div className={`flex h-16 items-center gap-2.5 border-b border-white/5 px-4 ${collapsed ? 'md:justify-center md:px-0' : ''}`}>
          <Logo size={34} />
          <div className={`leading-tight ${labelCls}`}>
            <div className="font-bold text-white">ACBSP Portal</div>
            <div className="text-[11px] font-medium text-cyan-300">Accreditation Lifecycle Suite</div>
          </div>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
          {!links[0]?.section && <div className={`px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${labelCls}`}>Menu</div>}
          {visibleItems(links).map((l) => (l.section ? (
            <div key={l.section} className={`px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 first:pt-1 ${labelCls}`}>{l.section}</div>
          ) : (
            <Link
              key={l.href}
              href={l.href}
              title={l.label}
              aria-current={isActive(l.href) ? 'page' : undefined}
              className={`${linkBase} ${isActive(l.href) ? linkActive : linkIdle} ${center}`}
              onClick={() => setMobileOpen(false)}
            >
              <i className={`bi ${l.icon} text-base`} />
              <span className={labelCls}>{l.label}</span>
            </Link>
          )))}

          {onReset && (
            <>
              <div className={`mt-4 px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${labelCls}`}>System</div>
              <a
                href="#"
                title="Reset Demo Data"
                className={`${linkBase} ${linkIdle} ${center}`}
                onClick={(e) => { e.preventDefault(); setMobileOpen(false); setConfirmReset(true); }}
              >
                <i className="bi bi-arrow-counterclockwise text-base" />
                <span className={labelCls}>Reset Demo Data</span>
              </a>
            </>
          )}

          <div className="mt-auto border-t border-white/5 pt-3">
            <a href="#" title="Sign Out" className={`${linkBase} ${linkIdle} ${center}`} onClick={handleSignOut}>
              <i className="bi bi-box-arrow-left text-base" />
              <span className={labelCls}>Sign Out</span>
            </a>
          </div>
        </nav>
      </aside>

      <div className={`transition-[padding] duration-200 print:pl-0! ${collapsed ? 'md:pl-18' : 'md:pl-64'}`}>
        <header className="sticky top-0 z-20 flex h-16 print:hidden items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur md:px-8">
          <button
            type="button"
            onClick={toggleMenu}
            aria-label="Toggle menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <i className="bi bi-list text-xl md:hidden" />
            <i className={`bi ${collapsed ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'} hidden text-lg md:inline`} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-ink">{title}</h1>
            {subtitle && <p className="hidden truncate text-xs text-muted sm:block">{subtitle}</p>}
          </div>
          {search && <SearchBox search={search} />}
          <div className="ml-auto flex items-center gap-2">
            {roleLabel && <span className="hidden items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-ink xl:inline-flex"><i className="bi bi-person-badge" />{roleLabel}</span>}
            {actions}
            {notices && <NoticeBell notices={notices} />}
            <ThemeToggle className="text-muted hover:bg-subtle hover:text-ink" />
            <div className="flex items-center gap-2 rounded-full border border-line bg-subtle py-1 pl-1 pr-1 sm:pr-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-on-accent">{initial}</span>
              <span className="hidden text-sm font-semibold text-ink lg:inline">{userName}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 md:p-8 print:max-w-none print:p-0">{banner}{children}</main>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset demo data?"
        message="This puts all institutions, scores, notes and activity back to the original demo data. Changes you made will be lost."
        confirmLabel="Reset data"
        danger
        onConfirm={doReset}
        onCancel={() => setConfirmReset(false)}
      />
      <ToastStack />
    </div>
  );
}

function useOutsideClose(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, setOpen]);
  return ref;
}

function SearchBox({ search }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useOutsideClose(open, setOpen);
  const results = q.trim().length >= 2 ? search(q) : [];
  function go(href) { setOpen(false); setQ(''); router.push(href); }
  return (
    <div ref={ref} className="relative ml-2 hidden w-full max-w-sm md:block">
      <i className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted" />
      <input
        type="search"
        aria-label="Search the portal"
        placeholder="Search criteria, documents, invoices, users…"
        className="h-9 w-full rounded-full border border-line bg-subtle pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) go(results[0].href); }}
      />
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-11 z-50 max-h-96 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-xl" role="listbox" aria-label="Search results">
          {results.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-muted">No matches for “{q.trim()}”.</div>
          ) : results.map((r, i) => (
            <button key={`${r.href}-${i}`} type="button" role="option" aria-selected="false" onClick={() => go(r.href)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-subtle">
              <i className={`bi ${r.icon} text-accent-ink`} />
              <span className="min-w-0 flex-1 truncate text-sm text-ink">{r.label}</span>
              <span className="shrink-0 text-[11px] font-medium text-muted">{r.group}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NoticeBell({ notices }) {
  const [open, setOpen] = useState(false);
  const ref = useOutsideClose(open, setOpen);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Notifications (${notices.length})`} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink">
        <i className="bi bi-bell text-lg" />
        {notices.length > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-ink px-1 text-[10px] font-bold text-white dark:text-navy-900">{notices.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
          <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">Notifications</div>
          {notices.length === 0 ? <div className="px-3 py-4 text-sm text-muted">You're all caught up.</div> : notices.map((n, i) => (
            <Link key={i} href={n.href} onClick={() => setOpen(false)} className="flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-subtle">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONES[n.tone] || TONES.neutral}`}><i className={`bi ${n.icon}`} /></span>
              <span className="pt-1.5">{n.text}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
