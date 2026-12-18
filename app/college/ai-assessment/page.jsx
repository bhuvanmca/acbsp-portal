'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import CollegePage, { Notice, PageHeader } from '@/components/CollegePage';
import { Badge, Card, CardTitle, ProgressBar, btnPrimary, btnSecondary, fieldLabel, inputCls, th, td } from '@/components/ui';
import { notify } from '@/components/overlays';
import { canEditAssessment } from '@/lib/data';
import { DOC_STATUS_TONE, addDocument, evaluateCriterion, evidenceFor, saveEvaluation, today, weightedScore } from '@/lib/college';

const PARAMS = [
  ['relevance', 'Response relevance'],
  ['evidence', 'Evidence availability'],
  ['quality', 'Documentation quality'],
  ['compliance', 'Compliance alignment'],
];

function List({ icon, tone, title, items, empty }) {
  return (
    <div>
      <div className={`mb-1 flex items-center gap-1.5 text-sm font-semibold ${tone}`}><i className={`bi ${icon}`} />{title}</div>
      {items.length ? <ul className="list-disc space-y-0.5 pl-5 text-sm text-ink">{items.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-sm text-muted">{empty}</p>}
    </div>
  );
}

function AiAssessment({ session, data, update, inst, readOnly, actor }) {
  const crit = data.college.criteria;
  const [id, setId] = useState(crit[0].id);
  const c = crit.find((x) => x.id === id) || crit[0];
  const [response, setResponse] = useState(c.response);
  const fileRef = useRef(null);
  useEffect(() => { setResponse(c.response); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const editable = canEditAssessment(inst) && !readOnly;
  const evidence = evidenceFor(data, c);
  const result = c.ai;
  const avg = weightedScore(crit, 'ai');
  const evaluated = crit.filter((x) => x.ai).length;

  function run() {
    if (readOnly) { notify(`Read-only access: ${actor.name} cannot make changes.`, 'error'); return; }
    const text = editable ? response : c.response;
    if (!text.trim()) { notify('Write an institutional response before running the evaluation.', 'error'); return; }
    let score;
    if (update((d) => { const r = evaluateCriterion(d, d.college.criteria.find((x) => x.id === c.id), text); score = r.score; saveEvaluation(d, c.id, text, r, session.institutionId); })) {
      notify(`Simulated AI score for ${c.id}: ${score} / 100.`);
    }
  }

  function attach(files) {
    const f = files[0];
    if (!f) return;
    const doc = { name: f.name, size: f.size, dataUrl: null, description: `Evidence for ${c.id} ${c.title}`, criterionId: c.id, cycle: data.college.application.active ? data.college.application.active.cycle : '2026-2027', uploadedBy: actor.name, uploadedAt: today() };
    if (update((d) => addDocument(d, doc, session.institutionId))) notify(`${f.name} attached to ${c.id}. Run the evaluation again to update the score.`);
  }

  return (
    <>
      <PageHeader crumb="AI Self-Assessment" title="AI-assisted Self-Assessment (simulated)" />
      <Notice tone="warning" icon="bi-exclamation-triangle-fill">
        <strong>Simulated evaluation:</strong> scores, strengths and recommendations come from simple rules that run in your browser
        (keyword match, evidence uploaded, length and figures in the response). They are indicative only and are not ACBSP decisions.
      </Notice>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card><div className="text-[13px] text-muted">Criteria evaluated</div><div className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{evaluated} / {crit.length}</div></Card>
        <Card><div className="text-[13px] text-muted">Weighted AI average</div><div className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{avg === null ? '—' : `${avg} / 100`}</div></Card>
        <Card className="col-span-2"><div className="text-[13px] text-muted">Progress</div><div className="mt-3"><ProgressBar value={Math.round((evaluated / crit.length) * 100)} /></div><div className="mt-1 text-xs text-muted">Run the evaluation on each criterion after writing the response.</div></Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon="bi-pencil-square">1. Institutional response and evidence</CardTitle>
          <label htmlFor="aiCrit" className={fieldLabel}>Criterion</label>
          <select id="aiCrit" className={`${inputCls} mb-3`} value={id} onChange={(e) => setId(e.target.value)}>
            {crit.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.title}{x.ai ? ` (${x.ai.score})` : ''}</option>)}
          </select>
          <div className="mb-3 rounded-xl bg-subtle p-3 text-sm">
            <div className="font-semibold text-ink">{c.id}: {c.title}</div>
            <p className="text-muted">{c.description}</p>
            <p className="mt-1 text-xs text-accent-ink">Required evidence: {c.requiredDocs.map((r) => r.name).join(', ')}</p>
          </div>
          <label htmlFor="aiResponse" className={fieldLabel}>Institutional response</label>
          <textarea id="aiResponse" rows={7} className={`${inputCls} h-auto py-2`} value={response} readOnly={!editable} onChange={(e) => setResponse(e.target.value)} placeholder="Describe how the institution meets the criterion, with figures and evidence." />
          {!editable && !readOnly && <p className="mt-1 text-xs text-muted"><i className="bi bi-lock mr-1" />Responses are locked after the self assessment is submitted.</p>}
          <div className="mt-3">
            <div className={fieldLabel}>Mapped evidence documents</div>
            <div className="flex flex-wrap gap-1.5">
              {evidence.length ? evidence.map((d) => (
                <span key={d.id} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs text-ink"><i className="bi bi-file-earmark text-accent-ink" />{d.name}<Badge tone={DOC_STATUS_TONE[d.status]}>{d.status}</Badge></span>
              )) : <span className="text-sm text-muted">No evidence uploaded yet.</span>}
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="button" className={btnSecondary} disabled={readOnly} onClick={() => fileRef.current?.click()}><i className="bi bi-paperclip" />Attach supporting file</button>
            <button type="button" className={`${btnPrimary} flex-1`} onClick={run}><i className="bi bi-stars" />{result ? 'Re-evaluate' : 'Run simulated AI evaluation'}</button>
          </div>
          <input ref={fileRef} type="file" className="hidden" aria-label="Attach supporting file" onChange={(e) => { attach(e.target.files); e.target.value = ''; }} />
        </Card>

        <Card>
          <CardTitle icon="bi-clipboard-data">2. Evaluation summary and recommendations</CardTitle>
          {!result ? (
            <div className="flex flex-col items-center py-12 text-center text-muted">
              <i className="bi bi-stars mb-2 text-3xl text-accent-ink" />
              <div className="font-semibold text-ink">Not evaluated yet</div>
              <p className="text-sm">Run the simulated evaluation to see a score and recommendations for {c.id}.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-navy-900 p-4 text-white">
                <div><div className="text-xs text-slate-300">Simulated overall score</div><div className="text-3xl font-extrabold tabular-nums">{result.score} / 100</div></div>
                <div className="text-right text-xs text-slate-300"><span className="rounded-full bg-teal-500/20 px-2 py-0.5 font-semibold text-cyan-300">Indicative</span><div className="mt-1">{new Date(result.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</div></div>
              </div>
              {c.response !== response && editable && <p className="text-xs text-warning-ink"><i className="bi bi-exclamation-circle mr-1" />The response has changed since this evaluation. Re-evaluate to update.</p>}
              <table className="w-full text-sm">
                <thead className="border-y border-line bg-subtle"><tr><th className={th}>Parameter</th><th className={`${th} text-right`}>Score</th></tr></thead>
                <tbody className="divide-y divide-line">{PARAMS.map(([k, label]) => <tr key={k}><td className={`${td} text-ink`}>{label}</td><td className={`${td} text-right font-semibold tabular-nums text-ink`}>{result.params[k]} / 100</td></tr>)}</tbody>
              </table>
              <List icon="bi-check-circle-fill" tone="text-success-ink" title="Strengths" items={result.strengths} empty="No clear strengths found yet." />
              <List icon="bi-exclamation-triangle-fill" tone="text-warning-ink" title="Areas for improvement" items={result.improvements} empty="No issues found." />
              <List icon="bi-file-earmark-x-fill" tone="text-danger-ink" title="Missing evidence" items={result.missing} empty="All listed evidence documents were found." />
              <List icon="bi-lightbulb-fill" tone="text-info-ink" title="Recommended actions" items={result.actions} empty="—" />
              <Link href="/college/documentation" className="inline-flex items-center gap-1 text-sm font-semibold text-link hover:underline">Manage evidence in Documentation<i className="bi bi-arrow-right" /></Link>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

export default function AiAssessmentPage() {
  return <CollegePage module="ai" title="AI Self-Assessment" subtitle="Simulated, rule-based evaluation of criterion responses" Body={AiAssessment} />;
}
