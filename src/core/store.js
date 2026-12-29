import { buildSeedState } from '../data/seedData.js';
import { toDateKey, addDays, diffDays, uid } from './utils.js';

const STORAGE_KEY = 'lavendra_study_state_v2';

let state = loadInitialState();
const listeners = new Set();
let timerTickHandle = null;
let onTimerCompleteCallback = null;

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildSeedState('UPSC');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subjects)) {
      return buildSeedState('UPSC');
    }
    // Reconcile running timer against real clock after reload
    if (parsed.timer && parsed.timer.running && parsed.timer.targetEndMs) {
      const rem = Math.round((parsed.timer.targetEndMs - Date.now()) / 1000);
      if (rem <= 0) {
        parsed.timer.remainingSecs = 0;
        parsed.timer.running = false;
        parsed.timer.targetEndMs = null;
      } else {
        parsed.timer.remainingSecs = rem;
      }
    }
    if (parsed.profile && parsed.profile.name === 'Aanya') {
      parsed.profile.name = 'Jotsna';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return buildSeedState('UPSC');
  }
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist to localStorage:', err);
  }
}

export function emit(reason = 'change') {
  persist();
  listeners.forEach(fn => fn(state, reason));
}

export function mutate(updater, reason = 'change') {
  updater(state);
  emit(reason);
}

export function replaceState(newState) {
  state = newState;
  stopTimerLoop();
  if (state.timer?.running && state.timer?.targetEndMs) {
    startTimerLoop();
  }
  emit('reset');
}

export function resetToTemplate(templateKey = 'UPSC') {
  replaceState(buildSeedState(templateKey));
}

export function exportStateJSON() {
  return JSON.stringify(state, null, 2);
}

export function importStateJSON(raw) {
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subjects) || !Array.isArray(parsed.tasks)) {
    throw new Error('Invalid Lavendra backup file.');
  }
  replaceState(parsed);
}

/* ==========================================================================
   Global Persistent Pomodoro Timer Engine (Default 60/10)
   ========================================================================== */

export function setTimerCompleteHandler(fn) {
  onTimerCompleteCallback = fn;
}

function startTimerLoop() {
  stopTimerLoop();
  timerTickHandle = setInterval(() => {
    const t = state.timer;
    if (!t.running || !t.targetEndMs) {
      stopTimerLoop();
      return;
    }
    const rem = Math.max(0, Math.round((t.targetEndMs - Date.now()) / 1000));
    t.remainingSecs = rem;
    if (rem <= 0) {
      completeTimerPhase(true);
    } else {
      listeners.forEach(fn => fn(state, 'timer-tick'));
    }
  }, 500);
}

function stopTimerLoop() {
  if (timerTickHandle) {
    clearInterval(timerTickHandle);
    timerTickHandle = null;
  }
}

export function bootTimerIfRunning() {
  if (state.timer?.running && state.timer?.targetEndMs) {
    const rem = Math.round((state.timer.targetEndMs - Date.now()) / 1000);
    if (rem <= 0) {
      completeTimerPhase(true);
    } else {
      state.timer.remainingSecs = rem;
      startTimerLoop();
    }
  }
}

export function startTimer() {
  const t = state.timer;
  if (t.remainingSecs <= 0) {
    t.remainingSecs = (t.phase === 'focus' ? t.focusMins : t.breakMins) * 60;
  }
  t.running = true;
  t.targetEndMs = Date.now() + t.remainingSecs * 1000;
  startTimerLoop();
  emit('timer-state');
}

export function pauseTimer() {
  const t = state.timer;
  if (t.running && t.targetEndMs) {
    t.remainingSecs = Math.max(0, Math.round((t.targetEndMs - Date.now()) / 1000));
  }
  t.running = false;
  t.targetEndMs = null;
  stopTimerLoop();
  emit('timer-state');
}

export function resetTimer() {
  const t = state.timer;
  t.running = false;
  t.targetEndMs = null;
  t.remainingSecs = (t.phase === 'focus' ? t.focusMins : t.breakMins) * 60;
  stopTimerLoop();
  emit('timer-state');
}

export function setTimerPreset(preset, focusMins, breakMins) {
  const t = state.timer;
  t.running = false;
  t.targetEndMs = null;
  t.preset = preset;
  t.focusMins = focusMins;
  t.breakMins = breakMins;
  t.phase = 'focus';
  t.remainingSecs = focusMins * 60;
  stopTimerLoop();
  emit('timer-state');
}

export function switchTimerPhase(phase) {
  const t = state.timer;
  t.running = false;
  t.targetEndMs = null;
  t.phase = phase;
  t.remainingSecs = (phase === 'focus' ? t.focusMins : t.breakMins) * 60;
  stopTimerLoop();
  emit('timer-state');
}

export function completeTimerPhase(autoTriggered = false, logEarlyMins = null) {
  const t = state.timer;
  stopTimerLoop();
  const completedPhase = t.phase;
  t.running = false;
  t.targetEndMs = null;

  let loggedMins = 0;
  if (completedPhase === 'focus') {
    if (logEarlyMins !== null) {
      loggedMins = Math.max(1, Math.round(logEarlyMins));
    } else if (autoTriggered) {
      loggedMins = t.focusMins;
    } else {
      const elapsed = Math.round((t.focusMins * 60 - t.remainingSecs) / 60);
      loggedMins = elapsed >= 1 ? elapsed : t.focusMins;
    }
    state.sessions.unshift({
      id: uid('ses'),
      date: toDateKey(),
      subjectId: t.selectedSubjectId || state.subjects[0]?.id || null,
      taskId: t.selectedTaskId || null,
      durationMins: loggedMins,
      phase: 'focus',
      completedAt: new Date().toISOString()
    });
    t.phase = 'break';
    t.remainingSecs = t.breakMins * 60;
  } else {
    t.phase = 'focus';
    t.remainingSecs = t.focusMins * 60;
  }

  emit('timer-complete');
  if (onTimerCompleteCallback) {
    onTimerCompleteCallback({ completedPhase, loggedMins, autoTriggered });
  }
}

/* ==========================================================================
   Computed Selectors (used by Dashboard, Analytics, Goals & Streaks)
   ========================================================================== */

export function getSubjectById(id) {
  return state.subjects.find(s => s.id === id) || null;
}

export function getMinutesForDate(dateKey) {
  return state.sessions
    .filter(s => s.phase === 'focus' && s.date === dateKey)
    .reduce((sum, s) => sum + (Number(s.durationMins) || 0), 0);
}

export function getFocusSessionsForDate(dateKey) {
  return state.sessions.filter(s => s.phase === 'focus' && s.date === dateKey);
}

export function getRevisionsCompletedOnDate(dateKey) {
  let count = 0;
  state.revisions.forEach(r => {
    if (r.r1Date === dateKey) count++;
    if (r.r2Date === dateKey) count++;
    if (r.r3Date === dateKey) count++;
  });
  return count;
}

export function getMcqsSolvedOnDate(dateKey) {
  return state.mcqHistory
    .filter(h => h.date === dateKey)
    .reduce((sum, h) => sum + (Number(h.total) || 0), 0);
}

export function getSyllabusStats() {
  let total = 0;
  let completed = 0;
  let inProgress = 0;
  state.subjects.forEach(sub => {
    sub.topics.forEach(t => {
      total++;
      if (t.status === 'completed') completed++;
      else if (t.status === 'in-progress') inProgress++;
    });
  });
  const pct = total ? Math.round((completed / total) * 100) : 0;
  return { total, completed, inProgress, notStarted: total - completed - inProgress, pct };
}

export function getSubjectHoursMap(dateKeysSet = null) {
  const map = {};
  state.subjects.forEach(s => { map[s.id] = 0; });
  state.sessions.forEach(ses => {
    if (ses.phase !== 'focus') return;
    if (dateKeysSet && !dateKeysSet.has(ses.date)) return;
    const id = ses.subjectId || state.subjects[0]?.id;
    if (id) map[id] = (map[id] || 0) + (Number(ses.durationMins) || 0);
  });
  return map;
}

export function getRevisionDueStats() {
  const today = toDateKey();
  let dueToday = 0;
  let overdue = 0;
  let mastered = 0;
  let upcoming = 0;
  state.revisions.forEach(r => {
    if (r.r1Done && r.r2Done && r.r3Done) {
      mastered++;
    } else if (r.nextDue) {
      const d = diffDays(today, r.nextDue);
      if (d < 0) overdue++;
      else if (d === 0) dueToday++;
      else if (d <= 7) upcoming++;
    }
  });
  return { dueToday, overdue, dueAndOverdue: dueToday + overdue, mastered, upcoming, total: state.revisions.length };
}

export function getMockStats() {
  if (!state.mocks.length) {
    return { count: 0, avgPct: 0, bestPct: 0, latestPercentile: null, avgAccuracy: 0, delta: 0 };
  }
  const sorted = [...state.mocks].sort((a, b) => a.date.localeCompare(b.date));
  const pcts = sorted.map(m => (m.maxMarks > 0 ? (m.score / m.maxMarks) * 100 : 0));
  const avgPct = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
  const bestPct = Math.round(Math.max(...pcts));
  const latest = sorted[sorted.length - 1];
  const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;
  const delta = prev
    ? Math.round(pcts[pcts.length - 1] - pcts[pcts.length - 2])
    : 0;
  const accs = sorted
    .filter(m => (m.correct + m.wrong) > 0)
    .map(m => (m.correct / (m.correct + m.wrong)) * 100);
  const avgAccuracy = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : 0;
  return {
    count: sorted.length,
    avgPct,
    bestPct,
    latestPercentile: latest.percentile ?? null,
    avgAccuracy,
    delta
  };
}

export function isDayActive(dateKey) {
  if (getMinutesForDate(dateKey) >= 20) return true;
  if (state.tasks.some(t => t.date === dateKey && t.completed)) return true;
  if (getMcqsSolvedOnDate(dateKey) >= 5) return true;
  if (getRevisionsCompletedOnDate(dateKey) > 0) return true;
  return false;
}

export function getStreakStats() {
  const today = toDateKey();
  const restSet = new Set(state.restDays || []);

  // Build set of active dates across last 120 days
  const activeDates = new Set();
  state.sessions.forEach(s => { if (s.phase === 'focus') activeDates.add(s.date); });
  state.tasks.forEach(t => { if (t.completed) activeDates.add(t.date); });
  state.mcqHistory.forEach(h => activeDates.add(h.date));
  state.revisions.forEach(r => {
    if (r.r1Date) activeDates.add(r.r1Date);
    if (r.r2Date) activeDates.add(r.r2Date);
    if (r.r3Date) activeDates.add(r.r3Date);
  });

  // Current streak (allowing today not done yet if yesterday was active)
  let current = 0;
  let cursor = today;
  if (!activeDates.has(cursor) && !restSet.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  while (activeDates.has(cursor) || restSet.has(cursor)) {
    if (activeDates.has(cursor)) current++;
    cursor = addDays(cursor, -1);
    if (current > 400) break;
  }

  // Best streak ever
  const allSorted = Array.from(new Set([...activeDates, ...restSet])).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  allSorted.forEach(dk => {
    if (prev && diffDays(prev, dk) === 1) {
      if (activeDates.has(dk)) run++;
    } else {
      run = activeDates.has(dk) ? 1 : 0;
    }
    if (run > best) best = run;
    prev = dk;
  });

  return {
    current,
    best: Math.max(best, current),
    totalActiveDays: activeDates.size,
    todayActive: activeDates.has(today)
  };
}

export function isGoalCompleteForDate(goal, dateKey) {
  if (goal.type === 'auto-pomodoro') {
    return getFocusSessionsForDate(dateKey).length >= (goal.target || 1);
  }
  if (goal.type === 'auto-mcq') {
    return getMcqsSolvedOnDate(dateKey) >= (goal.target || 1);
  }
  if (goal.type === 'auto-revision') {
    return getRevisionsCompletedOnDate(dateKey) >= (goal.target || 1);
  }
  return Array.isArray(goal.completedDates) && goal.completedDates.includes(dateKey);
}

export function getGoalProgressForDate(goal, dateKey) {
  if (goal.type === 'auto-pomodoro') {
    return Math.min(goal.target, getFocusSessionsForDate(dateKey).length);
  }
  if (goal.type === 'auto-mcq') {
    return Math.min(goal.target, getMcqsSolvedOnDate(dateKey));
  }
  if (goal.type === 'auto-revision') {
    return Math.min(goal.target, getRevisionsCompletedOnDate(dateKey));
  }
  return isGoalCompleteForDate(goal, dateKey) ? 1 : 0;
}

export function computeNextRevisionDue(item, fromDate = toDateKey()) {
  const iv = state.revisionIntervals || { r1: 3, r2: 7, r3: 21 };
  if (!item.r1Done) return addDays(fromDate, iv.r1);
  if (!item.r2Done) return addDays(item.r1Date || fromDate, iv.r2);
  if (!item.r3Done) return addDays(item.r2Date || fromDate, iv.r3);
  return null;
}

export function ensureRevisionForTopic(subjectId, topic) {
  const exists = state.revisions.find(r => r.topicId === topic.id);
  if (exists) return false;
  const iv = state.revisionIntervals || { r1: 3, r2: 7, r3: 21 };
  state.revisions.unshift({
    id: uid('rev'),
    topicId: topic.id,
    subjectId,
    title: topic.title,
    r1Done: false, r1Date: null,
    r2Done: false, r2Date: null,
    r3Done: false, r3Date: null,
    nextDue: addDays(toDateKey(), iv.r1),
    confidence: 'mid',
    notes: ''
  });
  return true;
}

export function getTotalMcqsAttemptedAllTime() {
  return state.mcqHistory.reduce((sum, h) => sum + (Number(h.total) || 0), 0);
}
