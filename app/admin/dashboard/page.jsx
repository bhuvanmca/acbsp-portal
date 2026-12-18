'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Badge, Card, CardTitle, ProgressBar, StatCard, th, td } from '@/components/ui';
import { useRequireRole } from '@/lib/auth';
import { getData, resetData } from '@/lib/storage';

const STATUS_TONE = { Accredited: 'success', 'Under Review': 'info', 'In Progress': 'warning', Applied: 'warning' };

export default function AdminDashboard() {
  const session = useRequireRole('admin');
  const [data, setData] = useState(null);

  useEffect(() => { if (session) setData(getData()); }, [session]);

  if (!session || !data) return null;

  const inst = data.institutions;
  const count = (st) => inst.filter((i) => i.status === st).length;
  const stats = [
    { label: 'Total Institutions', value: inst.length, icon: 'bi-bank2', tone: 'info' },
    { label: 'In Progress', value: count('In Progress') + count('Applied'), icon: 'bi-hourglass-split', tone: 'warning' },
    { label: 'Under Peer Review', value: count('Under Review'), icon: 'bi-people-fill', tone: 'info' },
    { label: 'Accredited', value: count('Accredited'), icon: 'bi-patch-check-fill', tone: 'success' },
  ];

  return (
    <AppShell
      title="Super Admin Dashboard"
      subtitle="Overview of all institutions in the accreditation lifecycle"
      userName={session.name}
      links={[
        { href: '#', icon: 'bi-speedometer2', label: 'Dashboard', active: true },
        { href: '#institutions', icon: 'bi-bank2', label: 'Institutions' },
        { href: '#activity', icon: 'bi-clock-history', label: 'Recent Activity' },
        { icon: 'bi-arrow-counterclockwise', label: 'Reset Demo Data', onClick: () => setData(resetData()) },
      ]}
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="scroll-mt-20 lg:col-span-2" id="institutions">
          <Card className="p-0!">
            <div className="px-5 pt-5"><CardTitle icon="bi-bank2">Institutions</CardTitle></div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-y border-line bg-subtle">
                  <tr>
                    <th className={`${th} pl-5`}>ID</th>
                    <th className={th}>Institution</th>
                    <th className={th}>Stage</th>
                    <th className={`${th} w-44`}>Progress</th>
                    <th className={`${th} pr-5`}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {inst.map((i) => (
                    <tr key={i.id} className="transition-colors hover:bg-subtle">
                      <td className={`${td} whitespace-nowrap pl-5 text-sm tabular-nums text-muted`}>{i.id}</td>
                      <td className={td}>
                        <div className="font-semibold text-ink">{i.name}</div>
                        <div className="text-sm text-muted">{i.city}</div>
                      </td>
                      <td className={`${td} text-sm text-ink`}>{i.stage}</td>
                      <td className={td}>
                        <div className="flex items-center gap-2">
                          <ProgressBar value={i.progress} />
                          <span className="w-10 text-right text-sm tabular-nums text-muted">{i.progress}%</span>
                        </div>
                      </td>
                      <td className={`${td} pr-5`}><Badge tone={STATUS_TONE[i.status]}>{i.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="scroll-mt-20" id="activity">
          <Card>
            <CardTitle icon="bi-clock-history">Recent Activity</CardTitle>
            <ol className="relative ml-1.5 border-l border-line">
              {data.activity.map((a) => (
                <li className="mb-5 ml-5 last:mb-0" key={a.when + a.text}>
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-teal-500" aria-hidden="true" />
                  <div className="text-sm text-ink">{a.text}</div>
                  <div className="text-xs tabular-nums text-muted">{a.when}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
