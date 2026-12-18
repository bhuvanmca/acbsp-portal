'use client';

import { useEffect, useMemo, useState } from 'react';
import AppShell, { ADMIN_LINKS } from '@/components/AppShell';
import {
  Badge, Card, EmptyState, LifecycleStepper, ProgressBar,
  btnIcon, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls, th, td,
} from '@/components/ui';
import { ConfirmDialog, Drawer, Modal, notify } from '@/components/overlays';
import { useRequireRole } from '@/lib/auth';
import { useAppData } from '@/lib/useAppData';
import {
  ACTIVITY_TYPES, STAGES, STATUSES, STATUS_TONE,
  addInstitution, advanceStage, deleteInstitution, findInstitution, formatDate,
  isLinkedToAccount, nextStage, sortedActivity, updateInstitution,
} from '@/lib/data';

const STATUS_FILTERS = [
  { value: 'All', label: 'All statuses' },
  { value: 'active', label: 'Applied or In Progress' },
  ...STATUSES.map((s) => ({ value: s, label: s })),
];
const SORTS = [
  { value: 'id', label: 'Sort: ID' },
  { value: 'name', label: 'Sort: Name (A–Z)' },
  { value: 'progress', label: 'Sort: Progress (high–low)' },
];
const EMPTY_FORM = { name: '', city: '', stage: 'Application', progress: 0 };

export default function InstitutionsPage() {
  const session = useRequireRole('admin');
  const { data, update, reload } = useAppData(!!session);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState('id');
  const [viewId, setViewId] = useState(null);
  const [form, setForm] = useState(null); // { mode: 'add' | 'edit', id?, values, errors }
  const [deleteId, setDeleteId] = useState(null);

  // Stat cards on the dashboard link here with ?status=...
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('status');
    if (s && STATUS_FILTERS.some((f) => f.value === s)) setStatus(s);
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const matchStatus = (i) => status === 'All'
      || (status === 'active' ? ['Applied', 'In Progress'].includes(i.status) : i.status === status);
    const sorters = {
      id: (a, b) => a.id.localeCompare(b.id),
      name: (a, b) => a.name.localeCompare(b.name),
      progress: (a, b) => b.progress - a.progress || a.id.localeCompare(b.id),
    };
    return data.institutions
      .filter((i) => matchStatus(i) && (!q || [i.id, i.name, i.city].some((v) => v.toLowerCase().includes(q))))
      .sort(sorters[sort]);
  }, [data, query, status, sort]);

  if (!session || !data) return null;

  const viewing = viewId ? findInstitution(data, viewId) : null;
  const deleting = deleteId ? findInstitution(data, deleteId) : null;
  const filtered = query.trim() !== '' || status !== 'All';

  function openAdd() { setForm({ mode: 'add', values: { ...EMPTY_FORM }, errors: {} }); }
  function openEdit(inst) {
    setForm({ mode: 'edit', id: inst.id, values: { name: inst.name, city: inst.city, stage: inst.stage, progress: inst.progress }, errors: {} });
  }
  function setField(name, value) { setForm((f) => ({ ...f, values: { ...f.values, [name]: value }, errors: { ...f.errors, [name]: '' } })); }

  function saveForm(e) {
    e.preventDefault();
    const v = form.values;
    const errors = {};
    const name = v.name.trim();
    const city = v.city.trim();
    const progress = Number(v.progress);
    if (!name) errors.name = 'Please enter the institution name.';
    else if (data.institutions.some((i) => i.id !== form.id && i.name.trim().toLowerCase() === name.toLowerCase())) {
      errors.name = 'An institution with this name already exists.';
    }
    if (!city) errors.city = 'Please enter the city.';
    if (v.progress === '' || !Number.isFinite(progress) || progress < 0 || progress > 100) errors.progress = 'Progress must be a number from 0 to 100.';
    if (Object.keys(errors).length) { setForm({ ...form, errors }); return; }

    const values = { name, city, stage: v.stage, progress: Math.round(progress) };
    if (form.mode === 'add') {
      let created;
      update((d) => { created = addInstitution(d, values); });
      notify(`${name} added as ${created.id}.`);
    } else {
      update((d) => { updateInstitution(d, form.id, values); });
      notify(`${name} updated.`);
    }
    setForm(null);
  }

  function confirmDelete() {
    const inst = deleting;
    update((d) => { deleteInstitution(d, inst.id); });
    setDeleteId(null);
    if (viewId === inst.id) setViewId(null);
    notify(`${inst.name} was removed.`);
  }

  function advance(inst) {
    const to = nextStage(inst.stage);
    update((d) => { advanceStage(d, inst.id); });
    notify(`${inst.name} moved to ${to}.`);
  }

  const instActivity = viewing ? sortedActivity(data).filter((a) => a.institutionId === viewing.id).slice(0, 8) : [];

  return (
    <AppShell
      title="Institutions"
      subtitle="Search, add and manage institutions in the accreditation lifecycle"
      userName={session.name}
      links={ADMIN_LINKS}
      onReset={() => { reload(); setViewId(null); }}
    >
      <Card className="p-0!">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <i className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label="Search institutions"
              placeholder="Search by name, city or ID"
              className={`${inputCls} pl-9`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <select aria-label="Filter by status" className={`${inputCls} sm:w-52`} value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <select aria-label="Sort institutions" className={`${inputCls} sm:w-52`} value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <button type="button" className={btnPrimary} onClick={openAdd}>
            <i className="bi bi-plus-lg" />Add Institution
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-sm text-muted">
          <span>Showing {rows.length} of {data.institutions.length} institutions</span>
          {filtered && (
            <button type="button" className="font-semibold text-link hover:underline" onClick={() => { setQuery(''); setStatus('All'); }}>
              Clear filters
            </button>
          )}
        </div>

        {rows.length === 0 ? (
          <div className="border-t border-line">
            <EmptyState icon="bi-search" title={filtered ? 'No institutions match your search' : 'No institutions yet'}>
              {filtered ? 'Try a different search or clear the filters.' : 'Click "Add Institution" to create the first one.'}
            </EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-y border-line bg-subtle">
                <tr>
                  <th className={`${th} pl-5`}>ID</th>
                  <th className={th}>Institution</th>
                  <th className={th}>Stage</th>
                  <th className={`${th} w-44`}>Progress</th>
                  <th className={th}>Status</th>
                  <th className={`${th} pr-5 text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((i) => {
                  const linked = isLinkedToAccount(data, i.id);
                  return (
                    <tr key={i.id} className="cursor-pointer transition-colors hover:bg-subtle" onClick={() => setViewId(i.id)}>
                      <td className={`${td} whitespace-nowrap pl-5 text-sm tabular-nums text-muted`}>{i.id}</td>
                      <td className={td}>
                        <div className="font-semibold text-ink">{i.name}</div>
                        <div className="text-sm text-muted">{i.city}</div>
                      </td>
                      <td className={`${td} text-sm text-ink`}>{i.stage}</td>
                      <td className={td}>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={i.progress} />
                          <span className="w-10 text-right text-sm tabular-nums text-muted">{i.progress}%</span>
                        </div>
                      </td>
                      <td className={td}><Badge tone={STATUS_TONE[i.status]}>{i.status}</Badge></td>
                      <td className={`${td} whitespace-nowrap pr-5 text-right`} onClick={(e) => e.stopPropagation()}>
                        <button type="button" className={btnIcon} aria-label={`View ${i.name}`} title="View details" onClick={() => setViewId(i.id)}>
                          <i className="bi bi-eye" />
                        </button>
                        <button type="button" className={btnIcon} aria-label={`Edit ${i.name}`} title="Edit" onClick={() => openEdit(i)}>
                          <i className="bi bi-pencil" />
                        </button>
                        <button
                          type="button"
                          className={btnIcon}
                          aria-label={`Delete ${i.name}`}
                          title={linked ? 'Linked to a login account, so it cannot be deleted' : 'Delete'}
                          disabled={linked}
                          onClick={() => setDeleteId(i.id)}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Details panel */}
      <Drawer open={!!viewing} title={viewing ? viewing.name : ''} onClose={() => setViewId(null)}>
        {viewing && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <span className="tabular-nums">{viewing.id}</span>·<span>{viewing.city}</span>·<Badge tone={STATUS_TONE[viewing.status]}>{viewing.status}</Badge>
            </div>
            <div>
              <div className="mb-3 text-sm font-semibold text-ink">Accreditation stage</div>
              <LifecycleStepper stage={viewing.stage} />
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold text-ink">Progress</span><span className="tabular-nums text-muted">{viewing.progress}%</span></div>
              <ProgressBar value={viewing.progress} height="h-2.5" />
            </div>
            <div className="flex flex-wrap gap-2">
              {nextStage(viewing.stage) && (
                <button type="button" className={btnPrimary} onClick={() => advance(viewing)}>
                  <i className="bi bi-arrow-right-circle" />Move to {nextStage(viewing.stage)}
                </button>
              )}
              <button type="button" className={btnSecondary} onClick={() => openEdit(viewing)}><i className="bi bi-pencil" />Edit</button>
              <button
                type="button"
                className={btnSecondary}
                disabled={isLinkedToAccount(data, viewing.id)}
                title={isLinkedToAccount(data, viewing.id) ? 'Linked to a login account, so it cannot be deleted' : undefined}
                onClick={() => setDeleteId(viewing.id)}
              >
                <i className="bi bi-trash" />Delete
              </button>
            </div>
            {isLinkedToAccount(data, viewing.id) && (
              <p className="rounded-lg bg-info-bg px-3 py-2 text-sm text-info-ink">
                <i className="bi bi-person-badge mr-1.5" />This institution has a login account, so it can be edited but not deleted.
              </p>
            )}
            <div>
              <div className="mb-3 text-sm font-semibold text-ink">Activity</div>
              {instActivity.length === 0 ? (
                <p className="text-sm text-muted">No activity recorded yet.</p>
              ) : (
                <ol className="relative ml-1.5 border-l border-line">
                  {instActivity.map((a) => (
                    <li key={a.id} className="mb-4 ml-5 last:mb-0">
                      <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-teal-500" aria-hidden="true" />
                      <div className="text-sm text-ink">{a.text}</div>
                      <div className="text-xs text-muted">{formatDate(a.when)} · {(ACTIVITY_TYPES[a.type] || ACTIVITY_TYPES.system).label}</div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / edit form */}
      <Modal
        open={!!form}
        title={form?.mode === 'edit' ? 'Edit Institution' : 'Add Institution'}
        icon={form?.mode === 'edit' ? 'bi-pencil-square' : 'bi-plus-circle'}
        onClose={() => setForm(null)}
      >
        {form && (
          <form onSubmit={saveForm} noValidate className="space-y-4">
            <div>
              <label htmlFor="instName" className={fieldLabel}>Institution name</label>
              <input id="instName" className={inputCls} value={form.values.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Lakeside School of Business" autoFocus />
              {form.errors.name && <div className={fieldError}>{form.errors.name}</div>}
            </div>
            <div>
              <label htmlFor="instCity" className={fieldLabel}>City</label>
              <input id="instCity" className={inputCls} value={form.values.city} onChange={(e) => setField('city', e.target.value)} placeholder="e.g. Riverton" />
              {form.errors.city && <div className={fieldError}>{form.errors.city}</div>}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="instStage" className={fieldLabel}>Stage</label>
                <select id="instStage" className={inputCls} value={form.values.stage} onChange={(e) => setField('stage', e.target.value)}>
                  {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="instProgress" className={fieldLabel}>Progress (%)</label>
                <input
                  id="instProgress"
                  type="number"
                  min="0"
                  max="100"
                  className={inputCls}
                  value={form.values.stage === 'Certified' ? 100 : form.values.progress}
                  disabled={form.values.stage === 'Certified'}
                  onChange={(e) => setField('progress', e.target.value)}
                />
                {form.errors.progress && <div className={fieldError}>{form.errors.progress}</div>}
              </div>
            </div>
            <p className="text-xs text-muted">The status is set from the stage. Certified institutions are always at 100%.</p>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <button type="button" className={btnSecondary} onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className={btnPrimary}>{form.mode === 'edit' ? 'Save changes' : 'Add institution'}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete institution?"
        message={deleting ? `${deleting.name} (${deleting.id}) will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AppShell>
  );
}

