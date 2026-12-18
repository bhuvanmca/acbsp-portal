'use client';

import { useEffect, useState } from 'react';
import CollegePage, { Notice, PageHeader, startSimulation, useQueryParam } from '@/components/CollegePage';
import { Badge, Card, EmptyState, btnIcon, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls, td, th } from '@/components/ui';
import { ConfirmDialog, Modal, notify } from '@/components/overlays';
import { formatDate } from '@/lib/data';
import { MODULES, ROLES, deleteUser, saveUser, setUserStatus } from '@/lib/college';

const EMPTY = { id: null, name: '', email: '', username: '', role: 'Faculty Member', departments: 'All Departments', modules: ROLES['Faculty Member'].modules, status: 'Active' };

function UserForm({ open, initial, users, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState({});
  useEffect(() => { setF(initial); setErrors({}); }, [initial, open]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  function changeRole(role) {
    setF((x) => ({ ...x, role, modules: ROLES[role].modules }));
  }
  function toggleModule(key) {
    setF((x) => ({ ...x, modules: x.modules.includes(key) ? x.modules.filter((m) => m !== key) : [...x.modules, key] }));
  }
  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = 'Please enter the full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) er.email = 'Please enter a valid email address.';
    if (!/^[a-z0-9._-]{3,}$/i.test(f.username)) er.username = 'Use at least 3 letters, numbers, dots or dashes.';
    else if (users.some((u) => u.id !== f.id && u.username.toLowerCase() === f.username.toLowerCase())) er.username = 'This username is already taken.';
    if (!f.modules.length) er.modules = 'Give the user at least one module.';
    setErrors(er);
    if (!Object.keys(er).length) onSave({ ...f, name: f.name.trim(), email: f.email.trim(), username: f.username.trim() });
  }

  return (
    <Modal open={open} wide title={f.id ? 'Edit user' : 'Add institution user'} icon="bi-person-plus" onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Cancel</button><button type="submit" form="userForm" className={btnPrimary}>{f.id ? 'Save changes' : 'Add user'}</button></>}>
      <form id="userForm" onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label htmlFor="uName" className={fieldLabel}>Full name</label><input id="uName" className={inputCls} value={f.name} onChange={set('name')} autoFocus />{errors.name && <p className={fieldError}>{errors.name}</p>}</div>
        <div><label htmlFor="uEmail" className={fieldLabel}>Email</label><input id="uEmail" type="email" className={inputCls} value={f.email} onChange={set('email')} />{errors.email && <p className={fieldError}>{errors.email}</p>}</div>
        <div><label htmlFor="uUsername" className={fieldLabel}>Username</label><input id="uUsername" className={inputCls} value={f.username} onChange={set('username')} disabled={f.username === 'college'} />{errors.username && <p className={fieldError}>{errors.username}</p>}</div>
        <div>
          <label htmlFor="uRole" className={fieldLabel}>Role</label>
          <select id="uRole" className={inputCls} value={f.role} onChange={(e) => changeRole(e.target.value)} disabled={f.username === 'college'}>
            {Object.keys(ROLES).map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2"><label htmlFor="uDept" className={fieldLabel}>Department access</label><input id="uDept" className={inputCls} value={f.departments} onChange={set('departments')} /></div>
        <fieldset className="sm:col-span-2">
          <legend className={fieldLabel}>Module permissions <span className="font-normal text-muted">(set from the role; adjust if needed)</span></legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MODULES.map((m) => (
              <label key={m.key} className="flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" className="h-4 w-4 accent-accent" checked={f.modules.includes(m.key)} onChange={() => toggleModule(m.key)} disabled={f.username === 'college'} />
                {m.label}
              </label>
            ))}
          </div>
          {errors.modules && <p className={fieldError}>{errors.modules}</p>}
        </fieldset>
      </form>
    </Modal>
  );
}

function Users({ session, data, update, readOnly, actor }) {
  const users = data.college.users;
  const [q, setQ] = useQueryParam('q');
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const shown = users.filter((u) => `${u.name} ${u.email} ${u.username} ${u.role}`.toLowerCase().includes(q.trim().toLowerCase()));
  const isSelf = (u) => u.username === session.username;

  function save(u) {
    if (update((d) => saveUser(d, u, session.institutionId))) {
      notify(u.id ? `${u.name} updated.` : `${u.name} added.`);
      setEditing(null);
    }
  }
  function toggleStatus(u) {
    const next = u.status === 'Active' ? 'Inactive' : 'Active';
    if (update((d) => setUserStatus(d, u.id, next, session.institutionId))) notify(`${u.name} is now ${next.toLowerCase()}.`);
  }
  function remove(u) {
    if (update((d) => deleteUser(d, u.id, session.institutionId))) notify(`${u.name} was removed.`);
    setConfirm(null);
  }
  function resetPassword(u) {
    if (readOnly) { notify(`Read-only access: ${actor.name} cannot make changes.`, 'error'); return; }
    notify(`Password reset link sent to ${u.email} (simulated).`);
  }
  function simulate(u) {
    if (u.status !== 'Active') { notify('Activate this user before simulating their access.', 'error'); return; }
    startSimulation(u.id);
    notify(`Now simulating ${u.name}.`);
  }

  return (
    <>
      <PageHeader crumb="Users" title="Institution User & Role Management">
        {!readOnly && <button type="button" className={btnPrimary} onClick={() => setEditing(EMPTY)}><i className="bi bi-person-plus" />Add institution user</button>}
      </PageHeader>
      <Notice icon="bi-person-video2">
        Click <strong>Simulate</strong> next to a user to see the portal with that user's module permissions. Read-only users cannot change anything.
      </Notice>

      <Card className="p-0!">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted" />
            <input aria-label="Search users" className={`${inputCls} pl-9`} placeholder="Search name, email or role" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <span className="text-sm text-muted">{shown.length} of {users.length} users · {users.filter((u) => u.status === 'Active').length} active</span>
        </div>
        {shown.length === 0 ? <EmptyState icon="bi-people" title="No users match your search" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="border-y border-line bg-subtle">
                <tr><th className={`${th} pl-5`}>User</th><th className={th}>Role</th><th className={th}>Departments</th><th className={th}>Modules</th><th className={th}>Status</th><th className={`${th} pr-5 text-right`}>Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((u) => (
                  <tr key={u.id} className={`transition-colors hover:bg-subtle ${actor.id === u.id ? 'bg-info-bg/50' : ''}`}>
                    <td className={`${td} pl-5`}>
                      <div className="font-semibold text-ink">{u.name}{isSelf(u) && <span className="ml-2 rounded-full bg-success-bg px-2 py-0.5 text-[11px] font-semibold text-success-ink">You</span>}</div>
                      <div className="text-xs text-muted">{u.email} · <code>{u.username}</code></div>
                      <div className="text-[11px] text-muted">Last login: {u.lastLogin ? formatDate(u.lastLogin) : 'never'}</div>
                    </td>
                    <td className={td}><Badge tone="info">{u.role}</Badge></td>
                    <td className={`${td} text-sm text-ink`}>{u.departments}</td>
                    <td className={`${td} text-sm tabular-nums text-ink`} title={u.modules.map((m) => MODULES.find((x) => x.key === m)?.label).join(', ')}>{u.modules.length} / {MODULES.length}</td>
                    <td className={td}><Badge tone={u.status === 'Active' ? 'success' : 'neutral'}>{u.status}</Badge></td>
                    <td className={`${td} pr-5`}>
                      <div className="flex justify-end gap-1">
                        {!isSelf(u) && <button type="button" className={`${btnSecondary} px-2.5! py-1!`} onClick={() => simulate(u)} aria-label={`Simulate ${u.name}`}><i className="bi bi-person-video2" />Simulate</button>}
                        <button type="button" className={btnIcon} title="Edit" aria-label={`Edit ${u.name}`} disabled={readOnly} onClick={() => setEditing(u)}><i className="bi bi-pencil" /></button>
                        <button type="button" className={btnIcon} title="Reset password" aria-label={`Reset password for ${u.name}`} disabled={readOnly} onClick={() => resetPassword(u)}><i className="bi bi-key" /></button>
                        <button type="button" className={btnIcon} title={u.status === 'Active' ? 'Deactivate' : 'Activate'} aria-label={`${u.status === 'Active' ? 'Deactivate' : 'Activate'} ${u.name}`} disabled={readOnly || isSelf(u)} onClick={() => toggleStatus(u)}><i className={`bi ${u.status === 'Active' ? 'bi-pause-circle' : 'bi-play-circle'}`} /></button>
                        <button type="button" className={`${btnIcon} hover:text-danger-ink`} title="Delete" aria-label={`Delete ${u.name}`} disabled={readOnly || isSelf(u)} onClick={() => setConfirm(u)}><i className="bi bi-trash" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <UserForm open={!!editing} initial={editing || EMPTY} users={users} onSave={save} onClose={() => setEditing(null)} />
      <ConfirmDialog open={!!confirm} danger title="Delete user?" confirmLabel="Delete user"
        message={confirm ? `${confirm.name} (${confirm.role}) will lose access to the portal.` : ''}
        onConfirm={() => remove(confirm)} onCancel={() => setConfirm(null)} />
    </>
  );
}

export default function UsersPage() {
  return <CollegePage module="users" title="User Management" subtitle="Institution users, roles and module permissions" Body={Users} />;
}
