'use client';

import { useMemo, useState } from 'react';
import AppShell, { ADMIN_LINKS } from '@/components/AppShell';
import { Card, EmptyState, TONES, inputCls } from '@/components/ui';
import { useRequireRole } from '@/lib/auth';
import { useAppData } from '@/lib/useAppData';
import { ACTIVITY_TYPES, findInstitution, formatDate, formatTime, sortedActivity } from '@/lib/data';

export default function ActivityPage() {
  const session = useRequireRole('admin');
  const { data, reload } = useAppData(!!session);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [institution, setInstitution] = useState('all');

  const entries = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return sortedActivity(data).filter((a) => (type === 'all' || a.type === type)
      && (institution === 'all' || a.institutionId === institution)
      && (!q || a.text.toLowerCase().includes(q)));
  }, [data, query, type, institution]);

  // Group entries under their date.
  const groups = useMemo(() => {
    const out = [];
    for (const a of entries) {
      const day = formatDate(a.when);
      if (!out.length || out[out.length - 1].day !== day) out.push({ day, items: [] });
      out[out.length - 1].items.push(a);
    }
    return out;
  }, [entries]);

  if (!session || !data) return null;

  const filtered = query.trim() !== '' || type !== 'all' || institution !== 'all';
  const counts = Object.fromEntries(Object.keys(ACTIVITY_TYPES).map((t) => [t, data.activity.filter((a) => a.type === t).length]));

  return (
    <AppShell
      title="Recent Activity"
      subtitle="Everything that has happened across institutions, newest first"
      userName={session.name}
      links={ADMIN_LINKS}
      onReset={reload}
    >
      {/* Type summary: click to filter */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {Object.entries(ACTIVITY_TYPES).map(([key, t]) => (
          <button
            key={key}
            type="button"
            aria-pressed={type === key}
            onClick={() => setType(type === key ? 'all' : key)}
            className={`flex items-center gap-3 rounded-2xl border bg-surface p-4 text-left transition-colors hover:bg-subtle ${type === key ? 'border-accent ring-2 ring-accent/30' : 'border-line'}`}
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${TONES[t.tone]}`}><i className={`bi ${t.icon}`} /></span>
            <span>
              <span className="block text-2xl font-extrabold tabular-nums text-ink">{counts[key]}</span>
              <span className="block text-xs font-medium text-muted">{t.label}</span>
            </span>
          </button>
        ))}
      </div>

      <Card className="p-0!">
        <div className="flex flex-col gap-3 p-5 lg:flex-row">
          <div className="relative flex-1">
            <i className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" aria-label="Search activity" placeholder="Search activity" className={`${inputCls} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select aria-label="Filter by type" className={`${inputCls} lg:w-48`} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All types</option>
            {Object.entries(ACTIVITY_TYPES).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
          </select>
          <select aria-label="Filter by institution" className={`${inputCls} lg:w-64`} value={institution} onChange={(e) => setInstitution(e.target.value)}>
            <option value="all">All institutions</option>
            {data.institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>

        <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-sm text-muted">
          <span>{entries.length} of {data.activity.length} entries</span>
          {filtered && (
            <button type="button" className="font-semibold text-link hover:underline" onClick={() => { setQuery(''); setType('all'); setInstitution('all'); }}>
              Clear filters
            </button>
          )}
        </div>

        {groups.length === 0 ? (
          <div className="border-t border-line">
            <EmptyState icon="bi-clock-history" title={filtered ? 'No activity matches your filters' : 'No activity yet'}>
              {filtered ? 'Try a different search or clear the filters.' : 'Actions such as adding institutions or scoring standards appear here.'}
            </EmptyState>
          </div>
        ) : (
          <div className="border-t border-line">
            {groups.map((g) => (
              <section key={g.day}>
                <h3 className="sticky top-16 z-10 border-b border-line bg-subtle px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{g.day}</h3>
                <ul className="divide-y divide-line">
                  {g.items.map((a) => {
                    const t = ACTIVITY_TYPES[a.type] || ACTIVITY_TYPES.system;
                    const inst = a.institutionId ? findInstitution(data, a.institutionId) : null;
                    return (
                      <li key={a.id} className="flex items-start gap-3 px-5 py-3.5">
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[t.tone]}`}><i className={`bi ${t.icon}`} /></span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-ink">{a.text}</div>
                          <div className="mt-0.5 text-xs text-muted">
                            {t.label}
                            {inst && <> · {inst.name}</>}
                            {a.institutionId && !inst && <> · {a.institutionId} (removed)</>}
                          </div>
                        </div>
                        {formatTime(a.when) && <span className="shrink-0 text-xs tabular-nums text-muted">{formatTime(a.when)}</span>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
