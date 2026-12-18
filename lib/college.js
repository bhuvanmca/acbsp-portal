// Institution (college) workspace: profile, users, application, framework criteria,
// documents, payments, inspection visits and results. Stored in data.college.
// Every operation changes the `data` object it is given (use useAppData's `update`).
import { findInstitution, logActivity, updateInstitution } from './data';

export const CURRENT_CYCLE = '2026-2027';
export const CYCLES = ['2026-2027', '2025-2026', '2024-2025'];
export const FRAMEWORK_NAME = 'ACBSP Business Standards 2026';

// ---------- Modules and roles ----------

export const MODULES = [
  { key: 'profile', label: 'Institution Profile' },
  { key: 'users', label: 'User Management' },
  { key: 'application', label: 'Accreditation Application' },
  { key: 'framework', label: 'Framework & Criteria' },
  { key: 'assessment', label: 'Self Assessment' },
  { key: 'documentation', label: 'Documentation' },
  { key: 'ai', label: 'AI Self-Assessment' },
  { key: 'payments', label: 'Payments & Invoices' },
  { key: 'inspection', label: 'Inspection & Visit' },
  { key: 'results', label: 'Accreditation Results' },
  { key: 'reports', label: 'Reports & Downloads' },
];
const ALL = MODULES.map((m) => m.key);

export const ROLES = {
  'Institution Administrator': { modules: ALL },
  'Accreditation Coordinator': { modules: ALL.filter((m) => m !== 'users' && m !== 'payments') },
  'Department Head': { modules: ['framework', 'assessment', 'documentation', 'ai', 'reports'] },
  'Faculty Member': { modules: ['framework', 'documentation', 'ai'] },
  'Documentation Coordinator': { modules: ['framework', 'documentation', 'reports'] },
  'Finance Officer': { modules: ['profile', 'payments', 'reports'] },
  'Read-Only User': { modules: ['profile', 'application', 'results', 'reports'], readOnly: true },
};

export const isReadOnlyRole = (role) => !!(ROLES[role] && ROLES[role].readOnly);

// ---------- Standards and criteria (weights add up to 100) ----------

export const STANDARD_WEIGHTS = { 1: 15, 2: 15, 3: 20, 4: 20, 5: 15, 6: 15 };

const C = (id, title, description, guidelines, subCriteria, requiredDocs) => ({
  id, standardId: Number(id.split('.')[0]), title, description, guidelines, subCriteria,
  requiredDocs, response: '', owner: '', selfScore: null, reviewerScore: null, reviewerComment: '', ai: null,
});
const req = (name) => ({ name, required: true });
const opt = (name) => ({ name, required: false });

function seedCriteria() {
  const list = [
    C('1.1', 'Governance & Leadership Structure', 'Senior leaders set the vision, values and mission of the business unit and govern it transparently.', 'Check for a governance charter, board oversight minutes and clearly defined leadership roles.', ['Mission and vision alignment', 'Independence of the governing board'], [req('Organization Chart'), req('Board Minutes'), opt('Leadership Communication Plan')]),
    C('1.2', 'Ethics & Legal Compliance', 'Leaders promote ethical behaviour and ensure legal and regulatory compliance.', 'Look for a code of ethics, conflict-of-interest declarations and compliance audits.', ['Code of conduct', 'Regulatory compliance'], [req('Code of Ethics Policy'), opt('Compliance Audit Report')]),
    C('1.3', 'Social Responsibility & Community', 'The business unit contributes to its community and acts responsibly toward society.', 'Evidence of community partnerships, outreach and their results.', ['Community partnerships', 'Public responsibility'], [req('Community Engagement Report')]),
    C('2.1', 'Strategic Plan Development', 'A documented strategic planning process with stakeholder input sets long-term goals.', 'Review the strategic plan, how it was built and who took part.', ['Stakeholder input', 'Environmental scan'], [req('Strategic Plan 2025-2030')]),
    C('2.2', 'Plan Deployment & Resources', 'Strategic goals are turned into action plans with budgets and owners.', 'Check annual action plans, budget links and named owners.', ['Action plans', 'Resource allocation'], [req('Annual Action Plan & Budget')]),
    C('2.3', 'Performance Measures & KPI Review', 'Key performance indicators track progress against the plan and are reviewed regularly.', 'Look for KPI dashboards and review minutes.', ['KPI definition', 'Periodic review'], [opt('Strategic KPI Review')]),
    C('3.1', 'Student & Market Segmentation', 'The unit identifies its student and market segments and their needs.', 'Check admissions policy, enrollment data and segment analysis.', ['Market analysis', 'Admissions criteria'], [req('Admissions & Enrollment Policy')]),
    C('3.2', 'Student Support & Advising', 'Students receive advising, support services and career guidance.', 'Evidence of advising processes, handbooks and placement outcomes.', ['Academic advising', 'Career services'], [req('Student Advising Handbook'), req('Career Placement Report')]),
    C('3.3', 'Stakeholder Satisfaction', 'Satisfaction of students, alumni and employers is measured and acted on.', 'Review survey instruments, response rates and follow-up actions.', ['Survey design', 'Actions taken'], [req('Student Satisfaction Survey')]),
    C('4.1', 'Outcomes Assessment Plan', 'A documented plan measures student learning outcomes for every program.', 'Check program learning outcomes, measures and assessment cycle.', ['Program learning outcomes', 'Direct and indirect measures'], [req('Assurance of Learning Report')]),
    C('4.2', 'Data Collection & Analysis', 'Learning data is collected, stored and analysed reliably.', 'Look for a data governance policy and analysis reports.', ['Data governance', 'Benchmarking'], [req('Data Governance Policy')]),
    C('4.3', 'Use of Results for Improvement', 'Assessment results lead to documented improvements (closing the loop).', 'Evidence of changes made because of assessment results.', ['Improvement actions', 'Follow-up measurement'], [opt('Closing the Loop Report')]),
    C('5.1', 'Faculty Qualifications', 'Faculty hold appropriate academic and professional qualifications.', 'Review the faculty qualification matrix against ACBSP criteria.', ['Doctoral and professional qualifications', 'Coverage by discipline'], [req('Faculty Qualification Matrix')]),
    C('5.2', 'Faculty Development & Evaluation', 'Faculty and staff are evaluated and supported with development plans.', 'Check evaluation procedures and development budgets.', ['Evaluation process', 'Professional development'], [req('Faculty Development Plan')]),
    C('5.3', 'Workload & Staffing', 'Workloads and staffing levels support quality teaching and scholarship.', 'Review workload policy and staffing ratios.', ['Workload policy', 'Student to faculty ratio'], [opt('Faculty Workload Report')]),
    C('6.1', 'Curriculum Design & Business Core', 'Programs include the common professional component and are designed with stakeholder input.', 'Check curriculum maps against the business core.', ['Business core coverage', 'Curriculum review'], [req('Curriculum Map')]),
    C('6.2', 'Program Delivery & Review', 'Programs are delivered consistently across modes and reviewed periodically.', 'Look for program review reports and delivery standards.', ['Online and on-campus parity', 'Periodic review'], [req('Program Review Report')]),
    C('6.3', 'Business Support Processes', 'Support processes such as finance, IT and facilities are managed and improved.', 'Review operations manuals and service metrics.', ['Process ownership', 'Service metrics'], [opt('Operations Manual')]),
  ];
  const answers = {
    '1.1': ['The school is governed by a Board of Trustees and a Dean\'s Executive Council that meet quarterly. Minutes, a governance charter and an organization chart are published, and roles for each leader are defined in writing.', 'Office of the Dean', 88],
    '1.2': ['All faculty and staff sign the Code of Ethics each year. Conflict-of-interest declarations are reviewed by the compliance officer and an external compliance audit is completed every two years.', 'Compliance Office', 84],
    '1.3': ['The school runs 12 community partnerships, including a small-business clinic that served 140 local firms in 2026. Outcomes are reported to the board annually.', 'Community Relations', 80],
    '2.1': ['The Strategic Plan 2025-2030 was developed over nine months with input from students, faculty, employers and the advisory board. It sets five goals with measurable targets.', 'Planning Committee', 86],
    '2.2': ['Each strategic goal has an annual action plan with an owner and a budget line. Budget requests must reference a plan goal.', 'Finance Office', 78],
    '2.3': ['Twelve KPIs are tracked on a dashboard and reviewed by the executive council each semester.', 'Institutional Research', 74],
    '3.1': ['Students are segmented by program, delivery mode and entry route. Enrollment data is reviewed every term to adjust recruitment.', 'Admissions', 82],
    '3.2': ['Every student has an assigned advisor. Career services report a 91% placement rate within six months of graduation for the 2025 cohort.', 'Student Services', 85],
    '3.3': ['Annual surveys of students (1,020 responses), alumni and employers are analysed and actions are published on the intranet.', 'Quality Office', 83],
    '4.1': ['Each program has five learning outcomes assessed with direct measures (capstone rubrics, exit exam) and indirect measures (surveys).', 'Assessment Committee', 70],
  };
  const reviewed = {
    '1.1': [86, 'Clear governance structure and well-kept minutes. Consider a succession plan for department chairs.'],
    '1.2': [83, 'Strong ethics framework; publish the audit follow-up actions.'],
  };
  list.forEach((c) => {
    const a = answers[c.id];
    if (a) { c.response = a[0]; c.owner = a[1]; c.selfScore = a[2]; }
    const r = reviewed[c.id];
    if (r) { c.reviewerScore = r[0]; c.reviewerComment = r[1]; }
  });
  return list;
}

function seedDocuments() {
  const d = (id, name, description, criterionId, cycle, version, size, uploadedBy, uploadedAt, status) =>
    ({ id, name, description, criterionId, cycle, version, size, uploadedBy, uploadedAt, status, dataUrl: null });
  return [
    d('doc-1', 'Organization Chart.pdf', 'Reporting structure of the business school approved by the board.', '1.1', CURRENT_CYCLE, 2, 418500, 'Prof. James Okafor', '2026-09-20', 'Approved'),
    d('doc-2', 'Board Minutes 2026.pdf', 'Minutes of the Q1 to Q3 2026 board and advisory council meetings.', '1.1', CURRENT_CYCLE, 1, 380000, 'Ms. Sara Lindqvist', '2026-10-02', 'Approved'),
    d('doc-3', 'Code of Ethics Policy.pdf', 'Code of ethics and conflict-of-interest policy for faculty and staff.', '1.2', CURRENT_CYCLE, 1, 600800, 'Dr. Helen Morris', '2026-10-05', 'Approved'),
    d('doc-4', 'Strategic Plan 2025-2030.pdf', 'Five-year strategic plan with goals, targets and resources.', '2.1', CURRENT_CYCLE, 3, 1190000, 'Prof. James Okafor', '2026-10-09', 'Approved'),
    d('doc-5', 'Student Satisfaction Survey.xlsx', 'Student, alumni and employer survey results (1,020 responses).', '3.3', CURRENT_CYCLE, 1, 287900, 'Dr. Lucas Romero', '2026-10-15', 'Approved'),
    d('doc-6', 'Assurance of Learning Report.pdf', 'Program learning outcome results for 2025-2026.', '4.1', CURRENT_CYCLE, 1, 512000, 'Dr. Priya Nair', '2026-11-20', 'Pending Review'),
    d('doc-7', 'Faculty Qualification Matrix.xlsx', 'Qualification audit of 86 full-time and adjunct faculty.', '5.1', CURRENT_CYCLE, 2, 500000, 'Prof. James Okafor', '2026-12-01', 'Pending Review'),
    d('doc-8', 'Annual Report 2025.pdf', 'Annual report submitted to ACBSP for 2025.', '2.3', '2025-2026', 1, 940000, 'Dr. Helen Morris', '2025-11-12', 'Approved'),
    d('doc-9', 'Curriculum Map.xlsx', 'Mapping of courses to the business core, 2024 revision.', '6.1', '2024-2025', 1, 210000, 'Dr. Priya Nair', '2024-09-30', 'Approved'),
  ];
}

export function seedCollege() {
  return {
    profile: {
      name: 'Riverside College of Business', code: 'RCB-001', type: 'Business School', established: '1987',
      address: '220 River Road, Springfield', website: 'https://www.riverside.edu', contactPerson: 'Dr. Helen Morris',
      email: 'quality@riverside.edu', phone: '+1 (555) 014-2290', coordinator: 'Prof. James Okafor',
      students: '3180', faculty: '86',
      programs: ['BBA in Accounting & Finance', 'BBA in Marketing', 'MBA', 'MS in Business Analytics'],
      departments: ['Accounting & Finance', 'Management', 'Marketing', 'Business Analytics'],
    },
    users: [
      { id: 'u-1', name: 'Dr. Helen Morris', email: 'h.morris@riverside.edu', username: 'college', role: 'Institution Administrator', departments: 'All Departments', modules: ROLES['Institution Administrator'].modules, status: 'Active', lastLogin: '2026-12-18' },
      { id: 'u-2', name: 'Prof. James Okafor', email: 'j.okafor@riverside.edu', username: 'jokafor', role: 'Accreditation Coordinator', departments: 'All Departments', modules: ROLES['Accreditation Coordinator'].modules, status: 'Active', lastLogin: '2026-12-17' },
      { id: 'u-3', name: 'Dr. Priya Nair', email: 'p.nair@riverside.edu', username: 'pnair', role: 'Department Head', departments: 'Accounting & Finance', modules: ROLES['Department Head'].modules, status: 'Active', lastLogin: '2026-12-15' },
      { id: 'u-4', name: 'Dr. Lucas Romero', email: 'l.romero@riverside.edu', username: 'lromero', role: 'Faculty Member', departments: 'Marketing, Business Analytics', modules: ROLES['Faculty Member'].modules, status: 'Active', lastLogin: '2026-12-11' },
      { id: 'u-5', name: 'Ms. Sara Lindqvist', email: 's.lindqvist@riverside.edu', username: 'slindqvist', role: 'Documentation Coordinator', departments: 'All Departments', modules: ROLES['Documentation Coordinator'].modules, status: 'Active', lastLogin: '2026-12-16' },
      { id: 'u-6', name: 'Mr. Tom Becker', email: 't.becker@riverside.edu', username: 'tbecker', role: 'Finance Officer', departments: 'Accounting & Finance', modules: ROLES['Finance Officer'].modules, status: 'Active', lastLogin: '2026-12-09' },
      { id: 'u-7', name: 'Board Observer', email: 'board@riverside.edu', username: 'observer', role: 'Read-Only User', departments: 'All Departments', modules: ROLES['Read-Only User'].modules, status: 'Inactive', lastLogin: '2026-10-30' },
    ],
    application: {
      active: {
        id: 'APP-2026-014', type: 'Reaccreditation', cycle: CURRENT_CYCLE, framework: FRAMEWORK_NAME,
        programs: ['BBA in Accounting & Finance', 'BBA in Marketing', 'MBA', 'MS in Business Analytics'],
        submitted: '2026-09-14', notes: 'Reaccreditation of all undergraduate and graduate business programs.',
        adminComments: 'Application verified and application fee received. Please complete the self assessment for all six standards.',
        clarification: { askedAt: '2026-12-12', question: 'Please confirm whether the Fall 2026 MBA assessment results will be included under criterion 4.1.', reply: '', repliedAt: null },
      },
      draft: null,
      history: [
        { id: 'APP-2026-014', type: 'Reaccreditation', framework: FRAMEWORK_NAME, cycle: CURRENT_CYCLE, submitted: '2026-09-14', status: 'In Progress' },
        { id: 'APP-2019-006', type: 'Initial Accreditation', framework: 'ACBSP Business Standards 2018', cycle: '2019-2020', submitted: '2019-02-11', status: 'Approved' },
      ],
    },
    criteria: seedCriteria(),
    documents: seedDocuments(),
    invoices: [
      { no: 'INV-2026-0041', description: 'Application Fee', cycle: CURRENT_CYCLE, amount: 2500, due: '2026-09-30', paidOn: '2026-09-16', status: 'Paid', receipt: 'RCPT-2026-0041', method: 'Bank transfer' },
      { no: 'INV-2026-0058', description: 'Site Inspection Fee', cycle: CURRENT_CYCLE, amount: 4500, due: '2026-12-31', paidOn: null, status: 'Pending', receipt: null, method: null },
      { no: 'INV-2026-0063', description: 'Annual Membership Dues', cycle: CURRENT_CYCLE, amount: 1800, due: '2027-01-31', paidOn: null, status: 'Pending', receipt: null, method: null },
      { no: 'INV-2025-0019', description: 'Annual Membership Dues', cycle: '2025-2026', amount: 1750, due: '2025-11-30', paidOn: '2025-11-21', status: 'Paid', receipt: 'RCPT-2025-0019', method: 'Card' },
    ],
    visits: [
      {
        id: 'visit-1', start: '2027-03-10', end: '2027-03-12', mode: 'On-site peer visit', location: 'Springfield main campus',
        panel: 'Panel B', members: ['Dr. Grace Whitfield (Leadership) - Lead', 'Dr. Omar Haddad (Strategic Planning)', 'Dr. Ines Duarte (Academic Quality)'],
        status: 'Scheduled',
        requirements: [
          { id: 'rq-1', text: 'Private team room with Wi-Fi and printed evidence binders', done: true },
          { id: 'rq-2', text: 'Faculty transcripts and qualification files ready for inspection', done: true },
          { id: 'rq-3', text: 'Student and alumni focus groups confirmed (8-10 people each)', done: false },
          { id: 'rq-4', text: 'Access to the learning management system for two reviewers', done: false },
        ],
        agenda: [
          { id: 'ag-1', date: '2027-03-10', start: '09:00', end: '11:00', session: 'Welcome and leadership briefing', participants: 'Dean, Board Chair, Panel B' },
          { id: 'ag-2', date: '2027-03-10', start: '11:30', end: '15:30', session: 'Faculty interviews and qualification audit', participants: 'Department heads, Dr. Ines Duarte' },
          { id: 'ag-3', date: '2027-03-11', start: '09:30', end: '12:00', session: 'Student and alumni focus groups', participants: 'Student council, alumni, Dr. Omar Haddad' },
          { id: 'ag-4', date: '2027-03-11', start: '13:30', end: '16:00', session: 'Assessment and closing-the-loop review', participants: 'Assessment committee' },
          { id: 'ag-5', date: '2027-03-12', start: '10:00', end: '11:30', session: 'Exit meeting and preliminary findings', participants: 'Dean, Executive Council, Panel B' },
        ],
      },
    ],
    priorResult: {
      cycle: '2019-2026', framework: 'ACBSP Business Standards 2018', status: 'Accredited', decidedOn: '2019-11-08',
      validFrom: '2019-11-15', validTo: '2027-06-30', certificateNo: 'ACBSP-2019-RCB-0042',
      standards: { 1: 84.5, 2: 80.0, 3: 83.2, 4: 78.6, 5: 82.0, 6: 81.4 },
    },
  };
}

// ---------- Small helpers ----------

export const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
// Local calendar date as YYYY-MM-DD (not UTC, so it matches the user's own date).
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const norm = (s) => String(s).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const round1 = (n) => Math.round(n * 10) / 10;

export function formatMoney(n) {
  return `$${Number(n || 0).toLocaleString('en-US')}`;
}
export function formatBytes(n) {
  if (!n) return '0 KB';
  return n >= 1e6 ? `${(n / 1e6).toFixed(2)} MB` : `${(n / 1000).toFixed(1)} KB`;
}
export const pct = (v) => (v === null || v === undefined || Number.isNaN(v) ? '—' : `${round1(v)}%`);

// ---------- Profile ----------

const PROFILE_FIELDS = ['name', 'code', 'type', 'established', 'address', 'website', 'contactPerson', 'email', 'phone', 'coordinator', 'students', 'faculty', 'programs', 'departments'];

export function profileCompletion(profile) {
  const filled = PROFILE_FIELDS.filter((f) => {
    const v = profile[f];
    return Array.isArray(v) ? v.length > 0 : String(v || '').trim() !== '';
  }).length;
  return Math.round((filled / PROFILE_FIELDS.length) * 100);
}

export function saveProfile(data, profile, institutionId) {
  data.college.profile = profile;
  const inst = findInstitution(data, institutionId);
  if (inst && inst.name !== profile.name) updateInstitution(data, institutionId, { name: profile.name });
  logActivity(data, { type: 'institution', institutionId, text: `${profile.name} updated the institution profile` });
}

// ---------- Users ----------

export function saveUser(data, user, institutionId) {
  const list = data.college.users;
  const idx = list.findIndex((u) => u.id === user.id);
  if (idx >= 0) list[idx] = user; else list.push({ ...user, id: uid('u'), lastLogin: null });
  logActivity(data, { type: 'user', institutionId, text: `${idx >= 0 ? 'Updated' : 'Added'} user ${user.name} (${user.role})` });
}

export function setUserStatus(data, id, status, institutionId) {
  const u = data.college.users.find((x) => x.id === id);
  if (!u) return;
  u.status = status;
  logActivity(data, { type: 'user', institutionId, text: `User ${u.name} was ${status === 'Active' ? 'activated' : 'deactivated'}` });
}

export function deleteUser(data, id, institutionId) {
  const u = data.college.users.find((x) => x.id === id);
  if (!u) return;
  data.college.users = data.college.users.filter((x) => x.id !== id);
  logActivity(data, { type: 'user', institutionId, text: `User ${u.name} was removed` });
}

// ---------- Application tracking ----------

export const APP_STEPS = ['Draft', 'Submitted', 'Admin Verification', 'Payment Pending', 'Payment Completed', 'Self-Assessment', 'Documentation Review', 'Panel Review', 'Site Inspection', 'Final Evaluation', 'Approved'];

// Where the active application is, worked out from the institution's lifecycle stage,
// the application fee and the inspection visits.
export function applicationStep(data, inst) {
  const app = data.college.application.active;
  if (!app) return 0;
  if (!inst) return 1;
  if (inst.stage === 'Certified') return 10;
  if (inst.stage === 'Peer Review') {
    const v = data.college.visits;
    if (v.some((x) => x.status === 'Completed')) return 9;
    if (v.some((x) => x.status === 'In Progress')) return 8;
    return 7;
  }
  if (inst.stage === 'Self Assessment') {
    const ready = data.standards.every((s) => s.score > 0);
    return ready ? 6 : 5;
  }
  const fee = data.college.invoices.find((i) => i.cycle === app.cycle && /application/i.test(i.description));
  return fee && fee.status === 'Paid' ? 4 : 3;
}

export function applicationStatus(data, inst) {
  return APP_STEPS[applicationStep(data, inst)];
}

export function canStartApplication(data, inst) {
  const app = data.college.application.active;
  return !app || (inst && inst.stage === 'Certified');
}

export function saveDraft(data, draft) {
  data.college.application.draft = draft;
}

export function submitApplication(data, form, institutionId) {
  const col = data.college;
  const year = form.cycle.slice(0, 4);
  const n = col.application.history.filter((h) => h.id.includes(year)).length + 1;
  const id = `APP-${year}-${String(n * 7 + 3).padStart(3, '0')}`;
  col.application.active = {
    id, type: form.type, cycle: form.cycle, framework: form.framework, programs: form.programs,
    submitted: today(), notes: form.notes, adminComments: 'Awaiting admin verification.', clarification: null,
  };
  col.application.history.forEach((h) => { if (h.status === 'In Progress') h.status = 'Closed'; });
  col.application.history.unshift({ id, type: form.type, framework: form.framework, cycle: form.cycle, submitted: today(), status: 'In Progress' });
  col.application.draft = null;
  col.invoices.unshift({ no: `INV-${year}-${String(col.invoices.length + 70).padStart(4, '0')}`, description: 'Application Fee', cycle: form.cycle, amount: 2500, due: addDays(today(), 30), paidOn: null, status: 'Pending', receipt: null, method: null });
  const inst = findInstitution(data, institutionId);
  logActivity(data, { type: 'institution', institutionId, text: `${inst ? inst.name : 'Institution'} submitted ${form.type.toLowerCase()} application ${id}` });
  if (inst && inst.stage !== 'Application') updateInstitution(data, institutionId, { stage: 'Application', progress: 5 });
  return id;
}

export function replyClarification(data, reply, institutionId) {
  const c = data.college.application.active && data.college.application.active.clarification;
  if (!c) return;
  c.reply = reply;
  c.repliedAt = new Date().toISOString();
  logActivity(data, { type: 'institution', institutionId, text: `Replied to clarification request on ${data.college.application.active.id}` });
}

export function addDays(iso, n) {
  // Pure calendar arithmetic in UTC, so time zones cannot shift the day.
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------- Framework criteria ----------

export function criterionStatus(c) {
  const hasResponse = c.response.trim() !== '';
  if (hasResponse && c.selfScore !== null) return 'Completed';
  if (hasResponse || c.selfScore !== null) return 'In Progress';
  return 'Not Started';
}
export const CRITERION_TONE = { Completed: 'success', 'In Progress': 'warning', 'Not Started': 'neutral' };

export function saveCriterion(data, id, fields, institutionId) {
  const c = data.college.criteria.find((x) => x.id === id);
  if (!c) return;
  const before = criterionStatus(c);
  Object.assign(c, fields);
  if (criterionStatus(c) === 'Completed' && before !== 'Completed') {
    logActivity(data, { type: 'assessment', institutionId, text: `Criterion ${c.id} ${c.title} response completed` });
  }
}

export function addRequiredDoc(data, id, name, required) {
  const c = data.college.criteria.find((x) => x.id === id);
  if (c) c.requiredDocs.push({ name, required });
}

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// Average score (0-100) of a standard's criteria for one score field.
export function standardScore(criteria, standardId, field) {
  const vals = criteria.filter((c) => c.standardId === standardId).map((c) => (field === 'ai' ? (c.ai ? c.ai.score : null) : c[field])).filter((v) => v !== null && v !== undefined);
  return vals.length ? round1(avg(vals)) : null;
}

export function weightedScore(criteria, field) {
  let total = 0; let weight = 0;
  Object.entries(STANDARD_WEIGHTS).forEach(([id, w]) => {
    const s = standardScore(criteria, Number(id), field);
    if (s !== null) { total += s * w; weight += w; }
  });
  return weight ? round1(total / weight) : null;
}

export function criteriaSummary(criteria) {
  const by = (st) => criteria.filter((c) => criterionStatus(c) === st).length;
  return { total: criteria.length, completed: by('Completed'), inProgress: by('In Progress'), notStarted: by('Not Started') };
}

// ---------- Documents ----------

export const DOC_STATUS_TONE = { Approved: 'success', 'Pending Review': 'warning', Rejected: 'danger' };

export function docMatches(doc, requiredName) {
  return norm(doc.name).includes(norm(requiredName));
}

export function missingDocuments(data, cycle = CURRENT_CYCLE) {
  const docs = data.college.documents.filter((d) => d.cycle === cycle && d.status !== 'Rejected');
  const out = [];
  data.college.criteria.forEach((c) => c.requiredDocs.forEach((r) => {
    if (!docs.some((d) => docMatches(d, r.name))) out.push({ criterionId: c.id, name: r.name, required: r.required });
  }));
  return out;
}

export function evidenceFor(data, criterion, cycle = CURRENT_CYCLE) {
  return data.college.documents.filter((d) => d.cycle === cycle && (d.criterionId === criterion.id || criterion.requiredDocs.some((r) => docMatches(d, r.name))));
}

export function addDocument(data, doc, institutionId) {
  data.college.documents.unshift({ ...doc, id: uid('doc'), version: 1, status: 'Pending Review' });
  logActivity(data, { type: 'document', institutionId, text: `Uploaded ${doc.name} for criterion ${doc.criterionId}` });
}

export function replaceDocument(data, id, file, uploadedBy, institutionId) {
  const d = data.college.documents.find((x) => x.id === id);
  if (!d) return;
  Object.assign(d, { name: file.name, size: file.size, dataUrl: file.dataUrl, uploadedBy, uploadedAt: today(), status: 'Pending Review', version: d.version + 1 });
  logActivity(data, { type: 'document', institutionId, text: `Uploaded version ${d.version} of ${d.name}` });
}

export function deleteDocument(data, id, institutionId) {
  const d = data.college.documents.find((x) => x.id === id);
  if (!d) return;
  data.college.documents = data.college.documents.filter((x) => x.id !== id);
  logActivity(data, { type: 'document', institutionId, text: `Deleted ${d.name}` });
}

// ---------- Simulated AI evaluation (rule based, runs in the browser) ----------

const STOP = new Set('the and for with that this are from into each have has its their our all any per who how what when where which will been more than also'.split(' '));
const words = (s) => (String(s).toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !STOP.has(w));
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

export function evaluateCriterion(data, criterion, response) {
  const text = response.trim();
  const respWords = new Set(words(text));
  const keyWords = [...new Set(words(`${criterion.title} ${criterion.description} ${criterion.guidelines} ${criterion.subCriteria.join(' ')}`))];
  const hits = keyWords.filter((w) => respWords.has(w) || [...respWords].some((r) => r.startsWith(w.slice(0, 5)))).length;
  const wordCount = text ? text.split(/\s+/).length : 0;
  const hasNumbers = /\d/.test(text);
  const sentences = text ? text.split(/[.!?]+/).filter((s) => s.trim()).length : 0;

  const docs = evidenceFor(data, criterion);
  const required = criterion.requiredDocs.filter((r) => r.required);
  const found = criterion.requiredDocs.map((r) => ({ ...r, doc: docs.find((d) => docMatches(d, r.name)) }));
  const reqFound = found.filter((r) => r.required && r.doc);
  const approved = found.filter((r) => r.doc && r.doc.status === 'Approved').length;

  if (!text) {
    return { score: 0, params: { relevance: 0, evidence: 0, quality: 0, compliance: 0 }, strengths: [], improvements: ['Write an institutional response for this criterion.'], missing: found.filter((r) => !r.doc).map((r) => r.name), actions: ['Describe how the institution meets the criterion, with examples and figures.'], at: new Date().toISOString() };
  }

  const relevance = clamp(45 + (keyWords.length ? (hits / keyWords.length) * 70 : 30) + Math.min(10, wordCount / 6));
  const evidenceBase = required.length ? (reqFound.length / required.length) * 75 : 60;
  const evidence = clamp(evidenceBase + (criterion.requiredDocs.length ? (approved / criterion.requiredDocs.length) * 25 : 15));
  const quality = clamp(50 + Math.min(25, wordCount / 2.4) + (hasNumbers ? 12 : 0) + Math.min(10, sentences * 3));
  const compliance = clamp((relevance + evidence) / 2 + (approved ? 4 : -4));
  const score = round1(relevance * 0.3 + evidence * 0.25 + quality * 0.2 + compliance * 0.25);

  const strengths = [];
  const improvements = [];
  const actions = [];
  if (relevance >= 75) strengths.push('The response addresses the main points of the criterion.');
  else improvements.push('Relate the response more directly to the criterion description and guidelines.');
  if (hasNumbers) strengths.push('The response includes measurable figures.');
  else { improvements.push('Add quantitative results or trends to support the claims.'); actions.push('Quote year-on-year figures or targets in the response.'); }
  if (reqFound.length === required.length && required.length) strengths.push('All required evidence documents are uploaded.');
  if (wordCount < 30) { improvements.push('The response is short; give more detail on processes and outcomes.'); actions.push('Expand the response to cover who does what, how often and with what result.'); }
  const missing = found.filter((r) => !r.doc).map((r) => r.name);
  if (missing.length) actions.push(`Upload the missing evidence: ${missing.join(', ')}.`);
  const pending = found.filter((r) => r.doc && r.doc.status !== 'Approved').map((r) => r.doc.name);
  if (pending.length) actions.push(`Follow up the review of ${pending.join(', ')}.`);
  if (!actions.length) actions.push('Keep the evidence up to date for the coming cycle.');

  return { score, params: { relevance, evidence, quality, compliance }, strengths, improvements, missing, actions, at: new Date().toISOString() };
}

export function saveEvaluation(data, id, response, result, institutionId) {
  const c = data.college.criteria.find((x) => x.id === id);
  if (!c) return;
  c.response = response;
  c.ai = result;
  logActivity(data, { type: 'assessment', institutionId, text: `Simulated AI evaluation of criterion ${c.id}: ${result.score} / 100` });
}

// ---------- Payments ----------

export function payInvoice(data, no, method, institutionId) {
  const inv = data.college.invoices.find((i) => i.no === no);
  if (!inv || inv.status === 'Paid') return null;
  inv.status = 'Paid';
  inv.paidOn = today();
  inv.method = method;
  inv.receipt = inv.no.replace('INV', 'RCPT');
  logActivity(data, { type: 'payment', institutionId, text: `Paid ${inv.description} ${inv.no} (${formatMoney(inv.amount)})` });
  return inv;
}

export function paymentSummary(invoices) {
  const sum = (xs) => xs.reduce((a, i) => a + i.amount, 0);
  const pending = invoices.filter((i) => i.status !== 'Paid');
  return { invoiced: sum(invoices), paid: sum(invoices.filter((i) => i.status === 'Paid')), outstanding: sum(pending), pendingCount: pending.length };
}

// ---------- Inspection visits ----------

export const VISIT_STATUSES = ['Scheduled', 'In Progress', 'Completed', 'Cancelled'];
export const VISIT_TONE = { Scheduled: 'info', 'In Progress': 'warning', Completed: 'success', Cancelled: 'neutral' };

export function saveVisit(data, visit, institutionId) {
  const list = data.college.visits;
  const idx = list.findIndex((v) => v.id === visit.id);
  if (idx >= 0) list[idx] = visit; else list.push({ ...visit, id: uid('visit'), requirements: [], agenda: [] });
  logActivity(data, { type: 'review', institutionId, text: `${idx >= 0 ? 'Updated' : 'Scheduled'} ${visit.mode.toLowerCase()} on ${visit.start} (${visit.status})` });
  return idx >= 0 ? visit.id : list[list.length - 1].id;
}

export function deleteVisit(data, id, institutionId) {
  const v = data.college.visits.find((x) => x.id === id);
  if (!v) return;
  data.college.visits = data.college.visits.filter((x) => x.id !== id);
  logActivity(data, { type: 'review', institutionId, text: `Deleted the inspection visit of ${v.start}` });
}

export function visitDays(visit) {
  const days = [];
  for (let d = visit.start; d <= visit.end && days.length < 14; d = addDays(d, 1)) days.push(d);
  return days;
}

// ---------- Results ----------

export function currentResult(data, inst) {
  const crit = data.college.criteria;
  const field = crit.some((c) => c.reviewerScore !== null) ? 'reviewerScore' : 'selfScore';
  const standards = {};
  Object.keys(STANDARD_WEIGHTS).forEach((id) => {
    standards[id] = standardScore(crit, Number(id), 'reviewerScore') ?? standardScore(crit, Number(id), 'selfScore');
  });
  const certified = inst && inst.stage === 'Certified';
  return {
    cycle: CURRENT_CYCLE,
    framework: data.college.application.active ? data.college.application.active.framework : FRAMEWORK_NAME,
    status: certified ? 'Accredited' : 'Under Evaluation',
    score: weightedScore(crit, field),
    basis: field === 'reviewerScore' ? 'reviewer scores where available, otherwise self scores' : 'self scores',
    standards,
    certified,
  };
}

// ---------- Notifications and search ----------

export function notifications(data, inst) {
  const col = data.college;
  const out = [];
  const c = col.application.active && col.application.active.clarification;
  if (c && !c.reply) out.push({ icon: 'bi-chat-left-dots', text: `Clarification requested on ${col.application.active.id}`, href: '/college/application', tone: 'warning' });
  col.invoices.filter((i) => i.status !== 'Paid').forEach((i) => out.push({ icon: 'bi-receipt', text: `${i.description} ${formatMoney(i.amount)} due ${i.due}`, href: '/college/payments', tone: 'warning' }));
  const missing = missingDocuments(data).filter((m) => m.required).length;
  if (missing) out.push({ icon: 'bi-folder-x', text: `${missing} required document${missing === 1 ? '' : 's'} missing`, href: '/college/documentation', tone: 'danger' });
  const next = col.visits.filter((v) => v.status === 'Scheduled' && v.start >= today()).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (next) out.push({ icon: 'bi-calendar-event', text: `Inspection visit scheduled ${next.start}`, href: '/college/inspection', tone: 'info' });
  if (inst && inst.stage === 'Certified') out.push({ icon: 'bi-award', text: 'Accreditation awarded: certificate available', href: '/college/results', tone: 'success' });
  return out;
}

export function searchPortal(data, query, links) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const has = (...xs) => xs.some((x) => String(x || '').toLowerCase().includes(q));
  const res = [];
  links.filter((l) => l.href && has(l.label)).forEach((l) => res.push({ group: 'Modules', label: l.label, icon: l.icon, href: l.href }));
  data.college.criteria.filter((c) => has(c.id, c.title, c.description)).forEach((c) => res.push({ group: 'Criteria', label: `${c.id} ${c.title}`, icon: 'bi-diagram-3', href: `/college/framework?q=${encodeURIComponent(c.id)}` }));
  data.college.documents.filter((d) => has(d.name, d.description)).forEach((d) => res.push({ group: 'Documents', label: d.name, icon: 'bi-file-earmark-text', href: `/college/documentation?q=${encodeURIComponent(d.name)}` }));
  data.college.invoices.filter((i) => has(i.no, i.description)).forEach((i) => res.push({ group: 'Invoices', label: `${i.no} · ${i.description}`, icon: 'bi-receipt', href: '/college/payments' }));
  data.college.users.filter((u) => has(u.name, u.email, u.role)).forEach((u) => res.push({ group: 'Users', label: `${u.name} · ${u.role}`, icon: 'bi-person', href: `/college/users?q=${encodeURIComponent(u.name)}` }));
  if (data.college.application.active && has(data.college.application.active.id)) res.push({ group: 'Applications', label: data.college.application.active.id, icon: 'bi-send', href: '/college/application' });
  return res.slice(0, 12);
}
