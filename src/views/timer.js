import {
  getState,
  mutate,
  startTimer,
  pauseTimer,
  resetTimer,
  setTimerPreset,
  switchTimerPhase,
  completeTimerPhase,
  getFocusSessionsForDate,
  getSubjectById
} from '../core/store.js';
import { escapeHtml, toDateKey, formatMMSS, formatMinutes, getPalette } from '../core/utils.js';
import { icon } from '../components/icons.js';
import { openModal, closeModal, showToast, toggleAmbientRain } from '../components/ui.js';

const PRESETS = [
  { key: '60/10', label: '60 / 10 Deep', focus: 60, brk: 10 },
  { key: '50/10', label: '50 / 10 Flow', focus: 50, brk: 10 },
  { key: '25/5', label: '25 / 5 Classic', focus: 25, brk: 5 }
];

const RING_R = 122;
const RING_CIRC = 2 * Math.PI * RING_R;

export function renderTimer(container) {
  const state = getState();
  const t = state.timer;
  const today = toDateKey();
  const todaySessions = getFocusSessionsForDate(today);
  const todayMins = todaySessions.reduce((s, x) => s + (Number(x.durationMins) || 0), 0);
  const todayTasks = state.tasks.filter(x => x.date === today && !x.completed);

  const totalSecs = Math.max(1, (t.phase === 'focus' ? t.focusMins : t.breakMins) * 60);
  const frac = (totalSecs - t.remainingSecs) / totalSecs;
  const offset = RING_CIRC * (1 - Math.max(0, Math.min(1, frac)));
  const isBreak = t.phase === 'break';

  container.innerHTML = `
    <div class="pomodoro-layout">
      <!-- Main Focus Sanctuary Stage -->
      <section class="timer-stage ${isBreak ? 'is-break' : ''}">
        <div class="preset-row">
          ${PRESETS.map(p => `
            <button class="pill-tab ${t.preset === p.key ? 'active' : ''}" type="button" data-timer-preset="${p.key}" data-focus="${p.focus}" data-break="${p.brk}"
              style="background:${t.preset === p.key ? '#FFFFFF' : 'rgba(247,243,251,0.85)'}; box-shadow:${t.preset === p.key ? 'var(--shadow-xs)' : 'none'}; border:1px solid ${t.preset === p.key ? 'var(--border-default)' : 'transparent'};">
              ${p.label}
            </button>
          `).join('')}
          <button class="pill-tab ${t.preset === 'custom' ? 'active' : ''}" type="button" id="timer-custom-btn"
            style="background:${t.preset === 'custom' ? '#FFFFFF' : 'rgba(247,243,251,0.85)'}; border:1px solid ${t.preset === 'custom' ? 'var(--border-default)' : 'transparent'};">
            Custom (${t.focusMins}/${t.breakMins})
          </button>
        </div>

        <div class="pill-tabs mt-2">
          <button class="pill-tab ${!isBreak ? 'active' : ''}" type="button" data-phase="focus">Focus · ${t.focusMins}m</button>
          <button class="pill-tab ${isBreak ? 'active' : ''}" type="button" data-phase="break">Break · ${t.breakMins}m</button>
        </div>

        <div class="timer-ring-wrap">
          <svg viewBox="0 0 280 280" aria-label="Pomodoro progress ring">
            <defs>
              <linearGradient id="pomoFocusGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#8768D0" />
                <stop offset="100%" stop-color="#E082AA" />
              </linearGradient>
              <linearGradient id="pomoBreakGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#E58CB0" />
                <stop offset="100%" stop-color="#C5B2EB" />
              </linearGradient>
            </defs>
            <circle cx="140" cy="140" r="${RING_R}" fill="none" stroke="rgba(235, 227, 248, 0.72)" stroke-width="12" />
            <circle cx="140" cy="140" r="${RING_R}" fill="none"
              stroke="url(#${isBreak ? 'pomoBreakGrad' : 'pomoFocusGrad'})"
              stroke-width="12" stroke-linecap="round"
              stroke-dasharray="${RING_CIRC}" stroke-dashoffset="${offset}"
              id="timer-ring-arc"
              style="transition: stroke-dashoffset 450ms linear;" />
          </svg>
          <div class="timer-ring-center">
            <div class="timer-phase-label" id="timer-phase-text">${isBreak ? 'Soft Rest' : 'Deep Focus'}</div>
            <div class="timer-digits" id="timer-digits">${formatMMSS(t.remainingSecs)}</div>
            <div class="timer-cycle-sub">${todaySessions.length} cycle${todaySessions.length === 1 ? '' : 's'} done today</div>
          </div>
        </div>

        <div class="timer-controls">
          <button class="btn btn-outline" type="button" id="timer-reset-btn" aria-label="Reset timer">
            ${icon('reset', 17)} Reset
          </button>
          <button class="btn ${isBreak ? 'btn-pink' : 'btn-gradient'} btn-lg" type="button" id="timer-toggle-btn" style="min-width:148px;">
            ${icon(t.running ? 'pause' : 'play', 17)} ${t.running ? 'Pause' : 'Start Focus'}
          </button>
          <button class="btn btn-outline" type="button" id="timer-skip-btn" aria-label="Skip phase">
            ${icon('skip', 17)} Skip
          </button>
        </div>

        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:16px;">
          ${!isBreak ? `
            <button class="btn btn-soft btn-sm" type="button" id="timer-log-complete">
              ${icon('check', 14)} Complete & Log Session
            </button>
          ` : ''}
          <button class="btn btn-ghost btn-sm" type="button" id="timer-sound-toggle">
            ${icon(t.soundEnabled ? 'sound' : 'soundOff', 15)} Chime: ${t.soundEnabled ? 'On' : 'Off'}
          </button>
          <button class="btn btn-ghost btn-sm" type="button" id="timer-ambient-toggle" style="${t.ambientEnabled ? 'color:var(--lav-700); background:var(--lav-50);' : ''}">
            ${icon('sparkle', 14)} Soft Rain: ${t.ambientEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <!-- Subject & Task Linking -->
        <div class="timer-link-bar">
          <div class="field">
            <label class="field-label" for="timer-subject-sel">Studying Subject</label>
            <select class="select input-sm" id="timer-subject-sel">
              ${state.subjects.map(s => `<option value="${s.id}" ${s.id === t.selectedSubjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="timer-task-sel">Linked Task (optional)</label>
            <select class="select input-sm" id="timer-task-sel">
              <option value="">None</option>
              ${todayTasks.map(tk => `<option value="${tk.id}" ${tk.id === t.selectedTaskId ? 'selected' : ''}>${escapeHtml(tk.title)}</option>`).join('')}
            </select>
          </div>
        </div>
      </section>

      <!-- Today's Focus Log & Quick Stats -->
      <aside class="stack-md">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Today's Focus Summary</h2>
              <p class="card-subtitle">60 min focus · 10 min restorative break</p>
            </div>
          </div>
          <div class="grid-2" style="gap:10px;">
            <div style="padding:14px; border-radius:14px; background:var(--lav-50); border:1px solid var(--border-subtle);">
              <div style="font-size:11.5px; color:var(--ink-500);">Total Focused</div>
              <div class="serif tabular" style="font-size:26px; color:var(--lav-700); margin-top:2px;">${formatMinutes(todayMins)}</div>
            </div>
            <div style="padding:14px; border-radius:14px; background:var(--pink-50); border:1px solid var(--border-pink);">
              <div style="font-size:11.5px; color:var(--ink-500);">Cycles Logged</div>
              <div class="serif tabular" style="font-size:26px; color:var(--pink-600); margin-top:2px;">${todaySessions.length}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Session Log · Today</h2>
              <p class="card-subtitle">Automatically feeds Analytics & Streaks</p>
            </div>
          </div>
          ${todaySessions.length ? `
            <div class="stack-sm">
              ${todaySessions.map(ses => {
                const sub = getSubjectById(ses.subjectId);
                const pal = getPalette(sub?.color);
                const timeStr = ses.completedAt
                  ? new Date(ses.completedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
                  : '';
                return `
                  <div class="session-log-item">
                    <div style="min-width:0;">
                      <div style="display:flex; align-items:center; gap:7px;">
                        <span class="color-dot" style="background:${pal.solid};"></span>
                        <span style="font-size:13px; font-weight:600; color:var(--ink-900);">${escapeHtml(sub?.name || 'General Focus')}</span>
                      </div>
                      <div style="font-size:11.5px; color:var(--ink-400); margin-top:2px;">Completed ${timeStr}</div>
                    </div>
                    <span class="chip chip-lav tabular">${ses.durationMins}m</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="empty-state" style="padding:24px 12px;">
              <div class="empty-state-desc">No completed sessions today yet. Press Start to begin your first 60/10 cycle.</div>
            </div>
          `}
        </div>

        <div class="card-soft">
          <div style="font-size:12.5px; font-weight:600; color:var(--lav-700); margin-bottom:4px;">Why 60/10 works for exams</div>
          <p style="font-size:12.5px; color:var(--ink-700); line-height:1.55;">
            Competitive exam papers reward sustained 1–2 hour concentration. A 60-minute deep block mirrors real exam endurance, while a screen-free 10-minute break clears mental fatigue.
          </p>
        </div>
      </aside>
    </div>
  `;

  // Bind preset buttons
  container.querySelectorAll('[data-timer-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      setTimerPreset(
        btn.getAttribute('data-timer-preset'),
        Number(btn.getAttribute('data-focus')),
        Number(btn.getAttribute('data-break'))
      );
      showToast(`Timer set to ${btn.getAttribute('data-timer-preset')}`, 'default', 1600);
    });
  });

  container.querySelector('#timer-custom-btn')?.addEventListener('click', () => {
    const cur = getState().timer;
    openModal({
      title: 'Custom Timer Cadence',
      subtitle: 'Choose your ideal deep focus and break duration.',
      bodyHtml: `
        <form id="custom-timer-form" class="form-grid">
          <div class="field">
            <label class="field-label" for="ct-focus">Focus (minutes)</label>
            <input class="input" type="number" id="ct-focus" min="5" max="180" value="${cur.focusMins}" required />
          </div>
          <div class="field">
            <label class="field-label" for="ct-break">Break (minutes)</label>
            <input class="input" type="number" id="ct-break" min="1" max="60" value="${cur.breakMins}" required />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="custom-timer-form">Apply Cadence</button>
      `,
      onMount: el => {
        el.querySelector('#custom-timer-form')?.addEventListener('submit', e => {
          e.preventDefault();
          const f = Math.min(180, Math.max(5, Number(el.querySelector('#ct-focus').value) || 60));
          const b = Math.min(60, Math.max(1, Number(el.querySelector('#ct-break').value) || 10));
          setTimerPreset('custom', f, b);
          closeModal();
          showToast(`Custom ${f}/${b} timer ready`, 'success');
        });
      }
    });
  });

  container.querySelectorAll('[data-phase]').forEach(btn => {
    btn.addEventListener('click', () => switchTimerPhase(btn.getAttribute('data-phase')));
  });

  container.querySelector('#timer-toggle-btn')?.addEventListener('click', () => {
    if (getState().timer.running) pauseTimer();
    else startTimer();
  });

  container.querySelector('#timer-reset-btn')?.addEventListener('click', () => {
    resetTimer();
    showToast('Timer reset', 'default', 1400);
  });

  container.querySelector('#timer-skip-btn')?.addEventListener('click', () => {
    const nextPhase = getState().timer.phase === 'focus' ? 'break' : 'focus';
    switchTimerPhase(nextPhase);
  });

  container.querySelector('#timer-log-complete')?.addEventListener('click', () => {
    const cur = getState().timer;
    const elapsed = Math.round((cur.focusMins * 60 - cur.remainingSecs) / 60);
    const logged = elapsed >= 5 ? elapsed : cur.focusMins;
    completeTimerPhase(false, logged);
  });

  container.querySelector('#timer-sound-toggle')?.addEventListener('click', () => {
    mutate(s => { s.timer.soundEnabled = !s.timer.soundEnabled; });
  });

  container.querySelector('#timer-ambient-toggle')?.addEventListener('click', () => {
    const next = !getState().timer.ambientEnabled;
    toggleAmbientRain(next);
    mutate(s => { s.timer.ambientEnabled = next; });
  });

  container.querySelector('#timer-subject-sel')?.addEventListener('change', e => {
    mutate(s => { s.timer.selectedSubjectId = e.target.value; });
  });

  container.querySelector('#timer-task-sel')?.addEventListener('change', e => {
    mutate(s => { s.timer.selectedTaskId = e.target.value || null; });
  });
}

export function updateTimerLiveUI() {
  const digits = document.getElementById('timer-digits');
  const arc = document.getElementById('timer-ring-arc');
  if (!digits) return;
  const t = getState().timer;
  digits.textContent = formatMMSS(t.remainingSecs);
  if (arc) {
    const total = Math.max(1, (t.phase === 'focus' ? t.focusMins : t.breakMins) * 60);
    const frac = (total - t.remainingSecs) / total;
    arc.setAttribute('stroke-dashoffset', String(RING_CIRC * (1 - Math.max(0, Math.min(1, frac)))));
  }
}
