import {
  getState,
  mutate,
  getSyllabusStats,
  getSubjectHoursMap,
  ensureRevisionForTopic,
  resetToTemplate
} from '../core/store.js';
import { escapeHtml, formatHours, getPalette, SUBJECT_PALETTE, toDateKey, uid } from '../core/utils.js';
import { icon } from '../components/icons.js';
import { openModal, closeModal, showToast, confirmDialog } from '../components/ui.js';
import { EXAM_TEMPLATES } from '../data/seedData.js';

let syllabusState = {
  search: '',
  statusFilter: 'all',
  expandedIds: new Set(['sub_1', 'sub_2'])
};

export function renderSyllabus(container) {
  const state = getState();
  const stats = getSyllabusStats();
  const hoursMap = getSubjectHoursMap();
  const q = syllabusState.search.trim().toLowerCase();

  // Keep expandedIds valid
  if (state.subjects.length && !state.subjects.some(s => syllabusState.expandedIds.has(s.id))) {
    syllabusState.expandedIds.add(state.subjects[0].id);
  }

  const subjectsHtml = state.subjects.map(sub => {
    const pal = getPalette(sub.color);
    const total = sub.topics.length;
    const done = sub.topics.filter(t => t.status === 'completed').length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const studiedMins = hoursMap[sub.id] || 0;

    const visibleTopics = sub.topics.filter(t => {
      if (q && !t.title.toLowerCase().includes(q) && !sub.name.toLowerCase().includes(q)) return false;
      if (syllabusState.statusFilter === 'high-yield' && t.weight !== 'High Yield') return false;
      if (['not-started', 'in-progress', 'completed'].includes(syllabusState.statusFilter) && t.status !== syllabusState.statusFilter) return false;
      return true;
    });

    if ((q || syllabusState.statusFilter !== 'all') && !visibleTopics.length) {
      return '';
    }

    const isOpen = Boolean(q) || syllabusState.statusFilter !== 'all' || syllabusState.expandedIds.has(sub.id);

    return `
      <article class="subject-card">
        <button class="subject-header" type="button" data-toggle-subject="${sub.id}" aria-expanded="${isOpen}">
          <div class="subject-avatar" style="background:${pal.bg}; color:${pal.color};">
            ${escapeHtml(sub.code || sub.name.slice(0, 2).toUpperCase())}
          </div>
          <div class="subject-info">
            <div class="subject-title-line">
              <span class="subject-name">${escapeHtml(sub.name)}</span>
              <span class="chip" style="background:${pal.bg}; color:${pal.color};">${done}/${total} topics</span>
            </div>
            <div class="subject-stats">
              ${formatHours(studiedMins)} studied · Target ${sub.targetHours || 50}h
            </div>
          </div>
          <div class="subject-progress-wrap">
            <span class="subject-pct">${pct}%</span>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%; background:${pal.solid};"></div>
            </div>
          </div>
          <span style="color:var(--ink-400); transform:rotate(${isOpen ? 180 : 0}deg); transition:transform 180ms ease;">
            ${icon('chevDown', 18)}
          </span>
        </button>

        ${isOpen ? `
          <div class="subject-body">
            ${visibleTopics.length ? visibleTopics.map(topic => {
              const rev = state.revisions.find(r => r.topicId === topic.id);
              const revCount = rev ? [rev.r1Done, rev.r2Done, rev.r3Done].filter(Boolean).length : 0;
              const statusLabel = topic.status === 'completed' ? 'Completed' : topic.status === 'in-progress' ? 'In Progress' : 'Not Started';
              return `
                <div class="topic-row">
                  <button class="status-pill-btn status-${topic.status}" type="button" data-cycle-topic="${sub.id}|${topic.id}" title="Click to cycle status">
                    ${topic.status === 'completed' ? icon('check', 12) : ''}
                    ${statusLabel}
                  </button>
                  <div class="task-main">
                    <div class="task-title" style="${topic.status === 'completed' ? 'color:var(--ink-700);' : ''}">${escapeHtml(topic.title)}</div>
                    <div class="task-meta">
                      <span class="chip ${topic.weight === 'High Yield' ? 'chip-pink' : 'chip-neutral'}">${escapeHtml(topic.weight || 'Core')}</span>
                      ${rev ? `<span class="chip chip-lav">Rev ${revCount}/3</span>` : ''}
                      ${topic.notes ? `<span title="${escapeHtml(topic.notes)}" style="display:inline-flex; align-items:center; gap:3px;">${icon('notes', 12)} Note</span>` : ''}
                    </div>
                  </div>
                  <div class="task-actions">
                    ${!rev ? `
                      <button class="icon-btn" type="button" data-send-rev="${sub.id}|${topic.id}" title="Add to Revision tracker">
                        ${icon('revision', 14)}
                      </button>
                    ` : ''}
                    <button class="icon-btn" type="button" data-edit-topic="${sub.id}|${topic.id}" title="Edit topic & notes">${icon('edit', 14)}</button>
                    <button class="icon-btn danger" type="button" data-del-topic="${sub.id}|${topic.id}" title="Delete topic">${icon('trash', 14)}</button>
                  </div>
                </div>
              `;
            }).join('') : `
              <div style="padding:16px 6px; font-size:13px; color:var(--ink-400);">No topics match the current filter.</div>
            `}
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:12px; padding-top:10px; border-top:1px dashed var(--border-subtle);">
              <button class="btn btn-soft btn-sm" type="button" data-add-topic="${sub.id}">
                ${icon('plus', 14)} Add Topic
              </button>
              <button class="btn btn-ghost btn-sm" type="button" data-del-subject="${sub.id}" style="color:var(--rose-600);">
                ${icon('trash', 13)} Remove Subject
              </button>
            </div>
          </div>
        ` : ''}
      </article>
    `;
  }).join('');

  container.innerHTML = `
    <div class="stack-lg">
      <!-- Overall Syllabus Banner -->
      <section class="card-soft">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:20px; flex-wrap:wrap;">
          <div style="flex:1; min-width:220px;">
            <div style="font-size:12px; font-weight:600; color:var(--lav-700); text-transform:uppercase; letter-spacing:0.06em;">
              ${escapeHtml(state.profile.examName)} · Syllabus Mastery
            </div>
            <div style="display:flex; align-items:baseline; gap:10px; margin-top:4px;">
              <span class="serif tabular" style="font-size:36px; color:var(--ink-900); line-height:1;">${stats.pct}%</span>
              <span style="font-size:13px; color:var(--ink-500);">${stats.completed} done · ${stats.inProgress} in progress · ${stats.notStarted} left</span>
            </div>
            <div class="progress-track thick mt-2">
              <div class="progress-fill" style="width:${stats.pct}%;"></div>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm" type="button" id="syl-template-btn">
              ${icon('sparkle', 14)} Exam Templates
            </button>
            <button class="btn btn-primary btn-sm" type="button" id="syl-add-subject-btn">
              ${icon('plus', 15)} Add Subject
            </button>
          </div>
        </div>
      </section>

      <!-- Filters -->
      <div class="filter-row" style="margin-bottom:0;">
        <div class="filter-group">
          <div class="search-wrap">
            ${icon('search', 15)}
            <input class="input input-sm" id="syl-search" type="search" placeholder="Search subjects or topics..." value="${escapeHtml(syllabusState.search)}" />
          </div>
          <div class="pill-tabs">
            ${[
              ['all', 'All'],
              ['not-started', 'Not Started'],
              ['in-progress', 'In Progress'],
              ['completed', 'Completed'],
              ['high-yield', 'High Yield']
            ].map(([val, lbl]) => `
              <button class="pill-tab ${syllabusState.statusFilter === val ? 'active' : ''}" type="button" data-syl-filter="${val}">${lbl}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Subject Accordions -->
      <div class="stack-md">
        ${subjectsHtml || `
          <div class="card empty-state">
            <div class="empty-state-icon">${icon('syllabus', 22)}</div>
            <div class="empty-state-title">No matching topics</div>
            <div class="empty-state-desc">Try clearing your search or add a new subject to your syllabus.</div>
          </div>
        `}
      </div>
    </div>
  `;

  // Search
  const searchInput = container.querySelector('#syl-search');
  searchInput?.addEventListener('input', e => {
    syllabusState.search = e.target.value;
    renderSyllabus(container);
    const next = container.querySelector('#syl-search');
    if (next) {
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    }
  });

  // Status filter
  container.querySelectorAll('[data-syl-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      syllabusState.statusFilter = btn.getAttribute('data-syl-filter');
      renderSyllabus(container);
    });
  });

  // Toggle accordion
  container.querySelectorAll('[data-toggle-subject]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-subject');
      if (syllabusState.expandedIds.has(id)) syllabusState.expandedIds.delete(id);
      else syllabusState.expandedIds.add(id);
      renderSyllabus(container);
    });
  });

  // Cycle topic status
  container.querySelectorAll('[data-cycle-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [subId, topId] = btn.getAttribute('data-cycle-topic').split('|');
      let addedToRev = false;
      mutate(s => {
        const sub = s.subjects.find(x => x.id === subId);
        const top = sub?.topics.find(x => x.id === topId);
        if (!top) return;
        const order = ['not-started', 'in-progress', 'completed'];
        top.status = order[(order.indexOf(top.status) + 1) % order.length];
        if (top.status === 'completed') {
          top.completedAt = toDateKey();
          addedToRev = ensureRevisionForTopic(subId, top);
        } else {
          top.completedAt = null;
        }
      });
      if (addedToRev) showToast('Completed & queued for 1st Revision!', 'pink');
    });
  });

  // Send to revision manually
  container.querySelectorAll('[data-send-rev]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [subId, topId] = btn.getAttribute('data-send-rev').split('|');
      mutate(s => {
        const sub = s.subjects.find(x => x.id === subId);
        const top = sub?.topics.find(x => x.id === topId);
        if (top) ensureRevisionForTopic(subId, top);
      });
      showToast('Added to Revision Management', 'success');
    });
  });

  // Add Subject
  container.querySelector('#syl-add-subject-btn')?.addEventListener('click', openAddSubjectModal);

  // Exam template switcher
  container.querySelector('#syl-template-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Switch Exam Template',
      subtitle: 'Load a fresh syllabus template with all progress starting at 0%.',
      bodyHtml: `
        <div class="grid-2" style="gap:10px;">
          ${Object.entries(EXAM_TEMPLATES).map(([key, tpl]) => `
            <button class="card" type="button" data-pick-tpl="${key}" style="text-align:left; padding:16px; cursor:pointer; border-color:${state.profile.templateKey === key ? 'var(--lav-400)' : 'var(--border-subtle)'};">
              <div style="font-weight:600; color:var(--ink-900);">${escapeHtml(tpl.label)}</div>
              <div style="font-size:12px; color:var(--ink-400); margin-top:3px;">${tpl.subjects.length} subjects · ${tpl.daysAhead}d countdown</div>
            </button>
          `).join('')}
        </div>
      `,
      footerHtml: `<button class="btn btn-outline" type="button" data-modal-close>Close</button>`,
      onMount: el => {
        el.querySelectorAll('[data-pick-tpl]').forEach(b => {
          b.addEventListener('click', () => {
            const key = b.getAttribute('data-pick-tpl');
            closeModal();
            confirmDialog({
              title: `Load ${EXAM_TEMPLATES[key].label} template?`,
              message: 'This switches your syllabus to the selected exam and resets progress to zero.',
              confirmLabel: 'Load Template',
              onConfirm: () => {
                resetToTemplate(key);
                showToast(`Loaded ${EXAM_TEMPLATES[key].label} syllabus!`, 'success');
              }
            });
          });
        });
      }
    });
  });

  // Add Topic
  container.querySelectorAll('[data-add-topic]').forEach(btn => {
    btn.addEventListener('click', () => openTopicModal(btn.getAttribute('data-add-topic'), null));
  });

  // Edit Topic
  container.querySelectorAll('[data-edit-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [subId, topId] = btn.getAttribute('data-edit-topic').split('|');
      const topic = getState().subjects.find(s => s.id === subId)?.topics.find(t => t.id === topId);
      if (topic) openTopicModal(subId, topic);
    });
  });

  // Delete Topic
  container.querySelectorAll('[data-del-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [subId, topId] = btn.getAttribute('data-del-topic').split('|');
      mutate(s => {
        const sub = s.subjects.find(x => x.id === subId);
        if (sub) sub.topics = sub.topics.filter(t => t.id !== topId);
      });
      showToast('Topic deleted', 'default');
    });
  });

  // Delete Subject
  container.querySelectorAll('[data-del-subject]').forEach(btn => {
    btn.addEventListener('click', () => {
      const subId = btn.getAttribute('data-del-subject');
      const sub = getState().subjects.find(x => x.id === subId);
      confirmDialog({
        title: `Remove "${sub?.name || 'Subject'}"?`,
        message: 'All topics inside this subject will be removed from your syllabus tracker.',
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => {
          mutate(s => {
            s.subjects = s.subjects.filter(x => x.id !== subId);
          });
          showToast('Subject removed', 'default');
        }
      });
    });
  });
}

function openAddSubjectModal() {
  let pickedColor = 'lavender';
  openModal({
    title: 'Add New Subject',
    bodyHtml: `
      <form id="sub-form" class="form-grid">
        <div class="field full">
          <label class="field-label" for="sf-name">Subject name *</label>
          <input class="input" id="sf-name" required placeholder="e.g., Ethics & Integrity (GS IV)" />
        </div>
        <div class="field">
          <label class="field-label" for="sf-code">Short code</label>
          <input class="input" id="sf-code" maxlength="3" placeholder="ET" />
        </div>
        <div class="field">
          <label class="field-label" for="sf-hours">Target hours</label>
          <input class="input" type="number" id="sf-hours" min="5" max="400" value="60" />
        </div>
        <div class="field full">
          <label class="field-label">Pastel accent color</label>
          <div class="swatch-row">
            ${SUBJECT_PALETTE.map((p, i) => `
              <button class="swatch-btn ${i === 0 ? 'active' : ''}" type="button" data-color="${p.key}" style="background:${p.solid};" title="${p.label}"></button>
            `).join('')}
          </div>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="sub-form">Create Subject</button>
    `,
    onMount: el => {
      el.querySelectorAll('[data-color]').forEach(sw => {
        sw.addEventListener('click', () => {
          pickedColor = sw.getAttribute('data-color');
          el.querySelectorAll('[data-color]').forEach(x => x.classList.remove('active'));
          sw.classList.add('active');
        });
      });
      el.querySelector('#sub-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const name = el.querySelector('#sf-name').value.trim();
        if (!name) return;
        const id = uid('sub');
        mutate(s => {
          s.subjects.push({
            id,
            name,
            code: (el.querySelector('#sf-code').value.trim() || name.slice(0, 2)).toUpperCase(),
            color: pickedColor,
            targetHours: Math.max(5, Number(el.querySelector('#sf-hours').value) || 60),
            topics: []
          });
        });
        syllabusState.expandedIds.add(id);
        closeModal();
        showToast('Subject added', 'success');
      });
    }
  });
}

function openTopicModal(subjectId, existing) {
  const isEdit = Boolean(existing);
  const t = existing || { title: '', weight: 'Core', status: 'not-started', notes: '' };
  openModal({
    title: isEdit ? 'Edit Topic & Notes' : 'Add Syllabus Topic',
    bodyHtml: `
      <form id="topic-form" class="form-grid">
        <div class="field full">
          <label class="field-label" for="top-title">Topic title *</label>
          <input class="input" id="top-title" required value="${escapeHtml(t.title)}" placeholder="e.g., Panchayati Raj Institutions" />
        </div>
        <div class="field">
          <label class="field-label" for="top-weight">Priority / Weightage</label>
          <select class="select" id="top-weight">
            ${['High Yield', 'Core', 'Optional'].map(w => `<option value="${w}" ${t.weight === w ? 'selected' : ''}>${w}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="top-status">Status</label>
          <select class="select" id="top-status">
            <option value="not-started" ${t.status === 'not-started' ? 'selected' : ''}>Not Started</option>
            <option value="in-progress" ${t.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
            <option value="completed" ${t.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
        <div class="field full">
          <label class="field-label" for="top-notes">Key notes & sources</label>
          <textarea class="textarea" id="top-notes" placeholder="Textbook chapters, tricky PYQs, short memory hooks...">${escapeHtml(t.notes || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="topic-form">${isEdit ? 'Save Topic' : 'Add Topic'}</button>
    `,
    onMount: el => {
      el.querySelector('#topic-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const title = el.querySelector('#top-title').value.trim();
        if (!title) return;
        const payload = {
          title,
          weight: el.querySelector('#top-weight').value,
          status: el.querySelector('#top-status').value,
          notes: el.querySelector('#top-notes').value.trim()
        };
        let queued = false;
        mutate(s => {
          const sub = s.subjects.find(x => x.id === subjectId);
          if (!sub) return;
          if (isEdit) {
            const idx = sub.topics.findIndex(x => x.id === existing.id);
            if (idx !== -1) {
              sub.topics[idx] = { ...sub.topics[idx], ...payload };
              if (payload.status === 'completed') queued = ensureRevisionForTopic(subjectId, sub.topics[idx]);
            }
          } else {
            const newTopic = { id: uid('top'), ...payload, completedAt: payload.status === 'completed' ? toDateKey() : null };
            sub.topics.push(newTopic);
            if (payload.status === 'completed') queued = ensureRevisionForTopic(subjectId, newTopic);
          }
        });
        syllabusState.expandedIds.add(subjectId);
        closeModal();
        showToast(queued ? 'Topic saved & queued for R1 revision!' : isEdit ? 'Topic updated' : 'Topic added', 'success');
      });
    }
  });
}
