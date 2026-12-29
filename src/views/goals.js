import {
  getState,
  mutate,
  getStreakStats,
  getMinutesForDate,
  isDayActive,
  isGoalCompleteForDate,
  getGoalProgressForDate,
  getTotalMcqsAttemptedAllTime
} from '../core/store.js';
import { escapeHtml, toDateKey, addDays, formatMinutes, uid } from '../core/utils.js';
import { icon } from '../components/icons.js';
import { openModal, closeModal, showToast } from '../components/ui.js';

export function renderGoals(container) {
  const state = getState();
  const today = toDateKey();
  const streak = getStreakStats();
  const todayMins = getMinutesForDate(today);
  const goalHours = state.profile.dailyGoalHours || 6;
  const pct = Math.min(100, Math.round((todayMins / (goalHours * 60)) * 100));
  const restSet = new Set(state.restDays || []);
  const isTodayRest = restSet.has(today);

  const completedGoals = state.dailyGoals.filter(g => isGoalCompleteForDate(g, today)).length;

  // 30-day mosaic calendar
  const mosaicHtml = Array.from({ length: 30 }, (_, i) => {
    const dk = addDays(today, -(29 - i));
    const dayNum = Number(dk.split('-')[2]);
    const hit = isDayActive(dk);
    const isRest = restSet.has(dk);
    const cls = ['mosaic-day'];
    if (hit) cls.push('hit');
    else if (isRest) cls.push('rest');
    if (i === 29) cls.push('today');
    return `<div class="${cls.join(' ')}" title="${dk}: ${hit ? 'Active' : isRest ? 'Rest day' : 'Missed'}">${dayNum}</div>`;
  }).join('');

  // Milestones / Badges computed live from real state
  const totalSessions = state.sessions.filter(s => s.phase === 'focus').length;
  const totalMcqs = getTotalMcqsAttemptedAllTime();
  const masteredRev = state.revisions.filter(r => r.r1Done && r.r2Done && r.r3Done).length;

  const badges = [
    { name: 'First Spark', desc: 'Complete 1 focus cycle', iconName: 'sparkle', unlocked: totalSessions >= 1 },
    { name: '7-Day Rhythm', desc: 'Reach a 7-day streak', iconName: 'flame', unlocked: streak.best >= 7 },
    { name: '14-Day Devotion', desc: 'Reach a 14-day streak', iconName: 'award', unlocked: streak.best >= 14 },
    { name: 'Mock Brave', desc: 'Log 5+ mock tests', iconName: 'mocks', unlocked: state.mocks.length >= 5 },
    { name: 'MCQ Scholar', desc: 'Attempt 50+ MCQs', iconName: 'mcq', unlocked: totalMcqs >= 50 },
    { name: 'Revision Architect', desc: 'Master 3+ topics (3/3)', iconName: 'revision', unlocked: masteredRev >= 3 },
    { name: 'Deep Hour Club', desc: 'Log 20+ focus sessions', iconName: 'timer', unlocked: totalSessions >= 20 },
    { name: '30-Day Serenity', desc: 'Reach a 30-day streak', iconName: 'goals', unlocked: streak.best >= 30 }
  ];

  container.innerHTML = `
    <div class="stack-lg">
      <!-- Hero Streak Banner -->
      <section class="streak-hero">
        <div>
          <div style="display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:var(--pink-600);">
            ${icon('flame', 15)} Active Study Streak
          </div>
          <div style="display:flex; align-items:baseline; gap:12px; margin-top:8px;">
            <span class="streak-big-num">${streak.current}</span>
            <span style="font-size:18px; color:var(--ink-500); font-weight:500;">consecutive days</span>
          </div>
          <div style="display:flex; gap:18px; flex-wrap:wrap; margin-top:12px; font-size:13px; color:var(--ink-500);">
            <span>Best streak: <strong style="color:var(--ink-900);">${streak.best} days</strong></span>
            <span>Total active days: <strong style="color:var(--ink-900);">${streak.totalActiveDays}</strong></span>
          </div>
          <div style="margin-top:16px; display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn ${isTodayRest ? 'btn-pink' : 'btn-outline'} btn-sm" type="button" id="toggle-rest-day">
              ${icon('calendar', 14)} ${isTodayRest ? 'Rest Day Active (Protects Streak)' : 'Mark Today as Rest Day'}
            </button>
          </div>
        </div>

        <div>
          <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:600; color:var(--ink-500); margin-bottom:8px;">
            <span>Last 30 Days</span>
            <span>${streak.todayActive ? 'Today counted' : 'Log a task/session today'}</span>
          </div>
          <div class="calendar-mosaic">${mosaicHtml}</div>
        </div>
      </section>

      <!-- Daily Target & Checklist -->
      <section class="grid-dash-rev">
        <div class="stack-md">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Daily Study Hour Goal</h2>
                <p class="card-subtitle">${formatMinutes(todayMins)} logged today · ${pct}% achieved</p>
              </div>
              <span class="chip chip-lav tabular" id="goal-hours-chip">${goalHours}h / day</span>
            </div>
            <input class="range-slider" type="range" id="goal-hours-slider" min="1" max="14" step="0.5" value="${goalHours}" aria-label="Daily study hour target" />
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:12px;">
              ${[2, 4, 6, 8, 10, 12].map(h => `
                <button class="pill-tab ${goalHours === h ? 'active' : ''}" type="button" data-quick-goal="${h}"
                  style="background:${goalHours === h ? 'var(--lav-100)' : 'var(--bg-surface-soft)'}; border:1px solid ${goalHours === h ? 'var(--lav-300)' : 'transparent'};">
                  ${h}h
                </button>
              `).join('')}
            </div>
            <div class="progress-track thick mt-3">
              <div class="progress-fill" style="width:${pct}%;"></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Daily Reflection</h2>
                <p class="card-subtitle">Short note on what clicked today</p>
              </div>
            </div>
            <textarea class="textarea" id="daily-reflection-input" rows="4" placeholder="What went well today? One thing to focus on tomorrow...">${escapeHtml(state.reflections?.[today] || '')}</textarea>
            <div style="display:flex; justify-content:flex-end; margin-top:10px;">
              <button class="btn btn-soft btn-sm" type="button" id="save-reflection-btn">${icon('check', 14)} Save Note</button>
            </div>
          </div>
        </div>

        <!-- Daily Goals Checklist -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Daily Goals & Habits</h2>
              <p class="card-subtitle">${completedGoals} of ${state.dailyGoals.length} completed today</p>
            </div>
            <button class="btn btn-primary btn-sm" type="button" id="add-goal-btn">
              ${icon('plus', 15)} Add Goal
            </button>
          </div>
          <div class="stack-sm">
            ${state.dailyGoals.map(g => {
              const done = isGoalCompleteForDate(g, today);
              const prog = getGoalProgressForDate(g, today);
              const isAuto = g.type && g.type.startsWith('auto-');
              return `
                <div class="task-row ${done ? 'done' : ''}">
                  <button class="check-btn ${done ? 'checked mint' : ''}" type="button" data-toggle-goal="${g.id}" ${isAuto ? 'disabled title="Auto-tracked from your study activity"' : ''} aria-label="Toggle goal">
                    ${icon('check', 13)}
                  </button>
                  <div class="task-main">
                    <div class="task-title">${escapeHtml(g.title)}</div>
                    <div class="task-meta">
                      ${isAuto
                        ? `<span class="chip chip-lav tabular">Auto · ${prog}/${g.target}</span>`
                        : `<span class="chip chip-neutral">Daily Habit</span>`
                      }
                    </div>
                  </div>
                  <button class="icon-btn danger" type="button" data-del-goal="${g.id}" title="Delete goal">${icon('trash', 14)}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- Milestone Badges -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Consistency Milestones</h2>
            <p class="card-subtitle">${badges.filter(b => b.unlocked).length} of ${badges.length} unlocked</p>
          </div>
        </div>
        <div class="badge-grid">
          ${badges.map(b => `
            <div class="badge-tile ${b.unlocked ? 'unlocked' : ''}">
              <div class="badge-icon-circle">${icon(b.iconName, 19)}</div>
              <div class="badge-tile-name">${b.name}</div>
              <div class="badge-tile-desc">${b.desc}</div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  // Slider
  const slider = container.querySelector('#goal-hours-slider');
  slider?.addEventListener('input', e => {
    const chip = container.querySelector('#goal-hours-chip');
    if (chip) chip.textContent = `${e.target.value}h / day`;
  });
  slider?.addEventListener('change', e => {
    mutate(s => { s.profile.dailyGoalHours = Number(e.target.value); });
    showToast(`Daily goal updated to ${e.target.value}h`, 'success', 1600);
  });

  container.querySelectorAll('[data-quick-goal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const h = Number(btn.getAttribute('data-quick-goal'));
      mutate(s => { s.profile.dailyGoalHours = h; });
      showToast(`Daily goal set to ${h}h`, 'success', 1600);
    });
  });

  container.querySelector('#toggle-rest-day')?.addEventListener('click', () => {
    mutate(s => {
      if (!Array.isArray(s.restDays)) s.restDays = [];
      const idx = s.restDays.indexOf(today);
      if (idx === -1) s.restDays.push(today);
      else s.restDays.splice(idx, 1);
    });
    showToast(isTodayRest ? 'Rest day removed' : 'Rest day active — your streak is protected!', 'pink');
  });

  container.querySelector('#save-reflection-btn')?.addEventListener('click', () => {
    const val = container.querySelector('#daily-reflection-input').value.trim();
    mutate(s => {
      if (!s.reflections) s.reflections = {};
      s.reflections[today] = val;
    });
    showToast('Daily reflection saved', 'success');
  });

  container.querySelectorAll('[data-toggle-goal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-goal');
      mutate(s => {
        const g = s.dailyGoals.find(x => x.id === id);
        if (!g || (g.type && g.type.startsWith('auto-'))) return;
        if (!Array.isArray(g.completedDates)) g.completedDates = [];
        const idx = g.completedDates.indexOf(today);
        if (idx === -1) g.completedDates.push(today);
        else g.completedDates.splice(idx, 1);
      });
    });
  });

  container.querySelectorAll('[data-del-goal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-del-goal');
      mutate(s => { s.dailyGoals = s.dailyGoals.filter(x => x.id !== id); });
      showToast('Goal removed', 'default');
    });
  });

  container.querySelector('#add-goal-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Add Daily Goal',
      bodyHtml: `
        <form id="goal-form" class="stack-md">
          <div class="field">
            <label class="field-label" for="gf-title">Goal / Habit *</label>
            <input class="input" id="gf-title" required placeholder="e.g., Practice 2 answer writing questions" />
          </div>
          <div class="field">
            <label class="field-label" for="gf-type">Tracking type</label>
            <select class="select" id="gf-type">
              <option value="manual">Manual check-off habit</option>
              <option value="auto-pomodoro">Auto: Pomodoro cycles completed</option>
              <option value="auto-mcq">Auto: MCQs solved today</option>
              <option value="auto-revision">Auto: Revisions cleared today</option>
            </select>
          </div>
          <div class="field" id="gf-target-wrap" style="display:none;">
            <label class="field-label" for="gf-target">Daily target count</label>
            <input class="input" type="number" id="gf-target" min="1" max="200" value="3" />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="goal-form">Add Goal</button>
      `,
      onMount: el => {
        const typeSel = el.querySelector('#gf-type');
        const tWrap = el.querySelector('#gf-target-wrap');
        typeSel?.addEventListener('change', () => {
          tWrap.style.display = typeSel.value === 'manual' ? 'none' : 'flex';
        });
        el.querySelector('#goal-form')?.addEventListener('submit', e => {
          e.preventDefault();
          const title = el.querySelector('#gf-title').value.trim();
          if (!title) return;
          const type = typeSel.value;
          const target = type === 'manual' ? 1 : Math.max(1, Number(el.querySelector('#gf-target').value) || 1);
          mutate(s => {
            s.dailyGoals.push({ id: uid('goal'), title, type, target, completedDates: [] });
          });
          closeModal();
          showToast('Daily goal added!', 'success');
        });
      }
    });
  });
}
