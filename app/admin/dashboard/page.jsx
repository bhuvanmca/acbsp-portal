'use client';

import AppShell, { ADMIN_LINKS } from '@/components/AppShell';
import { Badge, Card, CardTitle, ProgressBar, StatCard, ViewAllLink, th, td } from '@/components/ui';
import { useRequireRole } from '@/lib/auth';
import { useAppData } from '@/lib/useAppData';
import { ACTIVITY_TYPES, STATUS_TONE, formatDate, sortedActivity } from '@/lib/data';

export default function AdminDashboard() {
  const session = useRequireRole('admin');
  const { data, reload } = useAppData(!!session);

  if (!session || !data) return null;

  const inst = data.institutions;
  const count = (st) => inst.filter((i) => i.status === st).length;
  const stats = [
    { label: 'Total Institutions', value: inst.length, icon: 'bi-bank2', tone: 'info', href: '/admin/institutions' },
    { label: 'In Progress', value: count('In Progress') + count('Applied'), icon: 'bi-hourglass-split', tone: 'warning', href: '/admin/institutions?status=active' },
    { label: 'Under Peer Review', value: count('Under Review'), icon: 'bi-people-fill', tone: 'info', href: '/admin/institutions?status=Under%20Review' },
    { label: 'Accredited', value: count('Accredited'), icon: 'bi-patch-check-fill', tone: 'success', href: '/admin/institutions?status=Accredited' },
  ];
  const recentInst = [...inst].sort((a, b) => a.id.localeCompare(b.id)).slice(0, 5);
  const recentActivity = sortedActivity(data).slice(0, 5);

  return (
    <AppShell
      title="Super Admin Dashboard"
      subtitle="Overview of all institutions in the accreditation lifecycle"
      userName={session.name}
      links={ADMIN_LINKS}
      onReset={reload}
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="p-0!">
            <div className="px-5 pt-5">
              <CardTitle icon="bi-bank2" action={<ViewAllLink href="/admin/institutions">Manage institutions</ViewAllLink>}>Institutions</CardTitle>
            </div>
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
                  {recentInst.map((i) => (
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
            {inst.length > 5 && (
              <div className="border-t border-line px-5 py-3 text-sm text-muted">Showing 5 of {inst.length} institutions.</div>
            )}
          </Card>
        </div>

        <Card>
          <CardTitle icon="bi-clock-history" action={<ViewAllLink href="/admin/activity">View all</ViewAllLink>}>Recent Activity</CardTitle>
          <ol className="relative ml-1.5 border-l border-line">
            {recentActivity.map((a) => (
              <li className="mb-5 ml-5 last:mb-0" key={a.id}>
                <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-teal-500" aria-hidden="true" />
                <div className="text-sm text-ink">{a.text}</div>
                <div className="text-xs text-muted">
                  {formatDate(a.when)} · {(ACTIVITY_TYPES[a.type] || ACTIVITY_TYPES.system).label}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </AppShell>
  );
}
