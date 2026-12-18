// Local (browser) data store for the prototype. Data lives in localStorage; no server.
// Only call these functions from client components, inside effects or event handlers.

import { seedCollege } from './college';

const KEY = 'accredPortal.data.v1';

function seed() {
  return {
    users: [
      { username: 'admin', password: 'admin123', role: 'admin', name: 'Super Administrator', email: 'admin@acbsp-portal.local' },
      { username: 'college', password: 'college123', role: 'college', name: 'Riverside College of Business', email: 'quality@riverside.edu', institutionId: 'INST-001' },
    ],
    institutions: [
      { id: 'INST-001', name: 'Riverside College of Business', city: 'Springfield', stage: 'Self Assessment', progress: 62, status: 'In Progress' },
      { id: 'INST-002', name: 'Northgate Institute of Management', city: 'Lakeview', stage: 'Peer Review', progress: 85, status: 'Under Review' },
      { id: 'INST-003', name: 'Hillcrest School of Commerce', city: 'Fairmont', stage: 'Certified', progress: 100, status: 'Accredited' },
      { id: 'INST-004', name: 'Eastbrook Business Academy', city: 'Greenville', stage: 'Application', progress: 18, status: 'Applied' },
      { id: 'INST-005', name: 'Westfield College', city: 'Clayton', stage: 'Self Assessment', progress: 40, status: 'In Progress' },
    ],
    standards: [
      { id: 1, title: 'Leadership', score: 4, max: 5, status: 'Complete', notes: '' },
      { id: 2, title: 'Strategic Planning', score: 3, max: 5, status: 'Complete', notes: '' },
      { id: 3, title: 'Student & Stakeholder Focus', score: 4, max: 5, status: 'Complete', notes: '' },
      { id: 4, title: 'Measurement & Analysis of Student Learning', score: 2, max: 5, status: 'In Progress', notes: '' },
      { id: 5, title: 'Faculty & Staff Focus', score: 0, max: 5, status: 'Not Started', notes: '' },
      { id: 6, title: 'Educational & Business Process Management', score: 0, max: 5, status: 'Not Started', notes: '' },
    ],
    activity: [
      { id: 'act-seed-4', when: '2026-12-16', type: 'review', institutionId: 'INST-002', text: 'Northgate Institute submitted Peer Review documents' },
      { id: 'act-seed-3', when: '2026-12-14', type: 'assessment', institutionId: 'INST-001', text: 'Riverside College completed Standard 3 self assessment' },
      { id: 'act-seed-2', when: '2026-12-10', type: 'institution', institutionId: 'INST-003', text: 'Hillcrest School of Commerce awarded accreditation' },
      { id: 'act-seed-1', when: '2026-12-05', type: 'institution', institutionId: 'INST-004', text: 'Eastbrook Business Academy application received' },
    ],
    college: seedCollege(),
  };
}

// Older saved data (from before the modules existed) lacks some fields: fill them in.
function guessType(text) {
  if (/peer review/i.test(text)) return 'review';
  if (/self assessment|standard/i.test(text)) return 'assessment';
  if (/reset/i.test(text)) return 'system';
  return 'institution';
}

function normalize(data) {
  const firstWord = (name) => name.split(' ')[0].toLowerCase();
  data.institutions = (data.institutions || []).map((i) => ({ ...i }));
  data.standards = (data.standards || []).map((s) => ({ notes: '', ...s }));
  data.activity = (data.activity || []).map((a, idx) => ({
    id: a.id || `act-old-${idx}`,
    when: a.when,
    text: a.text,
    type: a.type || guessType(a.text),
    institutionId: a.institutionId !== undefined
      ? a.institutionId
      : (data.institutions.find((i) => a.text.toLowerCase().includes(firstWord(i.name))) || {}).id || null,
  }));
  if (!data.college) data.college = seedCollege();
  return data;
}

export function saveData(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage blocked */ }
}

export function getData() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (raw) {
    try { return normalize(JSON.parse(raw)); } catch { /* corrupt: reseed */ }
  }
  const data = seed();
  saveData(data);
  return data;
}

export function resetData() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return getData();
}
