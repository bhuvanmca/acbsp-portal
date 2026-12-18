'use client';

import { useEffect, useState } from 'react';
import CollegePage, { PageHeader } from '@/components/CollegePage';
import { Card, CardTitle, ProgressBar, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls } from '@/components/ui';
import { notify } from '@/components/overlays';
import { profileCompletion, saveProfile } from '@/lib/college';

const TYPES = ['Business School', 'College of Business', 'University Department', 'Community College', 'Institute of Management'];

const FIELDS = [
  { key: 'name', label: 'Institution name', span: 'lg:col-span-2', required: true },
  { key: 'code', label: 'Institution code', required: true },
  { key: 'type', label: 'Institution type', select: TYPES },
  { key: 'established', label: 'Established year', inputMode: 'numeric' },
  { key: 'address', label: 'Address', span: 'lg:col-span-2' },
  { key: 'website', label: 'Website' },
  { key: 'contactPerson', label: 'Contact person', required: true },
  { key: 'email', label: 'Email', type: 'email', required: true },
  { key: 'phone', label: 'Phone' },
  { key: 'coordinator', label: 'Accreditation coordinator' },
  { key: 'students', label: 'Student strength', inputMode: 'numeric' },
  { key: 'faculty', label: 'Faculty strength', inputMode: 'numeric' },
];

const toForm = (p) => ({ ...p, programs: p.programs.join('\n'), departments: p.departments.join('\n') });
const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function validate(f) {
  const e = {};
  FIELDS.filter((x) => x.required).forEach((x) => { if (!String(f[x.key] || '').trim()) e[x.key] = `Please enter the ${x.label.toLowerCase()}.`; });
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Please enter a valid email address.';
  if (f.established && !/^(1[89]|20)\d{2}$/.test(f.established)) e.established = 'Enter a four-digit year.';
  ['students', 'faculty'].forEach((k) => { if (f[k] && !/^\d+$/.test(f[k])) e[k] = 'Enter a whole number.'; });
  if (f.website && !/^https?:\/\/\S+\.\S+/.test(f.website)) e.website = 'Start the address with http:// or https://';
  if (!lines(f.programs || '').length) e.programs = 'List at least one program.';
  return e;
}

function Profile({ session, data, update, readOnly }) {
  const [form, setForm] = useState(() => toForm(data.college.profile));
  const [errors, setErrors] = useState({});
  const saved = data.college.profile;
  useEffect(() => { setForm(toForm(saved)); }, [saved]);

  const current = { ...form, programs: lines(form.programs), departments: lines(form.departments) };
  const completion = profileCompletion(current);
  const dirty = JSON.stringify(current) !== JSON.stringify(saved);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function save(e) {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) { notify('Please fix the highlighted fields.', 'error'); return; }
    const profile = { ...current, name: current.name.trim() };
    if (update((d) => saveProfile(d, profile, session.institutionId))) notify('Institution profile saved.');
  }

  return (
    <>
      <PageHeader crumb="Profile" title="Institution Profile" />
      <Card className="mb-6">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">Profile completion</span>
          <span className="font-bold tabular-nums text-accent-ink">{completion}% complete</span>
        </div>
        <ProgressBar value={completion} height="h-2.5" />
      </Card>

      <Card>
        <CardTitle icon="bi-bank">Institution details and academic capacity</CardTitle>
        <form onSubmit={save} noValidate>
          <fieldset disabled={readOnly} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FIELDS.map((f) => (
              <div key={f.key} className={f.span || ''}>
                <label htmlFor={`pf-${f.key}`} className={fieldLabel}>{f.label}{f.required && <span className="text-danger-ink"> *</span>}</label>
                {f.select ? (
                  <select id={`pf-${f.key}`} className={inputCls} value={form[f.key]} onChange={set(f.key)}>
                    {f.select.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input id={`pf-${f.key}`} type={f.type || 'text'} inputMode={f.inputMode} className={inputCls} value={form[f.key] || ''} onChange={set(f.key)} aria-invalid={!!errors[f.key]} />
                )}
                {errors[f.key] && <p className={fieldError}>{errors[f.key]}</p>}
              </div>
            ))}
            <div className="sm:col-span-2">
              <label htmlFor="pf-programs" className={fieldLabel}>Programs offered (one per line)</label>
              <textarea id="pf-programs" rows={5} className={`${inputCls} h-auto py-2`} value={form.programs} onChange={set('programs')} aria-invalid={!!errors.programs} />
              {errors.programs && <p className={fieldError}>{errors.programs}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="pf-departments" className={fieldLabel}>Departments (one per line)</label>
              <textarea id="pf-departments" rows={5} className={`${inputCls} h-auto py-2`} value={form.departments} onChange={set('departments')} />
            </div>
          </fieldset>
          {!readOnly && (
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button type="submit" className={btnPrimary}><i className="bi bi-save" />Save institution profile</button>
              <button type="button" className={btnSecondary} disabled={!dirty} onClick={() => { setForm(toForm(saved)); setErrors({}); }}>Discard changes</button>
              {dirty && <span className="text-sm text-warning-ink"><i className="bi bi-pencil-square mr-1" />Unsaved changes</span>}
            </div>
          )}
        </form>
      </Card>
    </>
  );
}

export default function ProfilePage() {
  return <CollegePage module="profile" title="Institution Profile" subtitle="Institution details used across the accreditation process" Body={Profile} />;
}
