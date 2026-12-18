'use client';

import { useEffect, useState } from 'react';
import CollegePage, { PageHeader } from '@/components/CollegePage';
import { Badge, Card, CardTitle, EmptyState, btnDanger, btnIcon, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls, td, th } from '@/components/ui';
import { ConfirmDialog, Modal, notify } from '@/components/overlays';
import { formatDate, logActivity } from '@/lib/data';
import { VISIT_STATUSES, VISIT_TONE, deleteVisit, saveVisit, uid, visitDays } from '@/lib/college';

const MODES = ['On-site peer visit', 'Virtual peer visit', 'Hybrid peer visit'];
const NEW_VISIT = { id: null, start: '', end: '', mode: MODES[0], location: '', panel: '', members: [], status: 'Scheduled' };

function VisitModal({ open, initial, onSave, onClose }) {
  const [f, setF] = useState({ ...initial, membersText: initial.members.join('\n') });
  const [errors, setErrors] = useState({});
  useEffect(() => { setF({ ...initial, membersText: initial.members.join('\n') }); setErrors({}); }, [initial, open]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.start) er.start = 'Choose the start date.';
    if (!f.end) er.end = 'Choose the end date.';
    else if (f.start && f.end < f.start) er.end = 'The end date must be on or after the start date.';
    else if (f.start && visitDays({ start: f.start, end: f.end }).length > 7) er.end = 'A visit can last at most 7 days.';
    if (!f.location.trim()) er.location = 'Enter the location.';
    if (!f.panel.trim()) er.panel = 'Enter the panel name.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const { membersText, ...rest } = f;
    onSave({ ...rest, location: f.location.trim(), panel: f.panel.trim(), members: membersText.split('\n').map((x) => x.trim()).filter(Boolean) });
  }
  return (
    <Modal open={open} wide title={f.id ? 'Edit inspection visit' : 'Schedule inspection visit'} icon="bi-calendar-plus" onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Cancel</button><button type="submit" form="visitForm" className={btnPrimary}>{f.id ? 'Save visit' : 'Schedule visit'}</button></>}>
      <form id="visitForm" onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label htmlFor="vStart" className={fieldLabel}>Start date</label><input id="vStart" type="date" className={inputCls} value={f.start} onChange={set('start')} />{errors.start && <p className={fieldError}>{errors.start}</p>}</div>
        <div><label htmlFor="vEnd" className={fieldLabel}>End date</label><input id="vEnd" type="date" className={inputCls} value={f.end} onChange={set('end')} />{errors.end && <p className={fieldError}>{errors.end}</p>}</div>
        <div><label htmlFor="vMode" className={fieldLabel}>Visit mode</label><select id="vMode" className={inputCls} value={f.mode} onChange={set('mode')}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div><label htmlFor="vStatus" className={fieldLabel}>Status</label><select id="vStatus" className={inputCls} value={f.status} onChange={set('status')}>{VISIT_STATUSES.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div><label htmlFor="vLocation" className={fieldLabel}>Location</label><input id="vLocation" className={inputCls} value={f.location} onChange={set('location')} placeholder="Campus or video link" />{errors.location && <p className={fieldError}>{errors.location}</p>}</div>
        <div><label htmlFor="vPanel" className={fieldLabel}>Assigned panel</label><input id="vPanel" className={inputCls} value={f.panel} onChange={set('panel')} placeholder="e.g. Panel B" />{errors.panel && <p className={fieldError}>{errors.panel}</p>}</div>
        <div className="sm:col-span-2"><label htmlFor="vMembers" className={fieldLabel}>Panel members (one per line)</label><textarea id="vMembers" rows={3} className={`${inputCls} h-auto py-2`} value={f.membersText} onChange={set('membersText')} /></div>
      </form>
    </Modal>
  );
}

function SessionModal({ open, visit, initial, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  useEffect(() => { setF(initial); setErr(''); }, [initial, open]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  function submit(e) {
    e.preventDefault();
    if (!f.session.trim()) { setErr('Enter the session title.'); return; }
    if (!f.start || !f.end || f.end <= f.start) { setErr('The end time must be after the start time.'); return; }
    onSave({ ...f, session: f.session.trim(), participants: f.participants.trim() });
  }
  return (
    <Modal open={open} title={f.id ? 'Edit session' : 'Add agenda session'} icon="bi-calendar-event" onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Cancel</button><button type="submit" form="sessionForm" className={btnPrimary}>Save session</button></>}>
      <form id="sessionForm" onSubmit={submit} noValidate className="grid grid-cols-2 gap-4">
        <div className="col-span-2"><label htmlFor="sDay" className={fieldLabel}>Day</label>
          <select id="sDay" className={inputCls} value={f.date} onChange={set('date')}>{visitDays(visit).map((d, i) => <option key={d} value={d}>Day {i + 1} ({formatDate(d)})</option>)}</select></div>
        <div><label htmlFor="sStart" className={fieldLabel}>Start</label><input id="sStart" type="time" className={inputCls} value={f.start} onChange={set('start')} /></div>
        <div><label htmlFor="sEnd" className={fieldLabel}>End</label><input id="sEnd" type="time" className={inputCls} value={f.end} onChange={set('end')} /></div>
        <div className="col-span-2"><label htmlFor="sTitle" className={fieldLabel}>Session</label><input id="sTitle" className={inputCls} value={f.session} onChange={set('session')} /></div>
        <div className="col-span-2"><label htmlFor="sPeople" className={fieldLabel}>Participants</label><input id="sPeople" className={inputCls} value={f.participants} onChange={set('participants')} /></div>
        {err && <p className={`${fieldError} col-span-2`}>{err}</p>}
      </form>
    </Modal>
  );
}

function Inspection({ session, data, update, readOnly }) {
  const visits = data.college.visits;
  const [selId, setSelId] = useState(visits[0] ? visits[0].id : null);
  const visit = visits.find((v) => v.id === selId) || visits[0] || null;
  const [visitForm, setVisitForm] = useState(null);
  const [sessionForm, setSessionForm] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [newReq, setNewReq] = useState('');
  const [editReq, setEditReq] = useState(null); // { id, text }
  const inst = session.institutionId;

  const mutate = (fn, msg) => { if (update((d) => fn(d.college.visits.find((v) => v.id === visit.id), d))) notify(msg); };

  function onSaveVisit(v) {
    let id;
    if (update((d) => { id = saveVisit(d, v, inst); })) { notify(v.id ? 'Visit updated.' : 'Inspection visit scheduled.'); setSelId(id); }
    setVisitForm(null);
  }
  function onDeleteVisit() {
    if (update((d) => deleteVisit(d, visit.id, inst))) { notify('Visit deleted.'); setSelId(null); }
    setConfirm(false);
  }
  function onSaveSession(s) {
    mutate((v) => {
      const i = v.agenda.findIndex((a) => a.id === s.id);
      if (i >= 0) v.agenda[i] = s; else v.agenda.push({ ...s, id: uid('ag') });
      v.agenda.sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
    }, s.id ? 'Session updated.' : 'Session added to the agenda.');
    setSessionForm(null);
  }
  function addReq(e) {
    e.preventDefault();
    if (!newReq.trim()) return;
    const text = newReq.trim();
    mutate((v) => v.requirements.push({ id: uid('rq'), text, done: false }), 'Requirement added.');
    setNewReq('');
  }
  function saveReq(e) {
    e.preventDefault();
    if (!editReq.text.trim()) return;
    mutate((v) => { v.requirements.find((r) => r.id === editReq.id).text = editReq.text.trim(); }, 'Requirement updated.');
    setEditReq(null);
  }
  function toggleReq(r) {
    mutate((v, d) => {
      const x = v.requirements.find((y) => y.id === r.id);
      x.done = !x.done;
      if (x.done) logActivity(d, { type: 'review', institutionId: inst, text: `Visit requirement ready: ${x.text}` });
    }, r.done ? 'Marked as not ready.' : 'Marked as ready.');
  }

  const days = visit ? visitDays(visit) : [];
  const ready = visit ? visit.requirements.filter((r) => r.done).length : 0;

  return (
    <>
      <PageHeader crumb="Inspection" title="Site Inspection & Visit Management">
        {!readOnly && <button type="button" className={btnPrimary} onClick={() => setVisitForm(NEW_VISIT)}><i className="bi bi-calendar-plus" />Schedule visit</button>}
      </PageHeader>

      {!visit ? <Card><EmptyState icon="bi-calendar-x" title="No inspection visits">Schedule a visit to plan the agenda and requirements.</EmptyState></Card> : (
        <>
          <Card className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label htmlFor="visitSel" className="text-sm font-semibold text-ink">Inspection visit</label>
            <select id="visitSel" className={`${inputCls} sm:max-w-md`} value={visit.id} onChange={(e) => setSelId(e.target.value)}>
              {visits.map((v) => <option key={v.id} value={v.id}>{v.start} to {v.end} · {v.mode} ({v.status})</option>)}
            </select>
            {!readOnly && <div className="flex gap-2 sm:ml-auto">
              <button type="button" className={btnSecondary} onClick={() => setVisitForm(visit)}><i className="bi bi-pencil" />Edit visit</button>
              <button type="button" className={btnDanger} onClick={() => setConfirm(true)}><i className="bi bi-trash" />Delete visit</button>
            </div>}
          </Card>

          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card><div className="text-[13px] text-muted">Dates</div><div className="mt-1 font-bold text-ink">{formatDate(visit.start)} – {formatDate(visit.end)}</div><div className="text-xs text-muted">{days.length} day{days.length === 1 ? '' : 's'}</div></Card>
            <Card><div className="text-[13px] text-muted">Mode and location</div><div className="mt-1 font-bold text-ink">{visit.mode}</div><div className="text-xs text-muted">{visit.location}</div></Card>
            <Card><div className="text-[13px] text-muted">Assigned panel</div><div className="mt-1 font-bold text-accent-ink">{visit.panel}</div><div className="text-xs text-muted">{visit.members.length} member{visit.members.length === 1 ? '' : 's'}</div></Card>
            <Card><div className="text-[13px] text-muted">Status</div><div className="mt-1"><Badge tone={VISIT_TONE[visit.status]}>{visit.status}</Badge></div><div className="mt-1 text-xs text-muted">{ready} of {visit.requirements.length} requirements ready</div></Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardTitle icon="bi-people">Peer review panel</CardTitle>
                {visit.members.length ? <ul className="divide-y divide-line text-sm">{visit.members.map((m) => <li key={m} className="flex items-center gap-2 py-2 text-ink"><i className="bi bi-person-badge text-accent-ink" />{m}</li>)}</ul> : <p className="text-sm text-muted">No panel members listed. Use Edit visit to add them.</p>}
              </Card>
              <Card>
                <CardTitle icon="bi-list-check">Visit requirements</CardTitle>
                <ul className="divide-y divide-line">
                  {visit.requirements.map((r) => (
                    <li key={r.id} className="flex items-start gap-2 py-2">
                      <input type="checkbox" className="mt-1 h-4 w-4 accent-accent" checked={r.done} disabled={readOnly} onChange={() => toggleReq(r)} aria-label={`Ready: ${r.text}`} />
                      {editReq && editReq.id === r.id ? (
                        <form onSubmit={saveReq} className="flex flex-1 gap-1.5">
                          <input aria-label="Edit requirement" className={`${inputCls} h-8`} value={editReq.text} onChange={(e) => setEditReq({ ...editReq, text: e.target.value })} autoFocus />
                          <button type="submit" className={btnIcon} aria-label="Save requirement"><i className="bi bi-check-lg" /></button>
                          <button type="button" className={btnIcon} aria-label="Cancel" onClick={() => setEditReq(null)}><i className="bi bi-x-lg" /></button>
                        </form>
                      ) : (
                        <>
                          <span className={`flex-1 text-sm ${r.done ? 'text-muted line-through' : 'text-ink'}`}>{r.text}</span>
                          {!readOnly && <>
                            <button type="button" className={btnIcon} aria-label={`Edit requirement ${r.text}`} onClick={() => setEditReq({ id: r.id, text: r.text })}><i className="bi bi-pencil" /></button>
                            <button type="button" className={`${btnIcon} hover:text-danger-ink`} aria-label={`Delete requirement ${r.text}`} onClick={() => mutate((v) => { v.requirements = v.requirements.filter((x) => x.id !== r.id); }, 'Requirement removed.')}><i className="bi bi-trash" /></button>
                          </>}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
                {!readOnly && (
                  <form onSubmit={addReq} className="mt-3 flex gap-2">
                    <input aria-label="New requirement" className={inputCls} placeholder="Add a requirement…" value={newReq} onChange={(e) => setNewReq(e.target.value)} />
                    <button type="submit" className={btnSecondary}><i className="bi bi-plus-lg" />Add</button>
                  </form>
                )}
              </Card>
            </div>

            <Card className="p-0! lg:col-span-3">
              <div className="flex items-center justify-between px-5 pt-5">
                <h2 className="mb-4 flex items-center gap-2 font-semibold text-ink"><i className="bi bi-calendar-week text-accent-ink" />Inspection agenda</h2>
                {!readOnly && <button type="button" className={`${btnPrimary} mb-4`} onClick={() => setSessionForm({ id: null, date: visit.start, start: '09:00', end: '10:00', session: '', participants: '' })}><i className="bi bi-plus-lg" />Add session</button>}
              </div>
              {visit.agenda.length === 0 ? <EmptyState icon="bi-calendar" title="No sessions yet" /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px]">
                    <thead className="border-y border-line bg-subtle"><tr><th className={`${th} pl-5`}>Day</th><th className={th}>Time</th><th className={th}>Session</th><th className={th}>Participants</th>{!readOnly && <th className={`${th} pr-5 text-right`}>Actions</th>}</tr></thead>
                    <tbody className="divide-y divide-line">
                      {visit.agenda.map((a) => {
                        const dayNo = days.indexOf(a.date) + 1;
                        return (
                          <tr key={a.id} className="text-sm text-ink">
                            <td className={`${td} pl-5 whitespace-nowrap`}><div className="font-semibold">{dayNo > 0 ? `Day ${dayNo}` : 'Outside visit'}</div><div className="text-xs text-muted">{formatDate(a.date)}</div></td>
                            <td className={`${td} whitespace-nowrap tabular-nums`}>{a.start}–{a.end}</td>
                            <td className={`${td} font-medium`}>{a.session}</td>
                            <td className={`${td} text-muted`}>{a.participants}</td>
                            {!readOnly && <td className={`${td} pr-5`}><div className="flex justify-end gap-1">
                              <button type="button" className={btnIcon} aria-label={`Edit session ${a.session}`} onClick={() => setSessionForm(a)}><i className="bi bi-pencil" /></button>
                              <button type="button" className={`${btnIcon} hover:text-danger-ink`} aria-label={`Delete session ${a.session}`} onClick={() => mutate((v) => { v.agenda = v.agenda.filter((x) => x.id !== a.id); }, 'Session removed.')}><i className="bi bi-trash" /></button>
                            </div></td>}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      <VisitModal open={!!visitForm} initial={visitForm || NEW_VISIT} onSave={onSaveVisit} onClose={() => setVisitForm(null)} />
      {visit && <SessionModal open={!!sessionForm} visit={visit} initial={sessionForm || { id: null, date: visit.start, start: '09:00', end: '10:00', session: '', participants: '' }} onSave={onSaveSession} onClose={() => setSessionForm(null)} />}
      <ConfirmDialog open={confirm} danger title="Delete inspection visit?" confirmLabel="Delete visit"
        message={visit ? `The visit of ${formatDate(visit.start)}, with its agenda and requirements, will be deleted.` : ''}
        onConfirm={onDeleteVisit} onCancel={() => setConfirm(false)} />
    </>
  );
}

export default function InspectionPage() {
  return <CollegePage module="inspection" title="Inspection & Visit" subtitle="Peer review visits, agenda and preparation" Body={Inspection} />;
}
