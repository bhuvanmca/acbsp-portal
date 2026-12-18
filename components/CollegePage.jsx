'use client';

import { useEffect, useState } from 'react';
import AppShell, { COLLEGE_LINKS } from '@/components/AppShell';
import { Card, EmptyState, btnSecondary } from '@/components/ui';
import { notify } from '@/components/overlays';
import { useRequireRole } from '@/lib/auth';
import { useAppData } from '@/lib/useAppData';
import { findInstitution } from '@/lib/data';
import { MODULES, isReadOnlyRole, notifications, searchPortal } from '@/lib/college';

const SIM_KEY = 'accredPortal.simulateUser';

export function startSimulation(userId) {
  try { sessionStorage.setItem(SIM_KEY, userId); } catch { /* ignore */ }
  window.dispatchEvent(new Event('portal:simulate'));
}
export function stopSimulation() {
  try { sessionStorage.removeItem(SIM_KEY); } catch { /* ignore */ }
  window.dispatchEvent(new Event('portal:simulate'));
}

// Frame for every institution page: login check, data, the acting user's permissions
// (including "Simulate" from User Management) and the menu.
// Body receives { session, data, update, reload, readOnly, inst, actor, can }.
export default function CollegePage({ module, title, subtitle, Body, actions }) {
  // title and subtitle may be functions of the institution record.
  const session = useRequireRole('college');
  const { data, update, reload } = useAppData(!!session);
  const [simId, setSimId] = useState(null);

  useEffect(() => {
    const read = () => { try { setSimId(sessionStorage.getItem(SIM_KEY)); } catch { /* ignore */ } };
    read();
    window.addEventListener('portal:simulate', read);
    return () => window.removeEventListener('portal:simulate', read);
  }, []);

  if (!session || !data) return null;

  const inst = findInstitution(data, session.institutionId);
  const users = data.college.users;
  const sim = simId ? users.find((u) => u.id === simId) : null;
  const self = users.find((u) => u.username === session.username)
    || { id: 'self', name: session.name, role: 'Institution Administrator', modules: MODULES.map((m) => m.key) };
  const actor = sim || self;
  const can = (m) => !m || actor.modules.includes(m);
  const readOnly = isReadOnlyRole(actor.role);

  // Every change goes through here, so read-only users cannot change anything.
  const guardedUpdate = (fn) => {
    if (readOnly) {
      notify(`Read-only access: ${actor.name} cannot make changes.`, 'error');
      return null;
    }
    return update(fn);
  };

  const links = COLLEGE_LINKS.filter((l) => l.section || can(l.module));
  const banner = sim ? (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-warning-ink/30 bg-warning-bg px-5 py-3 text-warning-ink sm:flex-row sm:items-center print:hidden">
      <i className="bi bi-person-video2 text-lg" />
      <div className="flex-1 text-sm">
        <strong>Simulating {sim.name}</strong> ({sim.role}): you see only the modules this user can open{readOnly ? ', with read-only access' : ''}.
      </div>
      <button type="button" className={btnSecondary} onClick={stopSimulation}><i className="bi bi-x-circle" />Stop simulation</button>
    </div>
  ) : null;

  return (
    <AppShell
      title={typeof title === 'function' ? title(inst) : title}
      subtitle={typeof subtitle === 'function' ? subtitle(inst) : subtitle}
      userName={actor.name}
      roleLabel={`Role: ${actor.role}`}
      links={links}
      search={(q) => searchPortal(data, q, links)}
      notices={notifications(data, inst)}
      banner={banner}
      actions={actions}
    >
      {can(module) ? (
        <Body session={session} data={data} update={guardedUpdate} reload={reload} readOnly={readOnly} inst={inst} actor={actor} can={can} />
      ) : (
        <Card>
          <EmptyState icon="bi-shield-lock" title="No access to this module">
            {actor.name} ({actor.role}) does not have permission to open {MODULES.find((m) => m.key === module)?.label || 'this module'}.
          </EmptyState>
        </Card>
      )}
    </AppShell>
  );
}

// Standard page heading with breadcrumb and action buttons.
export function PageHeader({ crumb, title, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="mb-1 flex items-center gap-1.5 text-xs text-muted print:hidden">
          <i className="bi bi-house-door" />Institution<i className="bi bi-chevron-right text-[10px]" />{crumb}
        </div>
        <h2 className="text-2xl font-bold text-ink">{title}</h2>
      </div>
      {children && <div className="flex flex-wrap gap-2 print:hidden">{children}</div>}
    </div>
  );
}

export function Notice({ tone = 'info', icon = 'bi-info-circle-fill', children }) {
  const cls = {
    info: 'border-info-ink/30 bg-info-bg text-info-ink',
    warning: 'border-warning-ink/30 bg-warning-bg text-warning-ink',
    success: 'border-success-ink/30 bg-success-bg text-success-ink',
  }[tone];
  return (
    <div className={`mb-6 flex items-start gap-3 rounded-2xl border px-5 py-3 text-sm ${cls}`}>
      <i className={`bi ${icon} mt-0.5`} />
      <div>{children}</div>
    </div>
  );
}

// Reads ?q= (set by the global search) once on load.
export function useQueryParam(name) {
  const [value, setValue] = useState('');
  useEffect(() => {
    setValue(new URLSearchParams(window.location.search).get(name) || '');
  }, [name]);
  return [value, setValue];
}
