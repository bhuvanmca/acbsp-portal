'use client';

import { useState } from 'react';
import Link from 'next/link';
import CollegePage, { PageHeader } from '@/components/CollegePage';
import { Badge, Card, CardTitle, StepTracker, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls, td, th } from '@/components/ui';
import { ConfirmDialog, notify } from '@/components/overlays';
import { formatDate } from '@/lib/data';
import {
  APP_STEPS, CYCLES, FRAMEWORK_NAME, applicationStep, canStartApplication, profileCompletion,
  replyClarification, saveDraft, submitApplication,
} from '@/lib/college';

const TYPES = ['Initial Accreditation', 'Reaccreditation', 'Program Addition'];
const FRAMEWORKS = [FRAMEWORK_NAME, 'ACBSP Business Standards 2018'];
const HISTORY_TONE = { Approved: 'success', 'In Progress': 'info', Closed: 'neutral', Draft: 'warning' };

function Application({ session, data, update, inst, readOnly }) {
  const col = data.college;
  const app = col.application.active;
  const step = applicationStep(data, inst);
  const canStart = canStartApplication(data, inst) && !readOnly;
  const programs = col.profile.programs;
  const draft = col.application.draft;
  const [form, setForm] = useState(() => draft || { type: 'Reaccreditation', cycle: CYCLES[0], framework: FRAMEWORK_NAME, programs: [...programs], notes: '' });
  const [errors, setErrors] = useState({});
  const [reply, setReply] = useState('');
  const [confirm, setConfirm] = useState(false);

  const appFee = col.invoices.find((i) => app && i.cycle === app.cycle && /application/i.test(i.description));
  const checklist = [
    { ok: profileCompletion(col.profile) >= 85, text: 'Institution profile at least 85% complete', href: '/college/profile' },
    { ok: FRAMEWORKS.includes(form.framework), text: 'A published ACBSP framework version is selected' },
    { ok: form.programs.length > 0, text: 'At least one degree program is included' },
    { ok: !!appFee && appFee.status === 'Paid', text: 'Application fee paid after verification', href: '/college/payments' },
    { ok: col.documents.some((d) => d.cycle === form.cycle), text: 'Supporting evidence uploaded for the cycle', href: '/college/documentation' },
  ];

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleProgram = (p) => setForm((f) => ({ ...f, programs: f.programs.includes(p) ? f.programs.filter((x) => x !== p) : [...f.programs, p] }));

  function check() {
    const er = {};
    if (!form.programs.length) er.programs = 'Select at least one program.';
    if (form.notes.trim().length < 20) er.notes = 'Write an executive summary of at least 20 characters.';
    setErrors(er);
    return !Object.keys(er).length;
  }
  function onSaveDraft() {
    if (update((d) => saveDraft(d, form))) notify('Application draft saved.');
  }
  function onSubmit() {
    let id;
    if (update((d) => { id = submitApplication(d, form, session.institutionId); })) notify(`Application ${id} submitted.`);
    setConfirm(false);
  }
  function sendReply(e) {
    e.preventDefault();
    if (reply.trim().length < 5) { notify('Please write a reply first.', 'error'); return; }
    if (update((d) => replyClarification(d, reply.trim(), session.institutionId))) { notify('Reply sent to the ACBSP reviewer.'); setReply(''); }
  }

  return (
    <>
      <PageHeader crumb="Application" title="Accreditation Application & Tracking" />

      {app ? (
        <Card className="mb-6">
          <CardTitle icon="bi-send" action={<Badge tone={step === 10 ? 'success' : 'info'}>{APP_STEPS[step]}</Badge>}>
            Active application: {app.id} ({app.type})
          </CardTitle>
          <StepTracker steps={APP_STEPS} current={step} complete={step === APP_STEPS.length - 1} />
          <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl bg-subtle p-4 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">Framework</dt><dd className="font-semibold text-ink">{app.framework}</dd></div>
            <div><dt className="text-muted">Cycle</dt><dd className="font-semibold text-ink">{app.cycle}</dd></div>
            <div><dt className="text-muted">Submitted</dt><dd className="font-semibold text-ink">{formatDate(app.submitted)}</dd></div>
            <div className="sm:col-span-3"><dt className="text-muted">Programs</dt><dd className="text-ink">{app.programs.join(', ')}</dd></div>
            <div className="sm:col-span-3"><dt className="text-muted">Admin comments</dt><dd className="text-ink">{app.adminComments}</dd></div>
          </dl>

          {app.clarification && (
            <div className="mt-4 rounded-xl border border-warning-ink/30 bg-warning-bg p-4">
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-warning-ink"><i className="bi bi-chat-left-dots" />Clarification request from ACBSP ({formatDate(app.clarification.askedAt)})</div>
              <p className="mb-3 text-sm text-ink">{app.clarification.question}</p>
              {app.clarification.reply ? (
                <div className="rounded-lg bg-surface p-3 text-sm text-ink">
                  <div className="mb-1 text-xs font-semibold text-success-ink"><i className="bi bi-check-circle-fill mr-1" />Your reply · {formatDate(app.clarification.repliedAt)}</div>
                  {app.clarification.reply}
                </div>
              ) : !readOnly && (
                <form onSubmit={sendReply} className="flex flex-col gap-2 sm:flex-row">
                  <input aria-label="Reply to clarification" className={inputCls} placeholder="Type your reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
                  <button type="submit" className={btnPrimary}><i className="bi bi-reply" />Send reply</button>
                </form>
              )}
            </div>
          )}
        </Card>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle icon="bi-file-earmark-plus">Apply for initial accreditation or reaccreditation</CardTitle>
          {!canStart && (
            <p className="mb-4 rounded-lg bg-subtle p-3 text-sm text-muted">
              <i className="bi bi-info-circle mr-1" />
              {readOnly ? 'Read-only users cannot submit applications.' : `Application ${app.id} is in progress. A new application can be submitted once the current one is approved.`}
            </p>
          )}
          <fieldset disabled={!canStart} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label htmlFor="apType" className={fieldLabel}>Application type</label><select id="apType" className={inputCls} value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label htmlFor="apCycle" className={fieldLabel}>Academic cycle</label><select id="apCycle" className={inputCls} value={form.cycle} onChange={set('cycle')}>{CYCLES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div className="sm:col-span-2"><label htmlFor="apFramework" className={fieldLabel}>Framework version</label><select id="apFramework" className={inputCls} value={form.framework} onChange={set('framework')}>{FRAMEWORKS.map((f) => <option key={f}>{f}</option>)}</select></div>
            <fieldset className="sm:col-span-2">
              <legend className={fieldLabel}>Programs to include</legend>
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
                {programs.map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-accent" checked={form.programs.includes(p)} onChange={() => toggleProgram(p)} />{p}</label>
                ))}
              </div>
              {errors.programs && <p className={fieldError}>{errors.programs}</p>}
            </fieldset>
            <div className="sm:col-span-2">
              <label htmlFor="apNotes" className={fieldLabel}>Executive summary / notes</label>
              <textarea id="apNotes" rows={3} className={`${inputCls} h-auto py-2`} placeholder="Scope of the accreditation request…" value={form.notes} onChange={set('notes')} />
              {errors.notes && <p className={fieldError}>{errors.notes}</p>}
            </div>
          </fieldset>
          {canStart && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={btnSecondary} onClick={onSaveDraft}><i className="bi bi-save" />Save as draft</button>
              <button type="button" className={btnPrimary} onClick={() => { if (check()) setConfirm(true); }}><i className="bi bi-send" />Submit application</button>
              {draft && <span className="self-center text-sm text-muted">Draft saved</span>}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle icon="bi-list-check">Requirements checklist</CardTitle>
          <ul className="space-y-3">
            {checklist.map((c) => (
              <li key={c.text} className="flex items-start gap-2 text-sm">
                <i className={`bi ${c.ok ? 'bi-check-circle-fill text-success-ink' : 'bi-exclamation-circle-fill text-warning-ink'} mt-0.5`} />
                <span className="text-ink">{c.text}{!c.ok && c.href && <Link href={c.href} className="ml-1 text-link hover:underline">Fix</Link>}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="p-0!">
        <div className="px-5 pt-5"><CardTitle icon="bi-clock-history">Application history</CardTitle></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-y border-line bg-subtle"><tr><th className={`${th} pl-5`}>Application</th><th className={th}>Type</th><th className={th}>Framework</th><th className={th}>Cycle</th><th className={th}>Submitted</th><th className={`${th} pr-5`}>Status</th></tr></thead>
            <tbody className="divide-y divide-line">
              {col.application.history.map((h) => (
                <tr key={h.id} className="text-sm text-ink">
                  <td className={`${td} pl-5 font-semibold`}>{h.id}</td><td className={td}>{h.type}</td><td className={td}>{h.framework}</td><td className={td}>{h.cycle}</td><td className={td}>{formatDate(h.submitted)}</td>
                  <td className={`${td} pr-5`}><Badge tone={HISTORY_TONE[h.status]}>{h.status === 'In Progress' && app && h.id === app.id ? APP_STEPS[step] : h.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog open={confirm} title="Submit application?" confirmLabel="Submit application"
        message={`Submit a ${form.type.toLowerCase()} application for ${form.cycle} covering ${form.programs.length} program(s)? An application fee invoice will be raised and your institution moves to the Application stage.`}
        onConfirm={onSubmit} onCancel={() => setConfirm(false)} />
    </>
  );
}

export default function ApplicationPage() {
  return <CollegePage module="application" title="Accreditation Application" subtitle="Apply, track progress and answer reviewer questions" Body={Application} />;
}
