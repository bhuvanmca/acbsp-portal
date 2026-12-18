// Local (browser) data store for the prototype. Data lives in localStorage; no server.
// Only call these functions from client components, inside effects or event handlers.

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
      { id: 1, title: 'Leadership', score: 4, max: 5, status: 'Complete' },
      { id: 2, title: 'Strategic Planning', score: 3, max: 5, status: 'Complete' },
      { id: 3, title: 'Student & Stakeholder Focus', score: 4, max: 5, status: 'Complete' },
      { id: 4, title: 'Measurement & Analysis of Student Learning', score: 2, max: 5, status: 'In Progress' },
      { id: 5, title: 'Faculty & Staff Focus', score: 0, max: 5, status: 'Not Started' },
      { id: 6, title: 'Educational & Business Process Management', score: 0, max: 5, status: 'Not Started' },
    ],
    activity: [
      { when: '2026-12-16', text: 'Northgate Institute submitted Peer Review documents' },
      { when: '2026-12-14', text: 'Riverside College completed Standard 3 self assessment' },
      { when: '2026-12-10', text: 'Hillcrest School of Commerce awarded accreditation' },
      { when: '2026-12-05', text: 'Eastbrook Business Academy application received' },
    ],
  };
}

export function saveData(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage blocked */ }
}

export function getData() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (raw) {
    try { return JSON.parse(raw); } catch { /* corrupt: reseed */ }
  }
  const data = seed();
  saveData(data);
  return data;
}

export function resetData() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return getData();
}
