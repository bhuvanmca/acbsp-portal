'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import ThemeToggle from '@/components/ThemeToggle';
import { Logo } from '@/components/ui';

// Dashboard frame: collapsible sidebar (drawer on phones) + top bar.
// links: [{ href, icon, label, active?, onClick? }]. Sign Out is always last, as before.
export default function AppShell({ links, title, subtitle, userName, children }) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSignOut(e) {
    e.preventDefault();
    logout();
    router.push('/login');
  }

  function toggleMenu() {
    if (window.matchMedia('(min-width: 768px)').matches) setCollapsed((c) => !c);
    else setMobileOpen((o) => !o);
  }

  const labelCls = collapsed ? 'md:hidden' : '';
  const linkBase = 'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors';
  const linkIdle = 'text-slate-300 hover:bg-white/6 hover:text-white';
  const linkActive = 'bg-teal-500/15 text-cyan-300 shadow-[inset_3px_0_0_#5CE1D5]';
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
            <a
              key={l.label}
              href={l.href || '#'}
              title={l.label}
              className={`${linkBase} ${l.active ? linkActive : linkIdle} ${collapsed ? 'md:justify-center' : ''}`}
              onClick={(e) => {
                if (l.onClick) { e.preventDefault(); l.onClick(); }
                setMobileOpen(false);
              }}
            >
              <i className={`bi ${l.icon} text-base`} />
              <span className={labelCls}>{l.label}</span>
            </a>
          ))}
          <div className="mt-auto border-t border-white/5 pt-3">
            <a
              href="#"
              title="Sign Out"
              className={`${linkBase} ${linkIdle} ${collapsed ? 'md:justify-center' : ''}`}
              onClick={handleSignOut}
            >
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
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <i className="bi bi-list text-xl md:hidden" />
            <i className={`bi ${collapsed ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'} hidden text-lg md:inline`} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-ink">{title}</h1>
            {subtitle && <p className="hidden truncate text-xs text-muted sm:block">{subtitle}</p>}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle className="text-muted hover:bg-subtle hover:text-ink" />
            <div className="flex items-center gap-2 rounded-full border border-line bg-subtle py-1 pl-1 pr-1 sm:pr-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-on-accent">{initial}</span>
              <span className="hidden text-sm font-semibold text-ink sm:inline">{userName}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
