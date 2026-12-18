'use client';

import { useState } from 'react';
import Link from 'next/link';
import CollegePage, { Notice, PageHeader, useQueryParam } from '@/components/CollegePage';
import { Badge, Card, EmptyState, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls } from '@/components/ui';
import { Modal, notify } from '@/components/overlays';
import { canEditAssessment } from '@/lib/data';
import {
  CRITERION_TONE, CURRENT_CYCLE, FRAMEWORK_NAME, STANDARD_WEIGHTS, addRequiredDoc, criteriaSummary, criterionStatus,
  docMatches, evidenceFor, saveCriterion,
} from '@/lib/college';

function ResponseModal({ c, onClose, onSave }) {
  const [f, setF] = useState({ response: c.response, owner: c.owner, selfScore: c.selfScore === null ? '' : String(c.selfScore) });
  const [err, setErr] = useState('');
  function submit(e) {
    e.preventDefault();
    const n = f.selfScore === '' ? null : Number(f.selfScore);
    if (n !== null && (!Number.isFinite(n) || n < 0 || n > 100)) { setErr('Self score must be a number from 0 to 100.'); return; }
    onSave({ response: f.response.trim(), owner: f.owner.trim(), selfScore: n });
  }
  return (
    <Modal open wide title={`Edit response · ${c.id} ${c.title}`} icon="bi-pencil-square" onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Cancel</button><button type="submit" form="respForm" className={btnPrimary}>Save response</button></>}>
      <form id="respForm" onSubmit={submit} className="space-y-4">
        <div><label htmlFor="crResponse" className={fieldLabel}>Institution response</label>
          <textarea id="crResponse" rows={6} className={`${inputCls} h-auto py-2`} value={f.response} onChange={(e) => setF({ ...f, response: e.target.value })} placeholder="Explain how the institution meets this criterion, with evidence and figures." autoFocus /></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label htmlFor="crOwner" className={fieldLabel}>Responsible office</label><input id="crOwner" className={inputCls} value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} /></div>
          <div><label htmlFor="crScore" className={fieldLabel}>Self score (0–100)</label><input id="crScore" inputMode="numeric" className={inputCls} value={f.selfScore} onChange={(e) => { setF({ ...f, selfScore: e.target.value }); setErr(''); }} />{err && <p className={fieldError}>{err}</p>}</div>
        </div>
      </form>
    </Modal>
  );
}

function DocModal({ c, onClose, onSave }) {
  const [name, setName] = useState('');
  const [required, setRequired] = useState(true);
  const [err, setErr] = useState('');
  function submit(e) {
    e.preventDefault();
    if (name.trim().length < 3) { setErr('Please enter the document name.'); return; }
    if (c.requiredDocs.some((r) => r.name.toLowerCase() === name.trim().toLowerCase())) { setErr('This document is already listed.'); return; }
    onSave(name.trim(), required);
  }
  return (
    <Modal open title={`Add required document · ${c.id}`} icon="bi-file-earmark-plus" onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Cancel</button><button type="submit" form="docReqForm" className={btnPrimary}>Add document</button></>}>
      <form id="docReqForm" onSubmit={submit} className="space-y-4">
        <div><label htmlFor="rdName" className={fieldLabel}>Document name</label><input id="rdName" className={inputCls} value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} placeholder="e.g. Succession Plan" autoFocus />{err && <p className={fieldError}>{err}</p>}</div>
        <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-accent" checked={required} onChange={(e) => setRequired(e.target.checked)} />Required (unchecked = optional)</label>
      </form>
    </Modal>
  );
}

function Score({ label, value, tone }) {
  return <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}: {value === null || value === undefined ? '—' : value}</span>;
}

function Framework({ session, data, update, inst, readOnly }) {
  const crit = data.college.criteria;
  const [q, setQ] = useQueryParam('q');
  const [std, setStd] = useState('all');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState(null);
  const [addingDoc, setAddingDoc] = useState(null);
  const editable = canEditAssessment(inst) && !readOnly;
  const sum = criteriaSummary(crit);

  const shown = crit.filter((c) => (std === 'all' || c.standardId === Number(std))
    && (status === 'all' || criterionStatus(c) === status)
    && `${c.id} ${c.title} ${c.description}`.toLowerCase().includes(q.trim().toLowerCase()));

  function saveResponse(fields) {
    const id = editing.id;
    if (update((d) => saveCriterion(d, id, fields, session.institutionId))) notify(`Response saved for ${id}.`);
    setEditing(null);
  }
  function saveDoc(name, required) {
    const id = addingDoc.id;
    if (update((d) => addRequiredDoc(d, id, name, required))) notify(`${name} added to ${id}.`);
    setAddingDoc(null);
  }

  return (
    <>
      <PageHeader crumb="Framework & Criteria" title="Framework & Criteria Workspace" />
      {!editable && !readOnly && <Notice icon="bi-lock-fill">The self assessment has been submitted, so responses are locked. You can still read them.</Notice>}

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div><label htmlFor="fwSearch" className={fieldLabel}>Search</label><input id="fwSearch" type="search" className={inputCls} placeholder="Criterion number or title" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div><label htmlFor="fwStd" className={fieldLabel}>Standard</label>
            <select id="fwStd" className={inputCls} value={std} onChange={(e) => setStd(e.target.value)}>
              <option value="all">All standards</option>
              {data.standards.map((s) => <option key={s.id} value={s.id}>{s.id}. {s.title}</option>)}
            </select></div>
          <div><label htmlFor="fwStatus" className={fieldLabel}>Status</label>
            <select id="fwStatus" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>{['Completed', 'In Progress', 'Not Started'].map((s) => <option key={s}>{s}</option>)}
            </select></div>
          <div className="text-sm"><span className={fieldLabel}>Framework</span><div className="text-ink">{FRAMEWORK_NAME}</div><div className="text-muted">{sum.completed} of {sum.total} criteria completed · {CURRENT_CYCLE}</div></div>
        </div>
      </Card>

      {shown.length === 0 ? <Card><EmptyState icon="bi-diagram-3" title="No criteria match these filters" /></Card> : (
        <div className="space-y-5">
          {shown.map((c) => {
            const st = criterionStatus(c);
            const standard = data.standards.find((s) => s.id === c.standardId);
            const evidence = evidenceFor(data, c);
            return (
              <Card key={c.id} className="p-0!">
                <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <span className="rounded-md bg-navy-900 px-2 py-0.5 text-xs font-bold text-white dark:bg-subtle dark:text-ink">STD-{c.standardId} ({STANDARD_WEIGHTS[c.standardId]}%)</span>
                    <h3 className="font-semibold text-ink">{c.id} · {c.title}</h3>
                    <span className="text-xs text-muted">{standard ? standard.title : ''}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={CRITERION_TONE[st]}>{st}</Badge>
                    {editable && <button type="button" className={btnPrimary} onClick={() => setEditing(c)} aria-label={`Edit response for ${c.id}`}><i className="bi bi-pencil-square" />Edit response</button>}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-2">
                  <div className="space-y-3 text-sm">
                    <div><div className="font-semibold text-ink"><i className="bi bi-info-circle mr-1 text-accent-ink" />Description</div><p className="text-muted">{c.description}</p></div>
                    <div><div className="font-semibold text-ink"><i className="bi bi-check2-square mr-1 text-accent-ink" />Evaluation guidelines</div><p className="text-muted">{c.guidelines}</p></div>
                    <div><div className="font-semibold text-ink"><i className="bi bi-diagram-2 mr-1 text-accent-ink" />Sub-criteria</div><ul className="list-disc pl-5 text-muted">{c.subCriteria.map((s) => <li key={s}>{s}</li>)}</ul></div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between"><span className="font-semibold text-ink"><i className="bi bi-file-earmark-text mr-1 text-accent-ink" />Required documents</span>
                        {editable && <button type="button" className="text-xs font-semibold text-link hover:underline" onClick={() => setAddingDoc(c)}><i className="bi bi-plus" />Add required doc</button>}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {c.requiredDocs.map((r) => {
                          const have = evidence.some((d) => docMatches(d, r.name));
                          return <span key={r.name} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${have ? 'border-success-ink/30 bg-success-bg text-success-ink' : 'border-line text-muted'}`}><i className={`bi ${have ? 'bi-check-circle-fill' : 'bi-circle'}`} />{r.name}{!r.required && ' (optional)'}</span>;
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="rounded-xl border border-line p-3">
                      <div className="mb-1 flex items-center justify-between"><span className="font-semibold text-ink"><i className="bi bi-chat-square-text mr-1 text-accent-ink" />Institution response</span>{c.owner && <span className="rounded bg-subtle px-2 py-0.5 text-[11px] text-muted">{c.owner}</span>}</div>
                      <p className={c.response ? 'text-ink' : 'italic text-muted'}>{c.response || 'No response yet.'}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Score label="Self score" value={c.selfScore} tone="bg-neutral-bg text-neutral-ink" />
                      <Score label="AI (simulated)" value={c.ai ? c.ai.score : null} tone="bg-success-bg text-success-ink" />
                      <Score label="Reviewer score" value={c.reviewerScore} tone="bg-info-bg text-info-ink" />
                    </div>
                    <div>
                      <div className="mb-1.5 font-semibold text-ink"><i className="bi bi-paperclip mr-1 text-accent-ink" />Evidence attachments ({evidence.length})</div>
                      {evidence.length ? <div className="flex flex-wrap gap-1.5">{evidence.map((d) => <Link key={d.id} href={`/college/documentation?q=${encodeURIComponent(d.name)}`} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-xs text-link hover:bg-subtle"><i className="bi bi-file-earmark" />{d.name}</Link>)}</div> : <p className="text-muted">No evidence uploaded for {CURRENT_CYCLE}.</p>}
                    </div>
                    {c.reviewerComment && (
                      <div className="rounded-xl border-l-4 border-info-ink bg-info-bg p-3 text-info-ink"><div className="font-semibold"><i className="bi bi-chat-left-quote mr-1" />Reviewer comments</div><p className="text-ink">{c.reviewerComment}</p></div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {editing && <ResponseModal c={editing} onClose={() => setEditing(null)} onSave={saveResponse} />}
      {addingDoc && <DocModal c={addingDoc} onClose={() => setAddingDoc(null)} onSave={saveDoc} />}
    </>
  );
}

export default function FrameworkPage() {
  return <CollegePage module="framework" title="Framework & Criteria" subtitle="ACBSP standards, criteria, responses and evidence" Body={Framework} />;
}
