'use client';

import { useState } from 'react';
import CollegePage, { Notice, PageHeader } from '@/components/CollegePage';
import { BarChart } from '@/components/charts';
import { Badge, Card, CardTitle, ProgressBar, btnPrimary, btnSecondary, td, th } from '@/components/ui';
import { notify } from '@/components/overlays';
import { formatDate } from '@/lib/data';
import { downloadFile, esc, htmlDocument } from '@/lib/download';
import { STANDARD_WEIGHTS, currentResult, pct, today } from '@/lib/college';

function certificateHtml(profile, r) {
  return htmlDocument(`Accreditation certificate ${r.certificateNo}`, `
    <div class="cert"><div class="muted">ACBSP Accreditation Portal · demonstration certificate</div>
    <h1>Certificate of Accreditation</h1><div>This certifies that</div><div class="big">${esc(profile.name)}</div>
    <div>has been accredited under the <strong>${esc(r.framework)}</strong></div>
    <p>Final score <strong>${esc(pct(r.score))}</strong> · valid ${esc(r.validFrom)} to ${esc(r.validTo)}</p>
    <p class="muted">Certificate no. ${esc(r.certificateNo)} · decided ${esc(r.decidedOn)}</p></div>`);
}

function weighted(standards) {
  let t = 0; let w = 0;
  Object.entries(STANDARD_WEIGHTS).forEach(([id, wt]) => { if (standards[id] !== null && standards[id] !== undefined) { t += standards[id] * wt; w += wt; } });
  return w ? Math.round((t / w) * 10) / 10 : null;
}

function Results({ data, inst }) {
  const col = data.college;
  const cur = currentResult(data, inst);
  const prior = col.priorResult;
  const [view, setView] = useState(cur.certified ? 'current' : 'prior');

  const certified = cur.certified
    ? { ...cur, validFrom: today(), validTo: `${Number(today().slice(0, 4)) + 7}-06-30`, decidedOn: today(), certificateNo: `ACBSP-${today().slice(0, 4)}-${col.profile.code}` }
    : null;
  const shown = view === 'current'
    ? { ...cur, ...(certified || {}), label: `Current cycle (${cur.cycle})` }
    : { ...prior, score: weighted(prior.standards), label: `Prior cycle (${prior.cycle})`, certified: prior.status === 'Accredited' };
  const valid = shown.validTo && shown.validTo >= today();
  const canCertificate = view === 'current' ? !!certified : prior.status === 'Accredited';

  const rows = data.standards.map((s) => ({ id: s.id, title: s.title, weight: STANDARD_WEIGHTS[s.id], score: shown.standards[s.id] ?? null }));

  function downloadCert() {
    const r = view === 'current' ? certified : { ...prior, score: weighted(prior.standards) };
    downloadFile(`certificate-${r.certificateNo}.html`, certificateHtml(col.profile, r), 'text/html');
    notify('Certificate downloaded.');
  }

  return (
    <>
      <PageHeader crumb="Results" title="Accreditation Results & Certificate">
        <button type="button" className={btnPrimary} disabled={!canCertificate} onClick={downloadCert} title={canCertificate ? '' : 'Available once accreditation is awarded'}><i className="bi bi-download" />Download certificate</button>
        <button type="button" className={btnSecondary} onClick={() => window.print()}><i className="bi bi-printer" />Print results</button>
      </PageHeader>

      <div className="mb-4 inline-flex rounded-lg border border-line bg-surface p-1 print:hidden" role="tablist" aria-label="Result cycle">
        {[['current', `Current cycle (${cur.cycle})`], ['prior', `Prior cycle (${prior.cycle})`]].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === k ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>

      {view === 'current' && !cur.certified && (
        <Notice tone="info" icon="bi-hourglass-split">
          The {cur.cycle} cycle is still under evaluation (stage: {inst ? inst.stage : '—'}). The score below is provisional and is based on {cur.basis}. The final result and certificate appear once ACBSP awards accreditation.
        </Notice>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card><div className="text-[13px] text-muted">Final status</div><div className="mt-1.5"><Badge tone={shown.certified ? 'success' : 'info'}>{shown.status}{view === 'prior' ? ' (prior cycle)' : ''}</Badge></div></Card>
        <Card><div className="text-[13px] text-muted">{shown.certified ? 'Final score' : 'Provisional score'}</div><div className="mt-1 text-2xl font-extrabold tabular-nums text-accent-ink">{shown.score === null ? '—' : `${shown.score} / 100`}</div></Card>
        <Card><div className="text-[13px] text-muted">Framework and cycle</div><div className="mt-1 font-bold text-ink">{shown.framework}</div><div className="text-xs text-muted">{shown.cycle}</div></Card>
        <Card><div className="text-[13px] text-muted">Validity period</div>
          {shown.validFrom ? <><div className="mt-1 font-bold text-ink">{formatDate(shown.validFrom)} – {formatDate(shown.validTo)}</div><div className={`text-xs ${valid ? 'text-success-ink' : 'text-danger-ink'}`}>{valid ? 'Valid' : 'Expired'}</div></> : <div className="mt-1 font-bold text-muted">Pending decision</div>}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="p-0! lg:col-span-3">
          <div className="px-5 pt-5"><CardTitle icon="bi-table">Standard-wise weighted score breakdown</CardTitle></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="border-y border-line bg-subtle"><tr><th className={`${th} pl-5`}>Standard</th><th className={`${th} text-right`}>Weight</th><th className={`${th} text-right`}>Score</th><th className={`${th} pr-5`}>Achievement</th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className="text-sm text-ink">
                    <td className={`${td} pl-5`}>{r.id}. {r.title}</td>
                    <td className={`${td} text-right tabular-nums`}>{r.weight}%</td>
                    <td className={`${td} text-right font-semibold tabular-nums`}>{pct(r.score)}</td>
                    <td className={`${td} w-40 pr-5`}>{r.score === null ? <span className="text-xs text-muted">Not scored</span> : <ProgressBar value={r.score} />}</td>
                  </tr>
                ))}
                <tr className="text-sm font-bold text-ink"><td className={`${td} pl-5`}>Weighted total</td><td className={`${td} text-right`}>100%</td><td className={`${td} text-right tabular-nums`}>{pct(shown.score)}</td><td className={`${td} pr-5`} /></tr>
              </tbody>
            </table>
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle icon="bi-bar-chart">Standard performance</CardTitle>
          <BarChart ariaLabel="Score by standard" seriesLabel="Score" items={rows.map((r) => ({ label: r.title, value: r.score, note: `weight ${r.weight}%` }))} />
          <p className="mt-4 text-xs text-muted">Pass mark: 75% weighted score with no standard below 60%.</p>
        </Card>
      </div>
    </>
  );
}

export default function ResultsPage() {
  return <CollegePage module="results" title="Accreditation Results" subtitle="Final status, scores and certificate" Body={Results} />;
}
