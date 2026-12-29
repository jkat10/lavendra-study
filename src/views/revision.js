import {
  getState,
  mutate,
  getSubjectById,
  getRevisionDueStats,
  computeNextRevisionDue
} from '../core/store.js';
import { escapeHtml, toDateKey, addDays, diffDays, formatShortDate, getPalette, uid } from '../core/utils.js';
import { icon } from '../components/icons.js';
import { openModal, closeModal, showToast, confirmDialog } from '../components/ui.js';

let revState = {
  filter: 'all', // 'all' | 'due' | 'r1' | 'r2' | 'r3' | 'mastered'
  subjectFilter: 'all'
};

export function renderRevision(container) {
  const state = getState();
  const today = toDateKey();
  const stats = getRevisionDueStats();
  const iv = state.revisionIntervals || { r1: 3, r2: 7, r3: 21 };

  const items = state.revisions.filter(r => {
    if (revState.subjectFilter !== 'all' && r.subjectId !== revState.subjectFilter) return false;
    const isMastered = r.r1Done && r.r2Done && r.r3Done;
    if (revState.filter === 'due') return !isMastered && r.nextDue && diffDays(today, r.nextDue) <= 0;
    if (revState.filter === 'r1') return !r.r1Done;
    if (revState.filter === 'r2') return r.r1Done && !r.r2Done;
    if (revState.filter === 'r3') return r.r1Done && r.r2Done && !r.r3Done;
    if (revState.filter === 'mastered') return isMastered;
    return true;
  }).sort((a, b) => {
    const aMast = a.r1Done && a.r2Done && a.r3Done ? 1 : 0;
    const bMast = b.r1Done && b.r2Done && b.r3Done ? 1 : 0;
    if (aMast !== bMast) return aMast - bMast;
    return (a.nextDue || '9999').localeCompare(b.nextDue || '9999');
  });

  const dueBadge = item => {
    if (item.r1Done && item.r2Done && item.r3Done) {
      return `<span class="chip chip-mint">${icon('check', 12)} Mastered</span>`;
    }
    if (!item.nextDue) return `<span class="chip chip-neutral">Unscheduled</span>`;
    const diff = diffDays(today, item.nextDue);
    if (diff < 0) return `<span class="chip chip-rose">${Math.abs(diff)}d overdue</span>`;
    if (diff === 0) return `<span class="chip chip-amber">Due today</span>`;
    return `<span class="chip chip-neutral">In ${diff}d (${formatShortDate(item.nextDue)})</span>`;
  };

  container.innerHTML = `
    <div class="stack-lg">
      <!-- KPI Row -->
      <section class="grid-4">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Due Today</span>
            <span class="kpi-icon amber">${icon('calendar', 17)}</span>
          </div>
          <div class="kpi-value">${stats.dueToday}</div>
          <div class="kpi-meta">Scheduled for ${formatShortDate(today)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Overdue</span>
            <span class="kpi-icon pink">${icon('revision', 17)}</span>
          </div>
          <div class="kpi-value">${stats.overdue}</div>
          <div class="kpi-meta">Clear these first for retention</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Fully Revised (3/3)</span>
            <span class="kpi-icon mint">${icon('award', 17)}</span>
          </div>
          <div class="kpi-value">${stats.mastered}</div>
          <div class="kpi-meta">Out of ${stats.total} tracked topics</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Spaced Cycle</span>
            <span class="kpi-icon lav">${icon('clock', 17)}</span>
          </div>
          <div class="kpi-value" style="font-size:21px; padding-top:4px;">+${iv.r1} · +${iv.r2} · +${iv.r3}d</div>
          <button class="btn btn-ghost btn-sm" type="button" id="rev-intervals-btn" style="align-self:flex-start; padding-left:0; height:22px; color:var(--lav-600);">Customize intervals</button>
        </div>
      </section>

      <!-- Revision Matrix Card -->
      <section class="card">
        <div class="filter-row">
          <div class="filter-group">
            <div class="pill-tabs">
              ${[
                ['all', 'All'],
                ['due', `Due (${stats.dueAndOverdue})`],
                ['r1', 'Needs R1'],
                ['r2', 'Needs R2'],
                ['r3', 'Needs R3'],
                ['mastered', '3/3 Done']
              ].map(([k, l]) => `<button class="pill-tab ${revState.filter === k ? 'active' : ''}" type="button" data-rev-filter="${k}">${l}</button>`).join('')}
            </div>
            <select class="select input-sm" id="rev-subject-filter" style="width:auto; min-width:150px;" aria-label="Filter by subject">
              <option value="all" ${revState.subjectFilter === 'all' ? 'selected' : ''}>All Subjects</option>
              ${state.subjects.map(s => `<option value="${s.id}" ${revState.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-primary btn-sm" type="button" id="rev-add-btn">
            ${icon('plus', 15)} Add Revision Item
          </button>
        </div>

        ${items.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Topic & Subject</th>
                  <th style="text-align:center;">1st (R1)</th>
                  <th style="text-align:center;">2nd (R2)</th>
                  <th style="text-align:center;">3rd (R3)</th>
                  <th>Next Due</th>
                  <th>Confidence</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(item => {
                  const sub = getSubjectById(item.subjectId);
                  const pal = getPalette(sub?.color);
                  return `
                    <tr>
                      <td style="min-width:210px;">
                        <div style="font-weight:600; color:var(--ink-900);">${escapeHtml(item.title)}</div>
                        <div style="display:flex; align-items:center; gap:6px; margin-top:3px; flex-wrap:wrap;">
                          ${sub ? `<span class="chip" style="background:${pal.bg}; color:${pal.color};">${escapeHtml(sub.name)}</span>` : ''}
                          ${item.notes ? `<span style="font-size:11px; color:var(--ink-400);" title="${escapeHtml(item.notes)}">${icon('notes', 12)}</span>` : ''}
                        </div>
                      </td>
                      <td style="text-align:center;">
                        <div class="rev-cell">
                          <button class="rev-toggle ${item.r1Done ? 'r1-done' : ''}" type="button" data-rev-toggle="${item.id}|r1" title="Toggle 1st revision">
                            ${item.r1Done ? icon('check', 14) : 'R1'}
                          </button>
                          <span class="rev-date">${item.r1Date ? formatShortDate(item.r1Date) : '—'}</span>
                        </div>
                      </td>
                      <td style="text-align:center;">
                        <div class="rev-cell">
                          <button class="rev-toggle ${item.r2Done ? 'r2-done' : ''}" type="button" data-rev-toggle="${item.id}|r2" title="Toggle 2nd revision">
                            ${item.r2Done ? icon('check', 14) : 'R2'}
                          </button>
                          <span class="rev-date">${item.r2Date ? formatShortDate(item.r2Date) : '—'}</span>
                        </div>
                      </td>
                      <td style="text-align:center;">
                        <div class="rev-cell">
                          <button class="rev-toggle ${item.r3Done ? 'r3-done' : ''}" type="button" data-rev-toggle="${item.id}|r3" title="Toggle 3rd revision">
                            ${item.r3Done ? icon('check', 14) : 'R3'}
                          </button>
                          <span class="rev-date">${item.r3Date ? formatShortDate(item.r3Date) : '—'}</span>
                        </div>
                      </td>
                      <td>${dueBadge(item)}</td>
                      <td>
                        <div class="conf-pills">
                          <button class="conf-btn low ${item.confidence === 'low' ? 'active' : ''}" type="button" data-conf="${item.id}|low">Low</button>
                          <button class="conf-btn mid ${item.confidence === 'mid' ? 'active' : ''}" type="button" data-conf="${item.id}|mid">Mid</button>
                          <button class="conf-btn high ${item.confidence === 'high' ? 'active' : ''}" type="button" data-conf="${item.id}|high">High</button>
                        </div>
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button class="icon-btn" type="button" data-rev-edit="${item.id}" title="Edit item & due date">${icon('edit', 14)}</button>
                        <button class="icon-btn danger" type="button" data-rev-del="${item.id}" title="Delete">${icon('trash', 14)}</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">${icon('revision', 22)}</div>
            <div class="empty-state-title">No revision items in this view</div>
            <div class="empty-state-desc">Complete topics in the Syllabus Tracker or add a custom topic here to start your R1 → R2 → R3 cycle.</div>
          </div>
        `}
      </section>
    </div>
  `;

  // Filters
  container.querySelectorAll('[data-rev-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      revState.filter = btn.getAttribute('data-rev-filter');
      renderRevision(container);
    });
  });

  container.querySelector('#rev-subject-filter')?.addEventListener('change', e => {
    revState.subjectFilter = e.target.value;
    renderRevision(container);
  });

  // Toggle R1 / R2 / R3
  container.querySelectorAll('[data-rev-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [id, stage] = btn.getAttribute('data-rev-toggle').split('|');
      let toastMsg = '';
      mutate(s => {
        const item = s.revisions.find(x => x.id === id);
        if (!item) return;
        const tk = toDateKey();
        if (stage === 'r1') {
          item.r1Done = !item.r1Done;
          item.r1Date = item.r1Done ? tk : null;
          if (!item.r1Done) { item.r2Done = false; item.r2Date = null; item.r3Done = false; item.r3Date = null; }
        } else if (stage === 'r2') {
          item.r2Done = !item.r2Done;
          item.r2Date = item.r2Done ? tk : null;
          if (item.r2Done && !item.r1Done) { item.r1Done = true; item.r1Date = tk; }
          if (!item.r2Done) { item.r3Done = false; item.r3Date = null; }
        } else if (stage === 'r3') {
          item.r3Done = !item.r3Done;
          item.r3Date = item.r3Done ? tk : null;
          if (item.r3Done) {
            if (!item.r1Done) { item.r1Done = true; item.r1Date = tk; }
            if (!item.r2Done) { item.r2Done = true; item.r2Date = tk; }
            item.confidence = 'high';
          }
        }
        item.nextDue = computeNextRevisionDue(item, tk);
        toastMsg = item.r1Done && item.r2Done && item.r3Done
          ? 'All 3 revisions complete! Topic mastered.'
          : `${stage.toUpperCase()} updated · next due ${item.nextDue ? formatShortDate(item.nextDue) : '—'}`;
      });
      showToast(toastMsg, 'pink', 2200);
    });
  });

  // Confidence rating
  container.querySelectorAll('[data-conf]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [id, level] = btn.getAttribute('data-conf').split('|');
      mutate(s => {
        const item = s.revisions.find(x => x.id === id);
        if (item) item.confidence = level;
      });
    });
  });

  // Add / Edit / Delete
  container.querySelector('#rev-add-btn')?.addEventListener('click', () => openRevisionModal(null));
  container.querySelectorAll('[data-rev-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = getState().revisions.find(x => x.id === btn.getAttribute('data-rev-edit'));
      if (item) openRevisionModal(item);
    });
  });

  container.querySelectorAll('[data-rev-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-rev-del');
      confirmDialog({
        title: 'Remove revision entry?',
        message: 'This will remove the topic from your R1/R2/R3 schedule (your syllabus topic remains safe).',
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => {
          mutate(s => { s.revisions = s.revisions.filter(x => x.id !== id); });
          showToast('Revision entry removed', 'default');
        }
      });
    });
  });

  // Customize spaced intervals
  container.querySelector('#rev-intervals-btn')?.addEventListener('click', () => {
    const cur = getState().revisionIntervals || { r1: 3, r2: 7, r3: 21 };
    openModal({
      title: 'Spaced Revision Intervals',
      subtitle: 'Days added after completing each revision cycle.',
      bodyHtml: `
        <form id="rev-iv-form" class="form-grid" style="grid-template-columns: repeat(3, 1fr);">
          <div class="field">
            <label class="field-label" for="iv-r1">1st Rev (days)</label>
            <input class="input" type="number" id="iv-r1" min="1" max="30" value="${cur.r1}" required />
          </div>
          <div class="field">
            <label class="field-label" for="iv-r2">2nd Rev (days)</label>
            <input class="input" type="number" id="iv-r2" min="2" max="60" value="${cur.r2}" required />
          </div>
          <div class="field">
            <label class="field-label" for="iv-r3">3rd Rev (days)</label>
            <input class="input" type="number" id="iv-r3" min="5" max="120" value="${cur.r3}" required />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="rev-iv-form">Save Intervals</button>
      `,
      onMount: el => {
        el.querySelector('#rev-iv-form')?.addEventListener('submit', e => {
          e.preventDefault();
          mutate(s => {
            s.revisionIntervals = {
              r1: Math.max(1, Number(el.querySelector('#iv-r1').value) || 3),
              r2: Math.max(2, Number(el.querySelector('#iv-r2').value) || 7),
              r3: Math.max(5, Number(el.querySelector('#iv-r3').value) || 21)
            };
          });
          closeModal();
          showToast('Revision intervals updated', 'success');
        });
      }
    });
  });
}

function openRevisionModal(existing) {
  const state = getState();
  const isEdit = Boolean(existing);
  const item = existing || {
    title: '',
    subjectId: state.subjects[0]?.id || '',
    nextDue: addDays(toDateKey(), state.revisionIntervals?.r1 || 3),
    notes: ''
  };
  openModal({
    title: isEdit ? 'Edit Revision Item' : 'Add Revision Item',
    bodyHtml: `
      <form id="rev-item-form" class="form-grid">
        <div class="field full">
          <label class="field-label" for="rf-title">Topic / Concept *</label>
          <input class="input" id="rf-title" required value="${escapeHtml(item.title)}" placeholder="e.g., Constitutional Amendments Cheat Sheet" />
        </div>
        <div class="field">
          <label class="field-label" for="rf-subject">Subject</label>
          <select class="select" id="rf-subject">
            ${state.subjects.map(s => `<option value="${s.id}" ${s.id === item.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="rf-due">Next due date</label>
          <input class="input" type="date" id="rf-due" value="${item.nextDue || toDateKey()}" />
        </div>
        <div class="field full">
          <label class="field-label" for="rf-notes">Revision focus notes</label>
          <textarea class="textarea" id="rf-notes" placeholder="Exceptions, mnemonics, or weak areas to verify...">${escapeHtml(item.notes || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="rev-item-form">${isEdit ? 'Save' : 'Add Item'}</button>
    `,
    onMount: el => {
      el.querySelector('#rev-item-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const title = el.querySelector('#rf-title').value.trim();
        if (!title) return;
        const payload = {
          title,
          subjectId: el.querySelector('#rf-subject').value,
          nextDue: el.querySelector('#rf-due').value || null,
          notes: el.querySelector('#rf-notes').value.trim()
        };
        mutate(s => {
          if (isEdit) {
            const idx = s.revisions.findIndex(x => x.id === existing.id);
            if (idx !== -1) s.revisions[idx] = { ...s.revisions[idx], ...payload };
          } else {
            s.revisions.unshift({
              id: uid('rev'),
              topicId: null,
              ...payload,
              r1Done: false, r1Date: null,
              r2Done: false, r2Date: null,
              r3Done: false, r3Date: null,
              confidence: 'mid'
            });
          }
        });
        closeModal();
        showToast(isEdit ? 'Revision updated' : 'Added to revision queue', 'success');
      });
    }
  });
}
