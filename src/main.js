import './styles/tokens.css';
import './styles/main.css';

import {
  getState,
  mutate,
  subscribe,
  bootTimerIfRunning,
  setTimerCompleteHandler,
  getStreakStats,
  getRevisionDueStats,
  exportStateJSON,
  importStateJSON,
  resetToTemplate
} from './core/store.js';
import { toDateKey, diffDays, formatMMSS, escapeHtml, downloadFile } from './core/utils.js';
import { icon } from './components/icons.js';
import { openModal, closeModal, showToast, confirmDialog, playSoftChime } from './components/ui.js';

import { renderDashboard, updateDashboardTimerLive } from './views/dashboard.js';
import { renderPlanner } from './views/planner.js';
import { renderTimer, updateTimerLiveUI } from './views/timer.js';
import { renderSyllabus } from './views/syllabus.js';
import { renderRevision } from './views/revision.js';
import { renderMocks } from './views/mocks.js';
import { renderMcq, leaveMcqView } from './views/mcq.js';
import { renderAnalytics } from './views/analytics.js';
import { renderGoals } from './views/goals.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', subtitle: 'Your calm daily overview' },
  { id: 'planner', label: 'Daily Planner', icon: 'planner', subtitle: 'Structure study blocks with clarity' },
  { id: 'timer', label: 'Pomodoro 60/10', icon: 'timer', subtitle: 'Deep exam focus & restorative breaks' },
  { id: 'syllabus', label: 'Syllabus Tracker', icon: 'syllabus', subtitle: 'Subject-wise topic mastery' },
  { id: 'revision', label: 'Revision (R1–R3)', icon: 'revision', subtitle: 'Spaced repetition cycles' },
  { id: 'mocks', label: 'Mock Tests', icon: 'mocks', subtitle: 'Score trends & mistake analysis' },
  { id: 'mcq', label: 'MCQ Practice', icon: 'mcq', subtitle: 'Timed drills & instant explanations' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics', subtitle: 'Visual study insights & consistency' },
  { id: 'goals', label: 'Goals & Streaks', icon: 'goals', subtitle: 'Daily rhythm & milestones' }
];

const VIEW_RENDERERS = {
  dashboard: renderDashboard,
  planner: renderPlanner,
  timer: renderTimer,
  syllabus: renderSyllabus,
  revision: renderRevision,
  mocks: renderMocks,
  mcq: renderMcq,
  analytics: renderAnalytics,
  goals: renderGoals
};

let currentRoute = getInitialRoute();
let sidebarOpen = false;

function getInitialRoute() {
  const hash = (window.location.hash || '').replace('#', '').trim();
  return VIEW_RENDERERS[hash] ? hash : 'dashboard';
}

function navigate(route) {
  if (!VIEW_RENDERERS[route]) route = 'dashboard';
  if (currentRoute === 'mcq' && route !== 'mcq') leaveMcqView();
  currentRoute = route;
  sidebarOpen = false;
  if (window.location.hash !== `#${route}`) {
    window.history.replaceState(null, '', `#${route}`);
  }
  renderShell();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function updateDocumentTitle() {
  const t = getState().timer;
  if (t.running) {
    document.title = `${formatMMSS(t.remainingSecs)} · ${t.phase === 'break' ? 'Break' : 'Focus'} — Lavendra`;
  } else {
    const item = NAV_ITEMS.find(n => n.id === currentRoute);
    document.title = `${item ? item.label : 'Dashboard'} — Lavendra Study`;
  }
}

function renderShell() {
  const state = getState();
  const app = document.getElementById('app');
  const today = toDateKey();
  const daysLeft = Math.max(0, diffDays(today, state.profile.examDate || today));
  const streak = getStreakStats();
  const revDue = getRevisionDueStats().dueAndOverdue;
  const activeNav = NAV_ITEMS.find(n => n.id === currentRoute) || NAV_ITEMS[0];
  const t = state.timer;

  const bottomItems = [
    { id: 'dashboard', label: 'Home', icon: 'dashboard' },
    { id: 'planner', label: 'Plan', icon: 'planner' },
    { id: 'timer', label: 'Timer', icon: 'timer' },
    { id: 'syllabus', label: 'Syllabus', icon: 'syllabus' },
    { id: 'more', label: 'More', icon: 'menu' }
  ];

  app.innerHTML = `
    <div class="app-shell">
      <div class="sidebar-backdrop ${sidebarOpen ? 'open' : ''}" id="sidebar-backdrop"></div>

      <aside class="sidebar ${sidebarOpen ? 'open' : ''}" id="sidebar" aria-label="Primary navigation">
        <div class="brand">
          <div class="brand-mark">${icon('logoPetal', 24)}</div>
          <div class="brand-text">
            <span class="brand-name">Lavendra</span>
            <span class="brand-tag">Study Sanctuary</span>
          </div>
        </div>

        <button class="exam-pill" type="button" id="open-profile-btn" title="Edit exam profile & backup">
          <div class="exam-pill-info">
            <div class="exam-pill-name">${escapeHtml(state.profile.examName)}</div>
            <div class="exam-pill-days tabular">${daysLeft} days remaining</div>
          </div>
          ${icon('settings', 15)}
        </button>

        <div class="nav-section-label">Workspace</div>
        <nav class="nav-list">
          ${NAV_ITEMS.map(item => `
            <button class="nav-item ${currentRoute === item.id ? 'active' : ''}" type="button" data-route="${item.id}" id="nav-${item.id}">
              ${icon(item.icon, 18)}
              <span>${item.label}</span>
              ${item.id === 'revision' && revDue > 0 ? `<span class="nav-badge">${revDue}</span>` : ''}
            </button>
          `).join('')}
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-streak-card">
            <div class="streak-flame-badge">${icon('flame', 18)}</div>
            <div class="sidebar-streak-meta">
              <div class="sidebar-streak-title tabular">${streak.current}-Day Streak</div>
              <div class="sidebar-streak-sub">Best: ${streak.best} days</div>
            </div>
          </div>
          <div class="sidebar-actions">
            <button class="sidebar-action-btn" type="button" id="btn-export-data" title="Export backup JSON">
              ${icon('download', 13)} Backup
            </button>
            <button class="sidebar-action-btn" type="button" id="btn-import-data" title="Restore from JSON">
              ${icon('upload', 13)} Restore
            </button>
          </div>
          ${!isRunningStandalone() ? `
            <button class="sidebar-action-btn" type="button" id="btn-install-app" style="width:100%; background:var(--grad-accent-soft); color:var(--lav-700); border-color:var(--border-default); font-weight:600;">
              ${icon('sparkle', 13)} Install App
            </button>
          ` : ''}
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button class="mobile-menu-btn" type="button" id="mobile-menu-btn" aria-label="Open menu">
              ${icon('menu', 19)}
            </button>
            <div class="topbar-title-wrap">
              <div class="topbar-title">${activeNav.label}</div>
              <div class="topbar-subtitle">${activeNav.subtitle}</div>
            </div>
          </div>
          <div class="topbar-right">
            ${(t.running || currentRoute !== 'timer') ? `
              <button class="timer-pill ${t.running ? 'running' : ''} ${t.phase === 'break' ? 'is-break' : ''}" type="button" id="topbar-timer-pill" title="Open Pomodoro Timer">
                <span class="timer-pill-dot"></span>
                <span class="tabular" id="topbar-timer-text">${formatMMSS(t.remainingSecs)}</span>
                <span class="hide-xs" style="font-size:11px; opacity:0.75;">${t.phase === 'break' ? 'Break' : 'Focus'}</span>
              </button>
            ` : ''}
            <button class="btn btn-soft btn-sm hide-xs" type="button" id="topbar-settings-btn" aria-label="Profile & settings">
              ${icon('settings', 15)}
              <span>Settings</span>
            </button>
          </div>
        </header>

        <main class="page-container" id="page-root"></main>
      </div>

      <nav class="bottom-nav" aria-label="Mobile navigation">
        ${bottomItems.map(item => `
          <button class="bottom-nav-item ${currentRoute === item.id ? 'active' : ''}" type="button" data-bottom-route="${item.id}">
            ${icon(item.icon, 20)}
            <span>${item.label}</span>
          </button>
        `).join('')}
      </nav>
    </div>
  `;

  // Wire navigation
  app.querySelectorAll('[data-route]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-route')));
  });

  app.querySelectorAll('[data-bottom-route]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-bottom-route');
      if (target === 'more') {
        sidebarOpen = true;
        app.querySelector('#sidebar')?.classList.add('open');
        app.querySelector('#sidebar-backdrop')?.classList.add('open');
      } else {
        navigate(target);
      }
    });
  });

  app.querySelector('#mobile-menu-btn')?.addEventListener('click', () => {
    sidebarOpen = !sidebarOpen;
    app.querySelector('#sidebar')?.classList.toggle('open', sidebarOpen);
    app.querySelector('#sidebar-backdrop')?.classList.toggle('open', sidebarOpen);
  });

  app.querySelector('#sidebar-backdrop')?.addEventListener('click', () => {
    sidebarOpen = false;
    app.querySelector('#sidebar')?.classList.remove('open');
    app.querySelector('#sidebar-backdrop')?.classList.remove('open');
  });

  app.querySelector('#topbar-timer-pill')?.addEventListener('click', () => navigate('timer'));
  app.querySelector('#open-profile-btn')?.addEventListener('click', openSettingsModal);
  app.querySelector('#topbar-settings-btn')?.addEventListener('click', openSettingsModal);

  app.querySelector('#btn-export-data')?.addEventListener('click', () => {
    downloadFile(`lavendra-backup-${toDateKey()}.json`, exportStateJSON());
    showToast('Backup JSON downloaded', 'success');
  });

  app.querySelector('#btn-import-data')?.addEventListener('click', triggerImport);

  app.querySelector('#btn-install-app')?.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (res?.outcome === 'accepted') {
        showToast('Lavendra installed!', 'success');
      }
      renderShell();
      return;
    }
    openInstallModal();
  });

  updateDocumentTitle();
}

function renderCurrentView() {
  const root = document.getElementById('page-root');
  if (!root) return;
  const renderer = VIEW_RENDERERS[currentRoute] || renderDashboard;
  renderer(root, { navigate });
}

function triggerImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importStateJSON(String(reader.result));
        showToast('Study data restored successfully!', 'success');
      } catch (err) {
        showToast(err.message || 'Invalid backup file', 'error');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function openSettingsModal() {
  const p = getState().profile;
  openModal({
    title: 'Profile & Exam Settings',
    subtitle: 'Personalize your countdown, daily focus target, and data storage.',
    bodyHtml: `
      <form id="profile-form" class="form-grid">
        <div class="field">
          <label class="field-label" for="pf-name">Your name</label>
          <input class="input" id="pf-name" required value="${escapeHtml(p.name)}" />
        </div>
        <div class="field">
          <label class="field-label" for="pf-goal">Daily goal (hours)</label>
          <input class="input" type="number" step="0.5" min="1" max="16" id="pf-goal" value="${p.dailyGoalHours}" required />
        </div>
        <div class="field">
          <label class="field-label" for="pf-exam">Target exam</label>
          <input class="input" id="pf-exam" required value="${escapeHtml(p.examName)}" placeholder="e.g., UPSC CSE 2027" />
        </div>
        <div class="field">
          <label class="field-label" for="pf-date">Exam date</label>
          <input class="input" type="date" id="pf-date" value="${p.examDate}" required />
        </div>
      </form>
      <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border-subtle); display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <div style="font-size:12px; color:var(--ink-500);">All progress saves automatically in your browser.</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" type="button" id="pf-export">${icon('download', 13)} Export JSON</button>
          <button class="btn btn-danger-soft btn-sm" type="button" id="pf-reset">Reset All to Zero</button>
        </div>
      </div>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="profile-form">Save Settings</button>
    `,
    onMount: el => {
      el.querySelector('#profile-form')?.addEventListener('submit', e => {
        e.preventDefault();
        mutate(s => {
          s.profile.name = el.querySelector('#pf-name').value.trim() || 'Aspirant';
          s.profile.examName = el.querySelector('#pf-exam').value.trim() || 'Competitive Exam';
          s.profile.examDate = el.querySelector('#pf-date').value || toDateKey();
          s.profile.dailyGoalHours = Math.min(16, Math.max(1, Number(el.querySelector('#pf-goal').value) || 6));
        });
        closeModal();
        showToast('Settings saved!', 'success');
      });

      el.querySelector('#pf-export')?.addEventListener('click', () => {
        downloadFile(`lavendra-backup-${toDateKey()}.json`, exportStateJSON());
        showToast('Backup JSON downloaded', 'success');
      });

      el.querySelector('#pf-reset')?.addEventListener('click', () => {
        closeModal();
        confirmDialog({
          title: 'Reset all progress to zero?',
          message: 'This clears all study hours, streaks, tasks, mock scores, revisions, MCQ history, and resets syllabus progress to 0%. Export a backup first if needed.',
          confirmLabel: 'Reset to Zero',
          danger: true,
          onConfirm: () => {
            resetToTemplate(getState().profile.templateKey || 'UPSC');
            showToast('All progress reset to zero', 'default');
          }
        });
      });
    }
  });
}

// Subscribe to store updates
subscribe((state, reason) => {
  if (reason === 'timer-tick') {
    const pillText = document.getElementById('topbar-timer-text');
    if (pillText) pillText.textContent = formatMMSS(state.timer.remainingSecs);
    updateDocumentTitle();
    if (currentRoute === 'timer') updateTimerLiveUI();
    if (currentRoute === 'dashboard') updateDashboardTimerLive();
    return;
  }

  // Don't clobber active MCQ quiz question state on unrelated timer completion
  if (currentRoute === 'mcq' && reason === 'timer-state') {
    const pill = document.getElementById('topbar-timer-pill');
    const pillText = document.getElementById('topbar-timer-text');
    if (pill && pillText) {
      pillText.textContent = formatMMSS(state.timer.remainingSecs);
      pill.classList.toggle('running', state.timer.running);
      pill.classList.toggle('is-break', state.timer.phase === 'break');
    }
    updateDocumentTitle();
    return;
  }

  renderShell();
  renderCurrentView();
});

// Handle timer phase completions globally
setTimerCompleteHandler(({ completedPhase, loggedMins }) => {
  if (getState().timer.soundEnabled) playSoftChime();
  if (completedPhase === 'focus') {
    showToast(`Deep focus complete (+${loggedMins}m logged)! Enjoy a restorative break.`, 'success', 4500);
  } else {
    showToast('Break complete — ready for your next 60-minute block.', 'pink', 3800);
  }
});

// PWA & Native Install Helpers
let deferredInstallPrompt = null;

function isRunningStandalone() {
  if (window.LavendraAndroid) return true;
  if (window.Capacitor?.isNativePlatform?.()) return true;
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  if (window.navigator.standalone === true) return true;
  if (/Electron/i.test(navigator.userAgent)) return true;
  return false;
}

function openInstallModal() {
  openModal({
    title: 'Install Lavendra App',
    subtitle: 'Run offline in full-screen app mode on every device.',
    bodyHtml: `
      <div class="stack-sm">
        <div class="card" style="padding:14px 16px; box-shadow:none; background:var(--lav-50);">
          <div style="font-weight:600; font-size:13.5px; color:var(--lav-700); margin-bottom:3px;">Android Phone</div>
          <div style="font-size:12.5px; color:var(--ink-700); line-height:1.5;">
            Install the included <strong>Lavendra-Jotsna.apk</strong> directly, or open in Chrome → tap <strong>⋮</strong> → <strong>Add to Home screen / Install app</strong>.
          </div>
        </div>
        <div class="card" style="padding:14px 16px; box-shadow:none; background:var(--pink-50); border-color:var(--border-pink);">
          <div style="font-weight:600; font-size:13.5px; color:var(--pink-600); margin-bottom:3px;">iPad (iPadOS)</div>
          <div style="font-size:12.5px; color:var(--ink-700); line-height:1.5;">
            Open Lavendra in <strong>Safari</strong> → tap the <strong>Share</strong> icon → select <strong>Add to Home Screen</strong>. It launches full-screen offline with your custom lotus icon.
          </div>
        </div>
        <div class="card" style="padding:14px 16px; box-shadow:none; background:var(--mint-50); border-color:var(--mint-100);">
          <div style="font-weight:600; font-size:13.5px; color:var(--mint-600); margin-bottom:3px;">Windows Laptop</div>
          <div style="font-size:12.5px; color:var(--ink-700); line-height:1.5;">
            Open in <strong>Microsoft Edge</strong> or <strong>Chrome</strong> → click the <strong>Install app</strong> icon in the address bar (pins to Start Menu & Taskbar), or use the included Electron desktop wrapper.
          </div>
        </div>
        <div style="font-size:12px; color:var(--ink-500); margin-top:4px;">
          Tip: Use <strong>Backup / Restore</strong> in the sidebar to move your study progress JSON between your Android phone, iPad, and Windows laptop anytime.
        </div>
      </div>
    `,
    footerHtml: `<button class="btn btn-primary" type="button" data-modal-close>Got it</button>`
  });
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (currentRoute) renderShell();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  showToast('Lavendra added to your device!', 'success');
  renderShell();
});

// Register offline-first Service Worker (HTTP/HTTPS web only, skip inside native Capacitor/Electron)
if (
  'serviceWorker' in navigator &&
  window.location.protocol.startsWith('http') &&
  !window.Capacitor?.isNativePlatform?.() &&
  !/Electron/i.test(navigator.userAgent)
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Boot application
window.addEventListener('hashchange', () => {
  const next = getInitialRoute();
  if (next !== currentRoute) navigate(next);
});

bootTimerIfRunning();
renderShell();
renderCurrentView();
