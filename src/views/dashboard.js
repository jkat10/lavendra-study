import {
  getState,
  mutate,
  getMinutesForDate,
  getSyllabusStats,
  getRevisionDueStats,
  getMockStats,
  getStreakStats,
  getSubjectById,
  startTimer,
  pauseTimer,
  isGoalCompleteForDate,
  computeNextRevisionDue,
  isDayActive
} from '../core/store.js';
import {
  escapeHtml,
  toDateKey,
  addDays,
  diffDays,
  formatMinutes,
  formatHours,
  formatMMSS,
  formatWeekday,
  getGreeting,
  getPalette
} from '../core/utils.js';
import { icon } from '../components/icons.js';
import { renderBarChart } from '../components/charts.js';
import { showToast, bindChartTooltips } from '../components/ui.js';

const QUOTES = [
  'Quiet consistency builds unshakeable ranks — one deep 60-minute block at a time.',
  'Small daily revisions turn unfamiliar chapters into effortless recall.',
  'Stay gentle with your pace, and relentless with your daily rhythm.',
  'Every mock mistake analyzed today is marks protected on exam morning.'
];

export function renderDashboard(container, { navigate }) {
  const state = getState();
  const today = toDateKey();
  const todayMins = getMinutesForDate(today);
  const goalMins = (state.profile.dailyGoalHours || 6) * 60;
  const studyPct = Math.min(100, Math.round((todayMins / Math.max(goalMins, 1)) * 100));
  const syllabus = getSyllabusStats();
  const revStats = getRevisionDueStats();
  const mockStats = getMockStats();
  const streak = getStreakStats();
  const daysLeft = Math.max(0, diffDays(today, state.profile.examDate || addDays(today, 120)));

  const todayTasks = state.tasks
    .filter(t => t.date === today)
    .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.startTime || '').localeCompare(b.startTime || ''));

  const dueRevisions = state.revisions
    .filter(r => !(r.r1Done && r.r2Done && r.r3Done) && r.nextDue && diffDays(today, r.nextDue) <= 0)
    .sort((a, b) => (a.nextDue || '').localeCompare(b.nextDue || ''))
    .slice(0, 4);

  // Past 7 days bar chart data
  const weekData = [];
  for (let i = 6; i >= 0; i--) {
    const dk = addDays(today, -i);
    const mins = getMinutesForDate(dk);
    weekData.push({
      label: i === 0 ? 'Today' : formatWeekday(dk),
      tooltipTitle: i === 0 ? 'Today' : dk,
      value: Number((mins / 60).toFixed(2)),
      extra: `${mins}m focused`,
      highlight: i === 0
    });
  }

  // Mini timer values
  const t = state.timer;
  const totalPhaseSecs = (t.phase === 'focus' ? t.focusMins : t.breakMins) * 60;
  const timerFrac = totalPhaseSecs > 0 ? (totalPhaseSecs - t.remainingSecs) / totalPhaseSecs : 0;
  const miniR = 34;
  const miniCirc = 2 * Math.PI * miniR;
  const miniOffset = miniCirc * (1 - Math.max(0, Math.min(1, timerFrac)));

  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  // Last 7 days streak ribbon
  const streakDaysHtml = Array.from({ length: 7 }, (_, i) => {
    const dk = addDays(today, -(6 - i));
    const hit = isDayActive(dk);
    return `
      <div class="streak-day">
        <div class="streak-day-dot ${hit ? 'hit' : ''} ${i === 6 ? 'today' : ''}">
          ${hit ? icon('check', 13) : ''}
        </div>
        <span class="streak-day-label">${i === 6 ? 'Now' : formatWeekday(dk)}</span>
      </div>
    `;
  }).join('');

  const goalsDone = state.dailyGoals.filter(g => isGoalCompleteForDate(g, today)).length;

  container.innerHTML = `
    <div class="stack-lg">
      <!-- Hero Greeting Banner -->
      <section class="hero-banner">
        <div>
          <h1 class="hero-greeting">${getGreeting()}, ${escapeHtml(state.profile.name || 'Aspirant')}</h1>
          <p class="hero-quote">${escapeHtml(quote)}</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">
            <button class="btn btn-primary" type="button" id="dash-start-focus">
              ${icon('timer', 16)} ${t.running ? 'Resume Focus Room' : 'Start 60/10 Focus'}
            </button>
            <button class="btn btn-outline" type="button" id="dash-open-mcq">
              ${icon('mcq', 16)} Practice MCQs
            </button>
          </div>
        </div>
        <div class="hero-right">
          <div class="countdown-box">
            <div class="countdown-num">${daysLeft}</div>
            <div class="countdown-label">Days to Exam</div>
            <div style="font-size:11px; color:var(--ink-500); margin-top:3px; font-weight:500;">${escapeHtml(state.profile.examName)}</div>
          </div>
        </div>
      </section>

      <!-- 4 Core KPI Cards -->
      <section class="grid-4">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Today's Study</span>
            <span class="kpi-icon lav">${icon('clock', 17)}</span>
          </div>
          <div class="kpi-value">${formatMinutes(todayMins)}</div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${studyPct}%;"></div>
          </div>
          <div class="kpi-meta">${studyPct}% of ${state.profile.dailyGoalHours}h daily goal</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Study Streak</span>
            <span class="kpi-icon pink">${icon('flame', 17)}</span>
          </div>
          <div class="kpi-value">${streak.current} <span style="font-size:15px; font-family:var(--font-sans); color:var(--ink-400); font-weight:500;">days</span></div>
          <div class="kpi-meta">Best streak: ${streak.best} days · ${goalsDone}/${state.dailyGoals.length} goals</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Syllabus Done</span>
            <span class="kpi-icon mint">${icon('syllabus', 17)}</span>
          </div>
          <div class="kpi-value">${syllabus.pct}%</div>
          <div class="progress-track">
            <div class="progress-fill mint" style="width:${syllabus.pct}%;"></div>
          </div>
          <div class="kpi-meta">${syllabus.completed} of ${syllabus.total} topics complete</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Avg Mock Score</span>
            <span class="kpi-icon amber">${icon('mocks', 17)}</span>
          </div>
          <div class="kpi-value">${mockStats.avgPct}%</div>
          <div class="kpi-meta">
            ${mockStats.count ? `Best ${mockStats.bestPct}% · ${mockStats.delta >= 0 ? '+' : ''}${mockStats.delta}% trend` : 'Log your first mock'}
          </div>
        </div>
      </section>

      <!-- Main 2-Column Workspace -->
      <section class="grid-dash">
        <!-- Left Column: Today's Tasks + Weekly Chart -->
        <div class="stack-md">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today's Study Plan</h2>
                <p class="card-subtitle">${todayTasks.filter(x => x.completed).length} of ${todayTasks.length} tasks completed</p>
              </div>
              <button class="btn btn-soft btn-sm" type="button" data-nav="planner">
                Open Planner ${icon('arrowRight', 14)}
              </button>
            </div>
            ${todayTasks.length ? `
              <div class="stack-sm">
                ${todayTasks.slice(0, 5).map(task => {
                  const sub = getSubjectById(task.subjectId);
                  const pal = getPalette(sub?.color);
                  return `
                    <div class="task-row ${task.completed ? 'done' : ''}">
                      <button class="check-btn ${task.completed ? 'checked' : ''}" type="button" data-dash-toggle-task="${task.id}" aria-label="Toggle task">
                        ${icon('check', 13)}
                      </button>
                      <div class="task-main">
                        <div class="task-title">${escapeHtml(task.title)}</div>
                        <div class="task-meta">
                          ${sub ? `<span class="chip" style="background:${pal.bg}; color:${pal.color};">${escapeHtml(sub.name)}</span>` : ''}
                          <span>${task.startTime || ''} · ${task.durationMins}m</span>
                          <span class="chip ${task.priority === 'High' ? 'chip-pink' : 'chip-neutral'}">${task.priority}</span>
                        </div>
                      </div>
                      ${!task.completed ? `
                        <button class="icon-btn" type="button" data-dash-focus-task="${task.id}" title="Focus on this task">
                          ${icon('play', 14)}
                        </button>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="empty-state" style="padding:26px 12px;">
                <div class="empty-state-desc">No study blocks planned for today yet.</div>
                <button class="btn btn-soft btn-sm" type="button" data-nav="planner">Add Today's Tasks</button>
              </div>
            `}
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Past 7 Days Focus</h2>
                <p class="card-subtitle">Daily hours logged vs ${state.profile.dailyGoalHours}h target</p>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-nav="analytics">
                Full Analytics ${icon('arrowRight', 14)}
              </button>
            </div>
            ${renderBarChart({ data: weekData, goalValue: state.profile.dailyGoalHours, height: 200, unit: 'h', barGradientId: 'dashWeekGrad' })}
          </div>
        </div>

        <!-- Right Column: Mini Timer + Revisions Due + Streak Ribbon -->
        <div class="stack-md">
          <div class="mini-timer-card">
            <div class="mini-timer-ring">
              <svg width="82" height="82" viewBox="0 0 82 82" style="transform:rotate(-90deg);">
                <circle cx="41" cy="41" r="${miniR}" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="7" />
                <circle cx="41" cy="41" r="${miniR}" fill="none" stroke="${t.phase === 'break' ? '#D96F9B' : '#8768D0'}" stroke-width="7" stroke-linecap="round"
                  stroke-dasharray="${miniCirc}" stroke-dashoffset="${miniOffset}" id="dash-mini-ring-arc" />
              </svg>
              <div class="mini-timer-ring-label" id="dash-mini-timer-digits">${formatMMSS(t.remainingSecs)}</div>
            </div>
            <div class="mini-timer-info">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:${t.phase === 'break' ? 'var(--pink-600)' : 'var(--lav-600)'};">
                ${t.phase === 'break' ? 'Soft Break' : 'Deep Focus'} · ${t.preset}
              </div>
              <div style="font-size:14px; font-weight:600; color:var(--ink-900); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${escapeHtml(getSubjectById(t.selectedSubjectId)?.name || 'Pomodoro Timer')}
              </div>
              <div style="display:flex; gap:8px; margin-top:10px;">
                <button class="btn ${t.running ? 'btn-outline' : 'btn-primary'} btn-sm" type="button" id="dash-timer-toggle">
                  ${icon(t.running ? 'pause' : 'play', 12)} ${t.running ? 'Pause' : 'Start'}
                </button>
                <button class="btn btn-soft btn-sm" type="button" data-nav="timer">Expand</button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Revisions Due</h2>
                <p class="card-subtitle">${revStats.dueAndOverdue} due now · ${revStats.mastered} mastered (3/3)</p>
              </div>
              <button class="btn btn-soft btn-sm" type="button" data-nav="revision">
                Manage ${icon('arrowRight', 14)}
              </button>
            </div>
            ${dueRevisions.length ? `
              <div class="stack-sm">
                ${dueRevisions.map(item => {
                  const sub = getSubjectById(item.subjectId);
                  const nextStage = !item.r1Done ? 'R1' : !item.r2Done ? 'R2' : 'R3';
                  const overdue = diffDays(today, item.nextDue) < 0;
                  return `
                    <div class="task-row">
                      <div class="task-main">
                        <div class="task-title">${escapeHtml(item.title)}</div>
                        <div class="task-meta">
                          <span>${escapeHtml(sub?.name || 'General')}</span>
                          <span class="chip ${overdue ? 'chip-rose' : 'chip-amber'}">${overdue ? 'Overdue' : 'Due today'} · ${nextStage}</span>
                        </div>
                      </div>
                      <button class="btn btn-soft btn-sm" type="button" data-dash-complete-rev="${item.id}">
                        ${icon('check', 13)} Done
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="empty-state" style="padding:22px 12px;">
                <div class="empty-state-title">All caught up</div>
                <div class="empty-state-desc">No spaced revisions are overdue right now.</div>
              </div>
            `}
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">7-Day Rhythm</h2>
                <p class="card-subtitle">Active days keep your ${streak.current}-day streak alive</p>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-nav="goals">Goals</button>
            </div>
            <div class="streak-dots-row">
              ${streakDaysHtml}
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  bindChartTooltips(container);

  container.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-nav')));
  });

  container.querySelector('#dash-start-focus')?.addEventListener('click', () => {
    navigate('timer');
  });

  container.querySelector('#dash-open-mcq')?.addEventListener('click', () => {
    navigate('mcq');
  });

  container.querySelector('#dash-timer-toggle')?.addEventListener('click', () => {
    if (getState().timer.running) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  container.querySelectorAll('[data-dash-toggle-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-dash-toggle-task');
      mutate(s => {
        const task = s.tasks.find(x => x.id === id);
        if (task) task.completed = !task.completed;
      });
      showToast('Study task updated', 'success', 1600);
    });
  });

  container.querySelectorAll('[data-dash-focus-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-dash-focus-task');
      const task = getState().tasks.find(x => x.id === id);
      if (task) {
        mutate(s => {
          s.timer.selectedTaskId = task.id;
          if (task.subjectId) s.timer.selectedSubjectId = task.subjectId;
          s.timer.phase = 'focus';
        });
        navigate('timer');
      }
    });
  });

  container.querySelectorAll('[data-dash-complete-rev]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-dash-complete-rev');
      mutate(s => {
        const r = s.revisions.find(x => x.id === id);
        if (!r) return;
        const tk = toDateKey();
        if (!r.r1Done) { r.r1Done = true; r.r1Date = tk; }
        else if (!r.r2Done) { r.r2Done = true; r.r2Date = tk; }
        else if (!r.r3Done) { r.r3Done = true; r.r3Date = tk; }
        r.nextDue = computeNextRevisionDue(r, tk);
      });
      showToast('Revision logged! Next cycle scheduled.', 'pink');
    });
  });
}

export function updateDashboardTimerLive() {
  const digits = document.getElementById('dash-mini-timer-digits');
  const arc = document.getElementById('dash-mini-ring-arc');
  if (!digits) return;
  const t = getState().timer;
  digits.textContent = formatMMSS(t.remainingSecs);
  if (arc) {
    const total = (t.phase === 'focus' ? t.focusMins : t.breakMins) * 60;
    const frac = total > 0 ? (total - t.remainingSecs) / total : 0;
    const circ = 2 * Math.PI * 34;
    arc.setAttribute('stroke-dashoffset', String(circ * (1 - Math.max(0, Math.min(1, frac)))));
  }
}
