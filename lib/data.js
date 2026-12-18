// Accreditation rules and data operations. Every function changes the `data`
// object it is given (call it through useAppData's `update`, which saves it).

export const STAGES = ['Application', 'Self Assessment', 'Peer Review', 'Certified'];

export const STATUS_FOR_STAGE = {
  Application: 'Applied',
  'Self Assessment': 'In Progress',
  'Peer Review': 'Under Review',
  Certified: 'Accredited',
};
export const STATUSES = STAGES.map((s) => STATUS_FOR_STAGE[s]);

// Lowest progress an institution shows once it reaches a stage.
const STAGE_MIN_PROGRESS = { Application: 0, 'Self Assessment': 25, 'Peer Review': 75, Certified: 100 };

export const STATUS_TONE = { Accredited: 'success', 'Under Review': 'info', 'In Progress': 'warning', Applied: 'warning' };
export const STANDARD_TONE = { Complete: 'success', 'In Progress': 'warning', 'Not Started': 'neutral' };

export const ACTIVITY_TYPES = {
  institution: { label: 'Institutions', icon: 'bi-bank2', tone: 'info' },
  assessment: { label: 'Self Assessment', icon: 'bi-clipboard-check', tone: 'success' },
  review: { label: 'Peer Review', icon: 'bi-people-fill', tone: 'warning' },
  document: { label: 'Documents', icon: 'bi-folder-fill', tone: 'info' },
  payment: { label: 'Payments', icon: 'bi-credit-card-fill', tone: 'success' },
  user: { label: 'Users', icon: 'bi-person-fill', tone: 'neutral' },
  system: { label: 'System', icon: 'bi-gear-fill', tone: 'neutral' },
};

// ---------- Activity ----------

export function logActivity(data, { text, type = 'system', institutionId = null }) {
  data.activity.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    when: new Date().toISOString(),
    type,
    institutionId,
    text,
  });
}

export function sortedActivity(data) {
  return [...data.activity].sort((a, b) => String(b.when).localeCompare(String(a.when)));
}

export function formatDate(when) {
  const d = new Date(String(when).length <= 10 ? `${when}T00:00:00` : when);
  if (Number.isNaN(d.getTime())) return String(when);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTime(when) {
  if (String(when).length <= 10) return '';
  const d = new Date(when);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

// ---------- Institutions ----------

export function findInstitution(data, id) {
  return data.institutions.find((i) => i.id === id);
}

export function isLinkedToAccount(data, id) {
  return data.users.some((u) => u.institutionId === id);
}

export function nextInstitutionId(data) {
  const n = Math.max(0, ...data.institutions.map((i) => parseInt(String(i.id).replace(/\D/g, ''), 10) || 0)) + 1;
  return `INST-${String(n).padStart(3, '0')}`;
}

export function nextStage(stage) {
  const idx = STAGES.indexOf(stage);
  return idx >= 0 && idx < STAGES.length - 1 ? STAGES[idx + 1] : null;
}

function applyStageRules(inst) {
  inst.status = STATUS_FOR_STAGE[inst.stage];
  inst.progress = Math.min(100, Math.max(Number(inst.progress) || 0, STAGE_MIN_PROGRESS[inst.stage] || 0));
  if (inst.stage === 'Certified') inst.progress = 100;
}

export function addInstitution(data, { name, city, stage, progress }) {
  const inst = { id: nextInstitutionId(data), name, city, stage, progress };
  applyStageRules(inst);
  data.institutions.push(inst);
  logActivity(data, { type: 'institution', institutionId: inst.id, text: `${name} was added at the ${stage} stage` });
  return inst;
}

export function updateInstitution(data, id, fields) {
  const inst = findInstitution(data, id);
  if (!inst) return null;
  const before = { ...inst };
  Object.assign(inst, fields);
  applyStageRules(inst);

  if (inst.stage !== before.stage) {
    const text = inst.stage === 'Certified'
      ? `${inst.name} awarded accreditation`
      : `${inst.name} moved from ${before.stage} to ${inst.stage}`;
    logActivity(data, { type: inst.stage === 'Peer Review' ? 'review' : 'institution', institutionId: id, text });
  } else if (inst.name !== before.name || inst.city !== before.city || inst.progress !== before.progress) {
    logActivity(data, { type: 'institution', institutionId: id, text: `${inst.name} details were updated` });
  }
  return inst;
}

export function advanceStage(data, id) {
  const inst = findInstitution(data, id);
  const stage = inst && nextStage(inst.stage);
  return stage ? updateInstitution(data, id, { stage }) : null;
}

export function deleteInstitution(data, id) {
  const inst = findInstitution(data, id);
  if (!inst || isLinkedToAccount(data, id)) return false;
  data.institutions = data.institutions.filter((i) => i.id !== id);
  logActivity(data, { type: 'institution', institutionId: id, text: `${inst.name} (${id}) was removed` });
  return true;
}

// ---------- Self assessment ----------

export function standardStatus(score) {
  if (score === 0) return 'Not Started';
  return score >= 3 ? 'Complete' : 'In Progress';
}

export function canEditAssessment(inst) {
  return !inst || inst.stage === 'Application' || inst.stage === 'Self Assessment';
}

export function assessmentSummary(data) {
  const total = data.standards.reduce((sum, s) => sum + s.score, 0);
  const max = data.standards.reduce((sum, s) => sum + s.max, 0);
  const count = (st) => data.standards.filter((s) => s.status === st).length;
  return {
    total,
    max,
    pct: max ? Math.round((total / max) * 100) : 0,
    complete: count('Complete'),
    inProgress: count('In Progress'),
    notStarted: count('Not Started'),
    readyToSubmit: data.standards.every((s) => s.score > 0),
  };
}

export function setStandardScore(data, idx, score, institutionId) {
  const s = data.standards[idx];
  const wasComplete = s.status === 'Complete';
  s.score = score;
  s.status = standardStatus(score);

  const inst = findInstitution(data, institutionId);
  if (inst && inst.stage === 'Self Assessment') {
    const done = data.standards.filter((x) => x.status === 'Complete').length;
    inst.progress = Math.max(inst.progress, Math.round(25 + (done / data.standards.length) * 50));
  }
  if (!wasComplete && s.status === 'Complete') {
    const who = inst ? inst.name : 'Institution';
    logActivity(data, { type: 'assessment', institutionId, text: `${who} completed Standard ${s.id} self assessment` });
  }
}

export function setStandardNotes(data, idx, notes) {
  data.standards[idx].notes = notes;
}

export function submitAssessment(data, institutionId) {
  const inst = findInstitution(data, institutionId);
  if (!inst) return null;
  return updateInstitution(data, institutionId, { stage: 'Peer Review' });
}
