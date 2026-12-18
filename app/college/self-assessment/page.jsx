'use client';

import { Fragment, useState } from 'react';
import AppShell, { COLLEGE_LINKS } from '@/components/AppShell';
import { Badge, Card, CardTitle, ProgressBar, btnIcon, btnPrimary, btnSecondary, th, td } from '@/components/ui';
import { ConfirmDialog, notify } from '@/components/overlays';
import { useRequireRole } from '@/lib/auth';
import { useAppData } from '@/lib/useAppData';
import {
  STANDARD_TONE, assessmentSummary, canEditAssessment, findInstitution,
  setStandardNotes, setStandardScore, submitAssessment,
} from '@/lib/data';

export default function SelfAssessmentPage() {
  const session = useRequireRole('college');
  const { data, update } = useAppData(!!session);
  const [openNotes, setOpenNotes] = useState(null); // standard index being edited
  const [draft, setDraft] = useState('');
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  if (!session || !data) return null;

  const inst = findInstitution(data, session.institutionId);
  const editable = canEditAssessment(inst);
  const sum = assessmentSummary(data);

  function changeScore(idx, score) {
    update((d) => setStandardScore(d, idx, score, session.institutionId));
  }

  function startNotes(idx) {
    setOpenNotes(idx);
    setDraft(data.standards[idx].notes || '');
  }

  function saveNotes(idx) {
    update((d) => setStandardNotes(d, idx, draft.trim()));
    setOpenNotes(null);
    notify(`Notes saved for ${data.standards[idx].title}.`);
  }

  function doSubmit() {
    update((d) => submitAssessment(d, session.institutionId));
    setConfirmSubmit(false);
    setOpenNotes(null);
    notify('Self assessment submitted for peer review.');
  }

  return (
    <AppShell
      title="Self Assessment"
      subtitle={inst ? `${inst.name} · score each ACBSP standard from 0 to 5` : 'Score each ACBSP standard from 0 to 5'}
      userName={session.name}
      links={COLLEGE_LINKS}
    >
      {!editable && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-info-ink/30 bg-info-bg px-5 py-4 text-info-ink">
          <i className="bi bi-lock-fill mt-0.5 text-lg" />
          <div>
            <div className="font-semibold">Submitted: scores are locked</div>
            <div className="text-sm">Your institution is at the <strong>{inst.stage}</strong> stage. You can still read your scores and notes.</div>
          </div>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-[13px] font-medium text-muted">Score</div>
          <div className="mt-1 text-3xl font-extrabold tabular-nums text-ink">{sum.total} / {sum.max}</div>
          <div className="mt-3"><ProgressBar value={sum.pct} /></div>
        </Card>
        <Card>
          <div className="text-[13px] font-medium text-muted">Standards complete</div>
          <div className="mt-1 text-3xl font-extrabold tabular-nums text-ink">{sum.complete} / {data.standards.length}</div>
          <div className="mt-1 text-sm text-muted">A standard is complete at a score of 3 or more.</div>
        </Card>
        <Card>
          <div className="text-[13px] font-medium text-muted">Ready to submit</div>
          <div className={`mt-1 text-3xl font-extrabold ${sum.readyToSubmit ? 'text-success-ink' : 'text-warning-ink'}`}>
            {sum.readyToSubmit ? 'Yes' : 'Not yet'}
          </div>
          <div className="mt-1 text-sm text-muted">
            {sum.readyToSubmit ? 'Every standard has a score.' : `${sum.notStarted} standard${sum.notStarted === 1 ? '' : 's'} still at 0.`}
          </div>
        </Card>
      </div>

      <Card className="p-0!">
        <div className="px-5 pt-5">
          <CardTitle icon="bi-clipboard-check">Standards Self Assessment</CardTitle>
          <p className="-mt-2 mb-4 text-sm text-muted">Pick a score for each standard and add notes or evidence. Changes are saved in this browser.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y border-line bg-subtle">
              <tr>
                <th className={`${th} hidden w-12 pl-5 sm:table-cell`}>#</th>
                <th className={`${th} pl-5 sm:pl-3`}>Standard</th>
                <th className={`${th} w-36`}>Score</th>
                <th className={th}>Status</th>
                <th className={`${th} pr-5 text-right`}>Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.standards.map((s, idx) => (
                <Fragment key={s.id}>
                  <tr className="transition-colors hover:bg-subtle">
                    <td className={`${td} hidden pl-5 text-sm tabular-nums text-muted sm:table-cell`}>{s.id}</td>
                    <td className={`${td} pl-5 sm:pl-3`}>
                      <div className="font-semibold text-ink">{s.title}</div>
                      {s.notes && openNotes !== idx && <div className="mt-0.5 line-clamp-1 text-sm text-muted"><i className="bi bi-sticky mr-1" />{s.notes}</div>}
                    </td>
                    <td className={td}>
                      <select
                        aria-label={`Score for ${s.title}`}
                        className="h-9 w-full min-w-16 rounded-lg border border-line bg-surface px-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-60"
                        value={s.score}
                        disabled={!editable}
                        onChange={(e) => changeScore(idx, Number(e.target.value))}
                      >
                        {Array.from({ length: s.max + 1 }, (_, v) => <option key={v} value={v}>{v}</option>)}
                      </select>
                    </td>
                    <td className={td}><Badge tone={STANDARD_TONE[s.status]}>{s.status}</Badge></td>
                    <td className={`${td} pr-5 text-right`}>
                      <button
                        type="button"
                        className={btnIcon}
                        aria-label={`${s.notes ? 'Edit' : 'Add'} notes for ${s.title}`}
                        title={editable ? (s.notes ? 'Edit notes' : 'Add notes') : 'View notes'}
                        aria-expanded={openNotes === idx}
                        onClick={() => (openNotes === idx ? setOpenNotes(null) : startNotes(idx))}
                      >
                        <i className={`bi ${s.notes ? 'bi-sticky-fill text-accent-ink' : 'bi-sticky'}`} />
                      </button>
                    </td>
                  </tr>
                  {openNotes === idx && (
                    <tr className="bg-subtle">
                      <td colSpan={5} className="px-5 py-4">
                        <label htmlFor={`notes-${s.id}`} className="mb-1.5 block text-sm font-semibold text-ink">Notes and evidence for “{s.title}”</label>
                        <textarea
                          id={`notes-${s.id}`}
                          rows={3}
                          className="w-full rounded-lg border border-line bg-surface p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20 disabled:opacity-70"
                          placeholder="e.g. Strategic plan 2026–2030 approved by the board; see document SP-01."
                          value={draft}
                          readOnly={!editable}
                          onChange={(e) => setDraft(e.target.value)}
                          autoFocus
                        />
                        <div className="mt-2 flex justify-end gap-2">
                          <button type="button" className={btnSecondary} onClick={() => setOpenNotes(null)}>{editable ? 'Cancel' : 'Close'}</button>
                          {editable && <button type="button" className={btnPrimary} onClick={() => saveNotes(idx)}>Save notes</button>}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {editable && (
          <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              {sum.readyToSubmit
                ? 'All standards are scored. Submitting sends your self assessment to peer review and locks the scores.'
                : 'Give every standard a score of at least 1 to submit for peer review.'}
            </p>
            <button type="button" className={btnPrimary} disabled={!sum.readyToSubmit} onClick={() => setConfirmSubmit(true)}>
              <i className="bi bi-send" />Submit for Peer Review
            </button>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={confirmSubmit}
        title="Submit for peer review?"
        message={`Your score is ${sum.total} / ${sum.max} with ${sum.complete} of ${data.standards.length} standards complete. After submitting, scores and notes are locked while the review takes place.`}
        confirmLabel="Submit"
        onConfirm={doSubmit}
        onCancel={() => setConfirmSubmit(false)}
      />
    </AppShell>
  );
}
