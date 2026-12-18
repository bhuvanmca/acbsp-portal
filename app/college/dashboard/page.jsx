'use client';

import CollegePage from '@/components/CollegePage';
import { Badge, Card, CardTitle, KpiCard, LifecycleStepper, ProgressBar, StepTracker, ViewAllLink } from '@/components/ui';
import { ACTIVITY_TYPES, STANDARD_TONE, assessmentSummary, canEditAssessment, formatDate, sortedActivity } from '@/lib/data';
import {
  APP_STEPS, CURRENT_CYCLE, applicationStep, criteriaSummary, formatMoney, paymentSummary, pct,
  profileCompletion, weightedScore,
} from '@/lib/college';

function Dashboard({ session, data, inst }) {
  const col = data.college;
  const sum = assessmentSummary(data);
  const progress = inst ? inst.progress : sum.pct;
  const editable = canEditAssessment(inst);
  const myActivity = sortedActivity(data).filter((a) => a.institutionId === session.institutionId).slice(0, 5);
  const crit = criteriaSummary(col.criteria);
  const step = applicationStep(data, inst);
  const pay = paymentSummary(col.invoices.filter((i) => i.cycle === CURRENT_CYCLE));
  const docsThisYear = col.documents.filter((d) => d.cycle === CURRENT_CYCLE).length;
  const app = col.application.active;

  return (
    <>
      {!editable && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-info-ink/30 bg-info-bg px-5 py-4 text-info-ink">
          <i className="bi bi-send-check-fill mt-0.5 text-lg" />
          <div>
            <div className="font-semibold">Self assessment submitted</div>
            <div className="text-sm">Your institution is at the <strong>{inst.stage}</strong> stage. Scores are locked while the review takes place.</div>
          </div>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Profile completion" value={`${profileCompletion(col.profile)}%`} icon="bi-bank" tone="info" href="/college/profile" />
        <KpiCard label="Accreditation status" value={inst ? inst.status : '—'} icon="bi-patch-check" tone="success" href="/college/results" />
        <KpiCard label="Application status" value={APP_STEPS[step]} icon="bi-send" tone="warning" href="/college/application" />
        <KpiCard label="Framework criteria completed" value={`${crit.completed} / ${crit.total}`} icon="bi-diagram-3" tone="success" href="/college/framework" />
        <KpiCard label={`Documents uploaded (${CURRENT_CYCLE})`} value={docsThisYear} icon="bi-folder2-open" tone="info" href="/college/documentation" />
        <KpiCard label="AI self-assessment average" value={pct(weightedScore(col.criteria, 'ai'))} icon="bi-stars" tone="neutral" href="/college/ai-assessment" />
        <KpiCard label="Reviewer evaluation score" value={pct(weightedScore(col.criteria, 'reviewerScore'))} icon="bi-clipboard-data" tone="info" href="/college/results" />
        <KpiCard label="Payments due" value={pay.outstanding ? formatMoney(pay.outstanding) : 'All paid'} icon="bi-credit-card" tone={pay.outstanding ? 'warning' : 'success'} href="/college/payments" />
      </div>

      <Card className="mb-6">
        <CardTitle icon="bi-send" action={<ViewAllLink href="/college/application">View application</ViewAllLink>}>
          {app ? `Application ${app.id} (${app.type})` : 'Accreditation Application'}
        </CardTitle>
        <StepTracker steps={APP_STEPS} current={step} complete={step === APP_STEPS.length - 1} />
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle icon="bi-signpost-split">Accreditation Lifecycle</CardTitle>
          <LifecycleStepper stage={inst ? inst.stage : 'Self Assessment'} />
          <div className="mt-6"><ProgressBar value={progress} height="h-2.5" /></div>
          <div className="mt-2 text-sm text-muted">
            Overall progress: {progress}% (current stage: {inst ? inst.stage : 'Self Assessment'})
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="text-[13px] font-medium text-muted">Self Assessment Score</div>
            <div className="mt-1 text-4xl font-extrabold tabular-nums text-ink">{sum.total} / {sum.max}</div>
            <div className="text-sm text-muted">{sum.pct}% of the maximum score</div>
          </div>
          <div className="mt-4"><ProgressBar value={sum.pct} /></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle icon="bi-clipboard-check" action={<ViewAllLink href="/college/self-assessment">{editable ? 'Open Self Assessment' : 'View Self Assessment'}</ViewAllLink>}>
            Standards
          </CardTitle>
          <div className="mb-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-success-bg p-3"><div className="text-2xl font-extrabold tabular-nums text-success-ink">{sum.complete}</div><div className="text-xs font-medium text-success-ink">Complete</div></div>
            <div className="rounded-xl bg-warning-bg p-3"><div className="text-2xl font-extrabold tabular-nums text-warning-ink">{sum.inProgress}</div><div className="text-xs font-medium text-warning-ink">In Progress</div></div>
            <div className="rounded-xl bg-neutral-bg p-3"><div className="text-2xl font-extrabold tabular-nums text-neutral-ink">{sum.notStarted}</div><div className="text-xs font-medium text-neutral-ink">Not Started</div></div>
          </div>
          <ul className="divide-y divide-line">
            {data.standards.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate text-sm text-ink"><span className="mr-2 tabular-nums text-muted">{s.id}.</span>{s.title}</span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="text-sm font-semibold tabular-nums text-ink">{s.score}/{s.max}</span>
                  <Badge tone={STANDARD_TONE[s.status]}>{s.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardTitle icon="bi-clock-history">Your Activity</CardTitle>
          {myActivity.length === 0 ? (
            <p className="text-sm text-muted">No activity yet.</p>
          ) : (
            <ol className="relative ml-1.5 border-l border-line">
              {myActivity.map((a) => (
                <li className="mb-5 ml-5 last:mb-0" key={a.id}>
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-teal-500" aria-hidden="true" />
                  <div className="text-sm text-ink">{a.text}</div>
                  <div className="text-xs text-muted">{formatDate(a.when)} · {(ACTIVITY_TYPES[a.type] || ACTIVITY_TYPES.system).label}</div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}

export default function CollegeDashboard() {
  return (
    <CollegePage
      title={(inst) => (inst ? inst.name : 'Institution Dashboard')}
      subtitle="Your accreditation progress, compliance and performance"
      Body={Dashboard}
    />
  );
}
