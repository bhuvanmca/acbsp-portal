'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import { resetData, saveData } from '@/lib/storage';
import { logActivity } from '@/lib/data';
import ThemeToggle from '@/components/ThemeToggle';
import { ConfirmDialog, ToastStack, notify } from '@/components/overlays';
import { Logo } from '@/components/ui';

export const ADMIN_LINKS = [
  { href: '/admin/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { href: '/admin/institutions', icon: 'bi-bank2', label: 'Institutions' },
  { href: '/admin/activity', icon: 'bi-clock-history', label: 'Recent Activity' },
];

export const COLLEGE_LINKS = [
  { href: '/college/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  { href: '/college/self-assessment', icon: 'bi-clipboard-check', label: 'Self Assessment' },
];

// Dashboard frame: collapsible sidebar (drawer on phones) + top bar.
// onReset: when given, shows "Reset Demo Data" (with confirmation) and is called after the reset.
export default function AppShell({ links, title, subtitle, userName, onReset, actions, children }) {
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
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/5 bg-navy-900 transition-all duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 ${collapsed ? 'md:w-18' : 'md:w-64'}`}
      >
        <div className={`flex h-16 items-center gap-2.5 border-b border-white/5 px-4 ${collapsed ? 'md:justify-center md:px-0' : ''}`}>
          <Logo size={34} />
          <div className={`leading-tight ${labelCls}`}>
            <div className="font-bold text-white">ACBSP Portal</div>
            <div className="text-[11px] font-medium text-cyan-300">Accreditation Lifecycle Suite</div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          <div className={`px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${labelCls}`}>Menu</div>
          {links.map((l) => (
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
          ))}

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

      <div className={`transition-[padding] duration-200 ${collapsed ? 'md:pl-18' : 'md:pl-64'}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur md:px-8">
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
          <div className="ml-auto flex items-center gap-2">
            {actions}
            <ThemeToggle className="text-muted hover:bg-subtle hover:text-ink" />
            <div className="flex items-center gap-2 rounded-full border border-line bg-subtle py-1 pl-1 pr-1 sm:pr-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-on-accent">{initial}</span>
              <span className="hidden text-sm font-semibold text-ink lg:inline">{userName}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 md:p-8">{children}</main>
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
