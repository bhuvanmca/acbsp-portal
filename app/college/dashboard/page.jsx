'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Badge, Card, CardTitle, ProgressBar, th, td } from '@/components/ui';
import { useRequireRole } from '@/lib/auth';
import { getData, saveData } from '@/lib/storage';

const STAGES = ['Application', 'Self Assessment', 'Peer Review', 'Certified'];
const STATUS_TONE = { Complete: 'success', 'In Progress': 'warning', 'Not Started': 'neutral' };

function statusFor(score) {
  if (score === 0) return 'Not Started';
  return score >= 3 ? 'Complete' : 'In Progress';
}

export default function CollegeDashboard() {
  const session = useRequireRole('college');
  const [data, setData] = useState(null);

  useEffect(() => { if (session) setData(getData()); }, [session]);

  if (!session || !data) return null;

  const inst = data.institutions.find((i) => i.id === session.institutionId);
  const current = inst ? STAGES.indexOf(inst.stage) : 0;

  const total = data.standards.reduce((sum, s) => sum + s.score, 0);
  const max = data.standards.reduce((sum, s) => sum + s.max, 0);
  const pct = Math.round((total / max) * 100);
  const progress = inst ? inst.progress : pct;

  function updateScore(idx, score) {
    const next = structuredClone(data);
    const s = next.standards[idx];
    s.score = score;
    s.status = statusFor(score);
    const nextInst = next.institutions.find((i) => i.id === session.institutionId);
    if (nextInst) {
      const done = next.standards.filter((x) => x.status === 'Complete').length;
      nextInst.progress = Math.max(nextInst.progress, Math.round(25 + (done / next.standards.length) * 50));
    }
    saveData(next);
    setData(next);
  }

  return (
    <AppShell
      title={inst ? inst.name : 'Institution Dashboard'}
      subtitle="Your accreditation progress and self assessment"
      userName={session.name}
      links={[
        { href: '#', icon: 'bi-speedometer2', label: 'Dashboard', active: true },
        { href: '#standards', icon: 'bi-clipboard-check', label: 'Self Assessment' },
      ]}
    >
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle icon="bi-signpost-split">Accreditation Lifecycle</CardTitle>
          <ol className="flex items-start">
            {STAGES.map((s, idx) => {
              const done = idx < current;
              const now = idx === current;
              const dot = done
                ? 'bg-accent text-on-accent border-accent'
                : now
                  ? 'bg-surface text-info-ink border-info-ink ring-4 ring-info-bg'
                  : 'bg-surface text-muted border-line';
              return (
                <li key={s} className="relative flex flex-1 flex-col items-center text-center">
                  {idx > 0 && (
                    <span className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${idx <= current ? 'bg-accent' : 'bg-line'}`} aria-hidden="true" />
                  )}
                  <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${dot}`}>
                    {done ? <i className="bi bi-check-lg" /> : idx + 1}
                  </span>
                  <span className={`mt-2 text-xs font-semibold sm:text-sm ${now ? 'text-ink' : 'text-muted'}`}>{s}</span>
                </li>
              );
            })}
          </ol>
          <div className="mt-6"><ProgressBar value={progress} height="h-2.5" /></div>
          <div className="mt-2 text-sm text-muted">
            Overall progress: {progress}% (current stage: {inst ? inst.stage : 'Self Assessment'})
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="text-[13px] font-medium text-muted">Self Assessment Score</div>
            <div className="mt-1 text-4xl font-extrabold tabular-nums text-ink">{total} / {max}</div>
            <div className="text-sm text-muted">{pct}% of the maximum score</div>
          </div>
          <div className="mt-4"><ProgressBar value={pct} /></div>
        </Card>
      </div>

      <Card className="scroll-mt-20 p-0!" id="standards">
        <div className="px-5 pt-5">
          <CardTitle icon="bi-clipboard-check">Standards Self Assessment</CardTitle>
          <p className="-mt-2 mb-4 text-sm text-muted">Pick a score for each standard. Changes are saved in this browser.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y border-line bg-subtle">
              <tr>
                <th className={`${th} hidden w-12 pl-5 sm:table-cell`}>#</th>
                <th className={`${th} pl-5 sm:pl-3`}>Standard</th>
                <th className={`${th} w-36`}>Score</th>
                <th className={`${th} pr-5`}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.standards.map((s, idx) => (
                <tr key={s.id} className="transition-colors hover:bg-subtle">
                  <td className={`${td} hidden pl-5 text-sm tabular-nums text-muted sm:table-cell`}>{s.id}</td>
                  <td className={`${td} pl-5 font-semibold text-ink sm:pl-3`}>{s.title}</td>
                  <td className={td}>
                    <select
                      aria-label={`Score for ${s.title}`}
                      className="h-9 w-full min-w-16 rounded-lg border border-line bg-surface px-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20"
                      value={s.score}
                      onChange={(e) => updateScore(idx, Number(e.target.value))}
                    >
                      {Array.from({ length: s.max + 1 }, (_, v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </td>
                  <td className={`${td} pr-5`}><Badge tone={STATUS_TONE[s.status]}>{s.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
