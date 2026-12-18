'use client';

import { useEffect, useRef, useState } from 'react';
import CollegePage, { Notice, PageHeader, useQueryParam } from '@/components/CollegePage';
import { Badge, Card, CardTitle, EmptyState, btnIcon, btnPrimary, btnSecondary, fieldLabel, inputCls, td, th } from '@/components/ui';
import { ConfirmDialog, Modal, notify } from '@/components/overlays';
import { formatDate } from '@/lib/data';
import { downloadDataUrl, downloadFile } from '@/lib/download';
import {
  CURRENT_CYCLE, CYCLES, DOC_STATUS_TONE, addDocument, deleteDocument, formatBytes, missingDocuments, replaceDocument, today,
} from '@/lib/college';

const MAX_STORED = 300 * 1000; // files up to 300 KB are kept in the browser so they can be downloaded again
const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.csv,.txt';

function readFile(file) {
  return new Promise((resolve) => {
    if (file.size > MAX_STORED) { resolve({ name: file.name, size: file.size, dataUrl: null }); return; }
    const r = new FileReader();
    r.onload = () => resolve({ name: file.name, size: file.size, dataUrl: r.result });
    r.onerror = () => resolve({ name: file.name, size: file.size, dataUrl: null });
    r.readAsDataURL(file);
  });
}

// Browsers refuse PDFs from data: URLs in frames, so show it from a blob URL.
function PdfPreview({ dataUrl, title }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null;
    fetch(dataUrl).then((res) => res.blob()).then((b) => { u = URL.createObjectURL(b); setUrl(u); }).catch(() => {});
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [dataUrl]);
  return url ? <iframe title={title} src={url} className="h-80 w-full rounded-lg border border-line" /> : null;
}

function fileIcon(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'bi-file-earmark-pdf text-danger-ink';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'bi-file-earmark-spreadsheet text-success-ink';
  if (['doc', 'docx', 'txt'].includes(ext)) return 'bi-file-earmark-word text-info-ink';
  if (['png', 'jpg', 'jpeg'].includes(ext)) return 'bi-file-earmark-image text-warning-ink';
  return 'bi-file-earmark text-muted';
}

function Documentation({ session, data, update, readOnly, actor }) {
  const col = data.college;
  const [q, setQ] = useQueryParam('q');
  const [cycle, setCycle] = useState(CURRENT_CYCLE);
  const [criterionId, setCriterionId] = useState(col.criteria[0].id);
  const [description, setDescription] = useState('');
  const [drag, setDrag] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const inputRef = useRef(null);
  const replaceRef = useRef(null);
  const [replacing, setReplacing] = useState(null);

  const docs = col.documents.filter((d) => d.cycle === cycle && `${d.name} ${d.description} ${d.criterionId}`.toLowerCase().includes(q.trim().toLowerCase()));
  const missing = missingDocuments(data, cycle);
  const critTitle = (id) => (col.criteria.find((c) => c.id === id) || {}).title || '';

  async function upload(files) {
    if (readOnly) { notify(`Read-only access: ${actor.name} cannot make changes.`, 'error'); return; }
    const list = [...files];
    if (!list.length) return;
    const read = await Promise.all(list.map(readFile));
    const ok = update((d) => read.forEach((f) => addDocument(d, {
      name: f.name, size: f.size, dataUrl: f.dataUrl, description: description.trim() || 'Supporting evidence',
      criterionId, cycle, uploadedBy: actor.name, uploadedAt: today(),
    }, session.institutionId)));
    if (ok) {
      notify(`${read.length} file${read.length === 1 ? '' : 's'} uploaded for criterion ${criterionId}.`);
      setDescription('');
      if (read.some((f) => !f.dataUrl)) notify('Files over 300 KB keep their details only, not the file itself.', 'error');
    }
  }

  async function onReplace(files) {
    const f = files[0];
    if (!f || !replacing) return;
    const read = await readFile(f);
    const doc = replacing;
    if (update((d) => replaceDocument(d, doc.id, read, actor.name, session.institutionId))) notify(`New version of ${doc.name} uploaded.`);
    setReplacing(null);
  }

  function download(d) {
    if (d.dataUrl) downloadDataUrl(d.name, d.dataUrl);
    else downloadFile(`${d.name}.txt`, `${d.name}\n\nThis demo stores document details only for this file.\nCriterion: ${d.criterionId} ${critTitle(d.criterionId)}\nVersion: v${d.version}\nUploaded by: ${d.uploadedBy} on ${d.uploadedAt}\nStatus: ${d.status}\nDescription: ${d.description}\n`);
  }

  function remove(d) {
    if (update((x) => deleteDocument(x, d.id, session.institutionId))) notify(`${d.name} deleted.`);
    setConfirm(null);
  }

  const isImage = viewing && viewing.dataUrl && viewing.dataUrl.startsWith('data:image');
  const isPdf = viewing && viewing.dataUrl && viewing.dataUrl.startsWith('data:application/pdf');

  return (
    <>
      <PageHeader crumb="Documentation" title="Year-wise Documentation Management">
        <select aria-label="Academic year" className={`${inputCls} w-auto`} value={cycle} onChange={(e) => setCycle(e.target.value)}>
          {CYCLES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </PageHeader>
      <Notice tone="warning" icon="bi-hdd">
        <strong>Browser storage:</strong> documents are saved in this browser. Files up to 300 KB are stored in full; for larger files only the details are kept.
      </Notice>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle icon="bi-cloud-upload">Upload and map supporting evidence</CardTitle>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label htmlFor="docCrit" className={fieldLabel}>Map to criterion</label>
              <select id="docCrit" className={inputCls} value={criterionId} onChange={(e) => setCriterionId(e.target.value)} disabled={readOnly}>
                {col.criteria.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
              </select></div>
            <div><label htmlFor="docDesc" className={fieldLabel}>Description</label><input id="docDesc" className={inputCls} placeholder="Brief description of the evidence" value={description} onChange={(e) => setDescription(e.target.value)} disabled={readOnly} /></div>
          </div>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
            className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${drag ? 'border-accent bg-success-bg' : 'border-line bg-subtle hover:border-accent'}`}
          >
            <i className="bi bi-cloud-arrow-up text-3xl text-accent-ink" />
            <span className="mt-2 font-semibold text-ink">Drag and drop files here or click to browse</span>
            <span className="text-xs text-muted">PDF, Word, Excel, PowerPoint, images · saved to {cycle}</span>
          </button>
          <input ref={inputRef} type="file" multiple accept={ACCEPT} className="hidden" aria-label="Upload files" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
          <input ref={replaceRef} type="file" accept={ACCEPT} className="hidden" aria-label="Upload new version" onChange={(e) => { onReplace(e.target.files); e.target.value = ''; }} />
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle icon="bi-folder-x" action={<Badge tone={missing.some((m) => m.required) ? 'danger' : 'success'}>{missing.length} missing</Badge>}>Missing documents</CardTitle>
          {missing.length === 0 ? <p className="text-sm text-success-ink"><i className="bi bi-check-circle-fill mr-1" />Every listed document is uploaded for {cycle}.</p> : (
            <ul className="max-h-72 divide-y divide-line overflow-y-auto pr-1">
              {missing.map((m) => (
                <li key={`${m.criterionId}-${m.name}`} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <button type="button" className="min-w-0 truncate text-left text-ink hover:text-link" onClick={() => { setCriterionId(m.criterionId); setDescription(m.name); }} title="Select this criterion for upload">
                    <span className="font-semibold">{m.criterionId}</span> {m.name}
                  </button>
                  <Badge tone={m.required ? 'danger' : 'neutral'}>{m.required ? 'Required' : 'Optional'}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-0!">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 font-semibold text-ink"><i className="bi bi-archive text-accent-ink" />Evidence repository · {cycle}</h2>
          <input type="search" aria-label="Filter documents" className={`${inputCls} sm:max-w-xs`} placeholder="Filter documents…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {docs.length === 0 ? <EmptyState icon="bi-folder2-open" title="No documents">Nothing uploaded for {cycle}{q ? ' matches your filter' : ''}.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px]">
              <thead className="border-y border-line bg-subtle"><tr><th className={`${th} pl-5`}>Document</th><th className={th}>Criterion</th><th className={th}>Version & size</th><th className={th}>Uploaded by</th><th className={th}>Status</th><th className={`${th} pr-5 text-right`}>Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {docs.map((d) => (
                  <tr key={d.id} className="text-sm transition-colors hover:bg-subtle">
                    <td className={`${td} pl-5`}><div className="flex items-start gap-2"><i className={`bi ${fileIcon(d.name)} text-lg`} /><div><div className="font-semibold text-ink">{d.name}</div><div className="text-xs text-muted">{d.description}</div></div></div></td>
                    <td className={td}><span className="mr-1 rounded bg-subtle px-1.5 text-xs font-bold text-ink">{d.criterionId}</span><span className="text-xs text-muted">{critTitle(d.criterionId)}</span></td>
                    <td className={`${td} tabular-nums text-ink`}>v{d.version}<div className="text-xs text-muted">{formatBytes(d.size)}</div></td>
                    <td className={`${td} text-ink`}>{d.uploadedBy}<div className="text-xs text-muted">{formatDate(d.uploadedAt)}</div></td>
                    <td className={td}><Badge tone={DOC_STATUS_TONE[d.status]}>{d.status}</Badge></td>
                    <td className={`${td} pr-5`}>
                      <div className="flex justify-end gap-1">
                        <button type="button" className={btnIcon} title="View" aria-label={`View ${d.name}`} onClick={() => setViewing(d)}><i className="bi bi-eye" /></button>
                        <button type="button" className={btnIcon} title="Download" aria-label={`Download ${d.name}`} onClick={() => download(d)}><i className="bi bi-download" /></button>
                        <button type="button" className={btnIcon} title="Upload new version" aria-label={`Upload new version of ${d.name}`} disabled={readOnly} onClick={() => { setReplacing(d); replaceRef.current?.click(); }}><i className="bi bi-arrow-repeat" /></button>
                        <button type="button" className={`${btnIcon} hover:text-danger-ink`} title="Delete" aria-label={`Delete ${d.name}`} disabled={readOnly} onClick={() => setConfirm(d)}><i className="bi bi-trash" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!viewing} wide title={viewing ? viewing.name : ''} icon="bi-file-earmark-text" onClose={() => setViewing(null)}
        footer={viewing && <><button type="button" className={btnSecondary} onClick={() => setViewing(null)}>Close</button><button type="button" className={btnPrimary} onClick={() => download(viewing)}><i className="bi bi-download" />Download</button></>}>
        {viewing && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3">
              <div><dt className="text-muted">Criterion</dt><dd className="text-ink">{viewing.criterionId} · {critTitle(viewing.criterionId)}</dd></div>
              <div><dt className="text-muted">Status</dt><dd><Badge tone={DOC_STATUS_TONE[viewing.status]}>{viewing.status}</Badge></dd></div>
              <div><dt className="text-muted">Version</dt><dd className="text-ink">v{viewing.version} · {formatBytes(viewing.size)}</dd></div>
              <div><dt className="text-muted">Uploaded</dt><dd className="text-ink">{viewing.uploadedBy}, {formatDate(viewing.uploadedAt)}</dd></div>
              <div className="col-span-2"><dt className="text-muted">Description</dt><dd className="text-ink">{viewing.description}</dd></div>
            </dl>
            {isImage && <img src={viewing.dataUrl} alt={viewing.name} className="max-h-80 rounded-lg border border-line" />}
            {isPdf && <PdfPreview title={viewing.name} dataUrl={viewing.dataUrl} />}
            {!viewing.dataUrl && <p className="rounded-lg bg-subtle p-3 text-muted"><i className="bi bi-info-circle mr-1" />Preview is not available: only the document details are stored in this demo.</p>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!confirm} danger title="Delete document?" confirmLabel="Delete document"
        message={confirm ? `${confirm.name} (v${confirm.version}) will be removed from the ${confirm.cycle} repository.` : ''}
        onConfirm={() => remove(confirm)} onCancel={() => setConfirm(null)} />
    </>
  );
}

export default function DocumentationPage() {
  return <CollegePage module="documentation" title="Documentation" subtitle="Upload, map and track evidence for each academic year" Body={Documentation} />;
}
