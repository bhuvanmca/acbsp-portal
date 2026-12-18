'use client';

import { useState } from 'react';
import CollegePage, { PageHeader } from '@/components/CollegePage';
import { BarChart } from '@/components/charts';
import { Card, CardTitle, EmptyState, btnPrimary, btnSecondary, fieldLabel, inputCls, td, th } from '@/components/ui';
import { notify } from '@/components/overlays';
import { sortedActivity } from '@/lib/data';
import { downloadFile, toCSV } from '@/lib/download';
import {
  CYCLES, STANDARD_WEIGHTS, criterionStatus, formatBytes, formatMoney, missingDocuments, pct, standardScore,
} from '@/lib/college';

// Each report: columns, rows for a cycle, and an optional chart (single series).
const REPORTS = [
  {
    key: 'standards', label: '1. Standard-wise completion and score',
    build(data) {
      const crit = data.college.criteria;
      const rows = data.standards.map((s) => {
        const cs = crit.filter((c) => c.standardId === s.id);
        return [`STD-${s.id}`, s.title, `${STANDARD_WEIGHTS[s.id]}%`, `${cs.filter((c) => criterionStatus(c) === 'Completed').length}/${cs.length}`,
          pct(standardScore(crit, s.id, 'selfScore')), pct(standardScore(crit, s.id, 'ai')), pct(standardScore(crit, s.id, 'reviewerScore'))];
      });
      return {
        columns: ['Code', 'Standard', 'Weight', 'Completed', 'Self score', 'AI score (sim.)', 'Reviewer score'], rows,
        chart: { title: 'Self score by standard', items: data.standards.map((s) => ({ label: s.title, value: standardScore(crit, s.id, 'selfScore') })) },
      };
    },
  },
  {
    key: 'documents', label: '2. Documentation status',
    build(data, cycle) {
      const docs = data.college.documents.filter((d) => d.cycle === cycle);
      const missing = missingDocuments(data, cycle);
      const rows = [
        ...docs.map((d) => [d.name, d.criterionId, `v${d.version}`, formatBytes(d.size), d.uploadedBy, d.status]),
        ...missing.map((m) => [m.name, m.criterionId, '—', '—', '—', m.required ? 'Missing (required)' : 'Missing (optional)']),
      ];
      const byStd = data.standards.map((s) => {
        const ids = data.college.criteria.filter((c) => c.standardId === s.id);
        const need = ids.reduce((n, c) => n + c.requiredDocs.length, 0);
        const miss = missing.filter((m) => ids.some((c) => c.id === m.criterionId)).length;
        return { label: s.title, value: need ? Math.round(((need - miss) / need) * 100) : null };
      });
      return { columns: ['Document', 'Criterion', 'Version', 'Size', 'Uploaded by', 'Status'], rows, chart: { title: 'Evidence coverage by standard', items: byStd } };
    },
  },
  {
    key: 'payments', label: '3. Payment summary',
    build(data, cycle) {
      const inv = data.college.invoices.filter((i) => i.cycle === cycle);
      return { columns: ['Invoice', 'Description', 'Amount', 'Due', 'Paid on', 'Status'], rows: inv.map((i) => [i.no, i.description, formatMoney(i.amount), i.due, i.paidOn || '—', i.status]) };
    },
  },
  {
    key: 'criteria', label: '4. Criterion responses',
    build(data) {
      return {
        columns: ['Criterion', 'Title', 'Owner', 'Status', 'Self', 'AI (sim.)', 'Reviewer'],
        rows: data.college.criteria.map((c) => [c.id, c.title, c.owner || '—', criterionStatus(c), c.selfScore ?? '—', c.ai ? c.ai.score : '—', c.reviewerScore ?? '—']),
      };
    },
  },
  {
    key: 'activity', label: '5. Activity log',
    build(data, cycle, institutionId) {
      return { columns: ['Date', 'Activity'], rows: sortedActivity(data).filter((a) => a.institutionId === institutionId).map((a) => [String(a.when).slice(0, 10), a.text]) };
    },
  },
];

function Reports({ session, data }) {
  const [key, setKey] = useState(REPORTS[0].key);
  const [cycle, setCycle] = useState(CYCLES[0]);
  const report = REPORTS.find((r) => r.key === key);
  const { columns, rows, chart } = report.build(data, cycle, session.institutionId);
  const usesCycle = key === 'documents' || key === 'payments';

  function exportCsv() {
    downloadFile(`${key}-report-${cycle}.csv`, toCSV(columns, rows), 'text/csv');
    notify('CSV exported.');
  }

  return (
    <>
      <PageHeader crumb="Reports" title="Institution Reports & Downloads">
        <button type="button" className={btnSecondary} onClick={() => window.print()}><i className="bi bi-printer" />Print / save as PDF</button>
        <button type="button" className={btnPrimary} onClick={exportCsv} disabled={!rows.length}><i className="bi bi-filetype-csv" />Export CSV</button>
      </PageHeader>

      <Card className="mb-6 print:hidden">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label htmlFor="repSel" className={fieldLabel}>Report</label><select id="repSel" className={inputCls} value={key} onChange={(e) => setKey(e.target.value)}>{REPORTS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select></div>
          <div><label htmlFor="repCycle" className={fieldLabel}>Academic year</label><select id="repCycle" className={inputCls} value={cycle} onChange={(e) => setCycle(e.target.value)} disabled={!usesCycle}>{CYCLES.map((c) => <option key={c}>{c}</option>)}</select>
            {!usesCycle && <p className="mt-1 text-xs text-muted">This report covers the current cycle.</p>}</div>
        </div>
      </Card>

      <div className="mb-4 hidden print:block"><h2 className="text-xl font-bold">{report.label.replace(/^\d+\.\s*/, '')}</h2><p className="text-sm">{data.college.profile.name}{usesCycle ? ` · ${cycle}` : ''}</p></div>

      {chart && (
        <Card className="mb-6">
          <CardTitle icon="bi-bar-chart">{chart.title}</CardTitle>
          <BarChart ariaLabel={chart.title} seriesLabel={chart.title.split(' by ')[0]} items={chart.items} />
        </Card>
      )}

      <Card className="p-0!">
        <div className="flex items-center justify-between px-5 pt-5"><CardTitle icon="bi-table">Report data</CardTitle><span className="mb-4 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold text-muted">{rows.length} records</span></div>
        {rows.length === 0 ? <EmptyState icon="bi-inbox" title="No records for this selection" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-y border-line bg-subtle"><tr>{columns.map((c, i) => <th key={c} className={`${th} ${i === 0 ? 'pl-5' : ''}`}>{c}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((r, i) => <tr key={i} className="text-sm text-ink">{r.map((v, j) => <td key={j} className={`${td} ${j === 0 ? 'pl-5 font-semibold' : ''} ${/Missing/.test(String(v)) ? 'text-danger-ink' : ''}`}>{v}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

export default function ReportsPage() {
  return <CollegePage module="reports" title="Reports & Downloads" subtitle="Accreditation reports with CSV export and printing" Body={Reports} />;
}
