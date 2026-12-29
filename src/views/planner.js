import { getState, mutate, getSubjectById } from '../core/store.js';
import {
  escapeHtml,
  toDateKey,
  addDays,
  formatLongDate,
  formatMinutes,
  formatTime12,
  getPalette,
  uid
} from '../core/utils.js';
import { icon } from '../components/icons.js';
import { openModal, closeModal, showToast, confirmDialog } from '../components/ui.js';

let viewState = {
  selectedDate: toDateKey(),
  statusFilter: 'all',
  subjectFilter: 'all',
  layout: 'timeline' // 'timeline' | 'priority'
};

export function renderPlanner(container, { navigate }) {
  const state = getState();
  const dateKey = viewState.selectedDate;
  const allDayTasks = state.tasks.filter(t => t.date === dateKey);
  const doneCount = allDayTasks.filter(t => t.completed).length;
  const plannedMins = allDayTasks.reduce((s, t) => s + (Number(t.durationMins) || 0), 0);
  const completedMins = allDayTasks.filter(t => t.completed).reduce((s, t) => s + (Number(t.durationMins) || 0), 0);
  const pct = allDayTasks.length ? Math.round((doneCount / allDayTasks.length) * 100) : 0;

  let filtered = allDayTasks.filter(t => {
    if (viewState.statusFilter === 'pending' && t.completed) return false;
    if (viewState.statusFilter === 'completed' && !t.completed) return false;
    if (viewState.subjectFilter !== 'all' && t.subjectId !== viewState.subjectFilter) return false;
    return true;
  });

  const renderTaskRow = task => {
    const sub = getSubjectById(task.subjectId);
    const pal = getPalette(sub?.color);
    const prioClass = task.priority === 'High' ? 'chip-pink' : task.priority === 'Medium' ? 'chip-lav' : 'chip-neutral';
    return `
      <div class="task-row ${task.completed ? 'done' : ''}">
        <button class="check-btn ${task.completed ? 'checked' : ''}" type="button" data-toggle-task="${task.id}" aria-label="Mark complete">
          ${icon('check', 13)}
        </button>
        ${viewState.layout === 'timeline' ? `<span class="planner-time">${formatTime12(task.startTime) || 'Anytime'}</span>` : ''}
        <div class="task-main">
          <div class="task-title">${escapeHtml(task.title)}</div>
          <div class="task-meta">
            ${sub ? `<span class="chip" style="background:${pal.bg}; color:${pal.color};">${escapeHtml(sub.name)}</span>` : ''}
            <span class="chip ${prioClass}">${escapeHtml(task.priority)}</span>
            <span class="chip chip-neutral">${escapeHtml(task.type || 'Study')}</span>
            <span>${task.durationMins}m</span>
          </div>
          ${task.notes ? `<div style="font-size:12px; color:var(--ink-500); margin-top:4px;">${escapeHtml(task.notes)}</div>` : ''}
        </div>
        <div class="task-actions">
          ${!task.completed ? `
            <button class="icon-btn" type="button" data-focus-task="${task.id}" title="Start Pomodoro for this task">${icon('play', 14)}</button>
            <button class="icon-btn" type="button" data-move-tomorrow="${task.id}" title="Move to tomorrow">${icon('move', 14)}</button>
          ` : ''}
          <button class="icon-btn" type="button" data-edit-task="${task.id}" title="Edit task">${icon('edit', 14)}</button>
          <button class="icon-btn danger" type="button" data-delete-task="${task.id}" title="Delete task">${icon('trash', 14)}</button>
        </div>
      </div>
    `;
  };

  let listHtml = '';
  if (!filtered.length) {
    listHtml = `
      <div class="empty-state">
        <div class="empty-state-icon">${icon('planner', 22)}</div>
        <div class="empty-state-title">No study blocks here</div>
        <div class="empty-state-desc">Add a focused task for ${formatLongDate(dateKey)} to structure your day peacefully.</div>
        <button class="btn btn-primary btn-sm" type="button" id="planner-empty-add">${icon('plus', 15)} Add Study Block</button>
      </div>
    `;
  } else if (viewState.layout === 'timeline') {
    const groups = [
      { label: 'Morning · Before 12 PM', items: [] },
      { label: 'Afternoon · 12 PM – 5 PM', items: [] },
      { label: 'Evening · After 5 PM', items: [] }
    ];
    filtered.sort((a, b) => (a.startTime || '23:59').localeCompare(b.startTime || '23:59'));
    filtered.forEach(t => {
      const hr = t.startTime ? Number(t.startTime.split(':')[0]) : 9;
      if (hr < 12) groups[0].items.push(t);
      else if (hr < 17) groups[1].items.push(t);
      else groups[2].items.push(t);
    });
    listHtml = groups
      .filter(g => g.items.length)
      .map(g => {
        const mins = g.items.reduce((s, x) => s + (Number(x.durationMins) || 0), 0);
        return `
          <div class="planner-block-title">
            <span>${g.label}</span>
            <span>${formatMinutes(mins)}</span>
          </div>
          <div class="stack-sm">${g.items.map(renderTaskRow).join('')}</div>
        `;
      })
      .join('');
  } else {
    const order = { High: 0, Medium: 1, Low: 2 };
    filtered.sort((a, b) => Number(a.completed) - Number(b.completed) || (order[a.priority] ?? 2) - (order[b.priority] ?? 2));
    listHtml = `<div class="stack-sm">${filtered.map(renderTaskRow).join('')}</div>`;
  }

  container.innerHTML = `
    <div class="stack-lg">
      <!-- Date & Action Header -->
      <div class="card">
        <div class="date-nav-bar">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <div class="date-stepper">
              <button class="icon-btn" type="button" id="planner-prev-day" aria-label="Previous day">${icon('chevLeft', 16)}</button>
              <span class="date-label">${formatLongDate(dateKey)}</span>
              <button class="icon-btn" type="button" id="planner-next-day" aria-label="Next day">${icon('chevRight', 16)}</button>
            </div>
            <button class="btn btn-soft btn-sm" type="button" id="planner-today-btn">Today</button>
            <input type="date" class="input input-sm" id="planner-date-input" value="${dateKey}" style="width:auto;" aria-label="Choose date" />
          </div>
          <button class="btn btn-primary" type="button" id="planner-add-btn">
            ${icon('plus', 16)} Add Task
          </button>
        </div>

        <div class="grid-3 mt-3" style="gap:12px;">
          <div style="padding:12px 14px; border-radius:12px; background:var(--lav-50); border:1px solid var(--border-subtle);">
            <div style="font-size:11.5px; color:var(--ink-500); font-weight:500;">Planned Study</div>
            <div class="tabular" style="font-size:20px; font-weight:600; color:var(--lav-700); margin-top:2px;">${formatMinutes(plannedMins)}</div>
          </div>
          <div style="padding:12px 14px; border-radius:12px; background:var(--pink-50); border:1px solid var(--border-pink);">
            <div style="font-size:11.5px; color:var(--ink-500); font-weight:500;">Completed</div>
            <div class="tabular" style="font-size:20px; font-weight:600; color:var(--pink-600); margin-top:2px;">${formatMinutes(completedMins)} (${doneCount}/${allDayTasks.length})</div>
          </div>
          <div style="padding:12px 14px; border-radius:12px; background:var(--mint-50); border:1px solid var(--mint-100);">
            <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--ink-500); font-weight:500;">
              <span>Day Progress</span>
              <span class="tabular" style="font-weight:700; color:var(--mint-600);">${pct}%</span>
            </div>
            <div class="progress-track mt-2">
              <div class="progress-fill mint" style="width:${pct}%;"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Filter & View Switcher -->
      <div class="card">
        <div class="filter-row">
          <div class="filter-group">
            <div class="pill-tabs">
              ${['all', 'pending', 'completed'].map(st => `
                <button class="pill-tab ${viewState.statusFilter === st ? 'active' : ''}" type="button" data-status-filter="${st}">
                  ${st[0].toUpperCase() + st.slice(1)}
                </button>
              `).join('')}
            </div>
            <select class="select input-sm" id="planner-subject-filter" style="width:auto; min-width:155px;" aria-label="Filter by subject">
              <option value="all" ${viewState.subjectFilter === 'all' ? 'selected' : ''}>All Subjects</option>
              ${state.subjects.map(s => `<option value="${s.id}" ${viewState.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="pill-tabs">
            <button class="pill-tab ${viewState.layout === 'timeline' ? 'active' : ''}" type="button" data-layout="timeline">Timeline</button>
            <button class="pill-tab ${viewState.layout === 'priority' ? 'active' : ''}" type="button" data-layout="priority">Priority</button>
          </div>
        </div>

        ${listHtml}
      </div>
    </div>
  `;

  // Date controls
  container.querySelector('#planner-prev-day')?.addEventListener('click', () => {
    viewState.selectedDate = addDays(viewState.selectedDate, -1);
    renderPlanner(container, { navigate });
  });
  container.querySelector('#planner-next-day')?.addEventListener('click', () => {
    viewState.selectedDate = addDays(viewState.selectedDate, 1);
    renderPlanner(container, { navigate });
  });
  container.querySelector('#planner-today-btn')?.addEventListener('click', () => {
    viewState.selectedDate = toDateKey();
    renderPlanner(container, { navigate });
  });
  container.querySelector('#planner-date-input')?.addEventListener('change', e => {
    if (e.target.value) {
      viewState.selectedDate = e.target.value;
      renderPlanner(container, { navigate });
    }
  });

  // Filters
  container.querySelectorAll('[data-status-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      viewState.statusFilter = btn.getAttribute('data-status-filter');
      renderPlanner(container, { navigate });
    });
  });
  container.querySelector('#planner-subject-filter')?.addEventListener('change', e => {
    viewState.subjectFilter = e.target.value;
    renderPlanner(container, { navigate });
  });
  container.querySelectorAll('[data-layout]').forEach(btn => {
    btn.addEventListener('click', () => {
      viewState.layout = btn.getAttribute('data-layout');
      renderPlanner(container, { navigate });
    });
  });

  // Add Task
  const openAdd = () => openTaskModal(null, dateKey);
  container.querySelector('#planner-add-btn')?.addEventListener('click', openAdd);
  container.querySelector('#planner-empty-add')?.addEventListener('click', openAdd);

  // Task actions
  container.querySelectorAll('[data-toggle-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-task');
      mutate(s => {
        const task = s.tasks.find(x => x.id === id);
        if (task) task.completed = !task.completed;
      });
    });
  });

  container.querySelectorAll('[data-edit-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-task');
      const task = getState().tasks.find(x => x.id === id);
      if (task) openTaskModal(task, task.date);
    });
  });

  container.querySelectorAll('[data-move-tomorrow]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-move-tomorrow');
      mutate(s => {
        const task = s.tasks.find(x => x.id === id);
        if (task) task.date = addDays(task.date, 1);
      });
      showToast('Moved task to next day', 'default');
    });
  });

  container.querySelectorAll('[data-focus-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-focus-task');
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

  container.querySelectorAll('[data-delete-task]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-task');
      confirmDialog({
        title: 'Delete study task?',
        message: 'This study block will be permanently removed from your planner.',
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
          mutate(s => {
            s.tasks = s.tasks.filter(x => x.id !== id);
          });
          showToast('Task removed', 'default');
        }
      });
    });
  });
}

function openTaskModal(existing, defaultDate) {
  const state = getState();
  const isEdit = Boolean(existing);
  const t = existing || {
    date: defaultDate || toDateKey(),
    title: '',
    subjectId: state.subjects[0]?.id || '',
    startTime: '09:00',
    durationMins: 60,
    priority: 'High',
    type: 'Study',
    notes: ''
  };

  openModal({
    title: isEdit ? 'Edit Study Task' : 'New Study Task',
    subtitle: 'Plan a focused block synced with your Pomodoro timer.',
    bodyHtml: `
      <form id="task-modal-form" class="form-grid">
        <div class="field full">
          <label class="field-label" for="tf-title">Task title *</label>
          <input class="input" id="tf-title" required maxlength="120" value="${escapeHtml(t.title)}" placeholder="e.g., Revise Fundamental Rights articles" />
        </div>
        <div class="field">
          <label class="field-label" for="tf-subject">Subject</label>
          <select class="select" id="tf-subject">
            ${state.subjects.map(s => `<option value="${s.id}" ${s.id === t.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="tf-date">Date</label>
          <input class="input" type="date" id="tf-date" value="${t.date}" required />
        </div>
        <div class="field">
          <label class="field-label" for="tf-time">Start time</label>
          <input class="input" type="time" id="tf-time" value="${t.startTime || '09:00'}" />
        </div>
        <div class="field">
          <label class="field-label" for="tf-duration">Duration (mins)</label>
          <input class="input" type="number" id="tf-duration" min="10" max="360" step="5" value="${t.durationMins || 60}" />
        </div>
        <div class="field">
          <label class="field-label" for="tf-priority">Priority</label>
          <select class="select" id="tf-priority">
            ${['High', 'Medium', 'Low'].map(p => `<option value="${p}" ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="tf-type">Task type</label>
          <select class="select" id="tf-type">
            ${['Study', 'Revision', 'Mock Test', 'MCQ Practice'].map(p => `<option value="${p}" ${t.type === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="field full">
          <label class="field-label" for="tf-notes">Notes (optional)</label>
          <textarea class="textarea" id="tf-notes" placeholder="Key pages, target questions, or reminders...">${escapeHtml(t.notes || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="task-modal-form">${isEdit ? 'Save Changes' : 'Add Study Task'}</button>
    `,
    onMount: el => {
      el.querySelector('#task-modal-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const title = el.querySelector('#tf-title').value.trim();
        if (!title) return;
        const payload = {
          title,
          subjectId: el.querySelector('#tf-subject').value,
          date: el.querySelector('#tf-date').value || toDateKey(),
          startTime: el.querySelector('#tf-time').value || '09:00',
          durationMins: Math.max(5, Number(el.querySelector('#tf-duration').value) || 60),
          priority: el.querySelector('#tf-priority').value,
          type: el.querySelector('#tf-type').value,
          notes: el.querySelector('#tf-notes').value.trim()
        };
        mutate(s => {
          if (isEdit) {
            const idx = s.tasks.findIndex(x => x.id === existing.id);
            if (idx !== -1) s.tasks[idx] = { ...s.tasks[idx], ...payload };
          } else {
            s.tasks.push({ id: uid('task'), completed: false, ...payload });
          }
        });
        viewState.selectedDate = payload.date;
        closeModal();
        showToast(isEdit ? 'Task updated' : 'Study task added', 'success');
      });
    }
  });
}
