import { getState, mutate, getMockStats, getSubjectById } from '../core/store.js';
import { escapeHtml, toDateKey, formatShortDate, getPalette, uid } from '../core/utils.js';
import { icon } from '../components/icons.js';
import { renderLineChart } from '../components/charts.js';
import { openModal, closeModal, showToast, confirmDialog, bindChartTooltips } from '../components/ui.js';

let mockState = {
  typeFilter: 'all',
  search: ''
};

export function renderMocks(container) {
  const state = getState();
  const stats = getMockStats();
  const q = mockState.search.trim().toLowerCase();

  const sortedAsc = [...state.mocks]
    .filter(m => mockState.typeFilter === 'all' || m.type === mockState.typeFilter)
    .sort((a, b) => a.date.localeCompare(b.date));

  const trendData = sortedAsc.map((m, idx) => {
    const pct = m.maxMarks > 0 ? (m.score / m.maxMarks) * 100 : 0;
    const acc = (m.correct + m.wrong) > 0 ? Math.round((m.correct / (m.correct + m.wrong)) * 100) : 0;
    return {
      label: `#${idx + 1}`,
      tooltipTitle: `${m.name} (${formatShortDate(m.date)})`,
      value: Number(pct.toFixed(1)),
      extra: `${m.score}/${m.maxMarks} · Accuracy ${acc}%${m.percentile ? ` · ${m.percentile}%ile` : ''}`
    };
  });

  const tableRows = [...sortedAsc]
    .reverse()
    .filter(m => !q || m.name.toLowerCase().includes(q) || (m.series || '').toLowerCase().includes(q));

  container.innerHTML = `
    <div class="stack-lg">
      <!-- KPI Row -->
      <section class="grid-4">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Mocks Logged</span>
            <span class="kpi-icon lav">${icon('mocks', 17)}</span>
          </div>
          <div class="kpi-value">${stats.count}</div>
          <div class="kpi-meta">Consistent testing builds poise</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Average Score</span>
            <span class="kpi-icon pink">${icon('target', 17)}</span>
          </div>
          <div class="kpi-value">${stats.avgPct}%</div>
          <div class="kpi-meta">Trend: ${stats.delta >= 0 ? '+' : ''}${stats.delta}% vs previous</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Personal Best</span>
            <span class="kpi-icon mint">${icon('award', 17)}</span>
          </div>
          <div class="kpi-value">${stats.bestPct}%</div>
          <div class="kpi-meta">Latest percentile: ${stats.latestPercentile ? stats.latestPercentile + '%ile' : '—'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Avg Accuracy</span>
            <span class="kpi-icon amber">${icon('trendUp', 17)}</span>
          </div>
          <div class="kpi-value">${stats.avgAccuracy}%</div>
          <div class="kpi-meta">Right / (Right + Wrong)</div>
        </div>
      </section>

      <!-- Score Progression Chart -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Score Progression Curve</h2>
            <p class="card-subtitle">Hover over points to inspect marks, accuracy & percentile</p>
          </div>
          <button class="btn btn-primary btn-sm" type="button" id="mock-add-btn">
            ${icon('plus', 15)} Log Mock Test
          </button>
        </div>
        ${renderLineChart({ data: trendData, height: 220, maxY: 100, unit: '%', gradId: 'mockTrendGrad' })}
      </section>

      <!-- History Table -->
      <section class="card">
        <div class="filter-row">
          <div class="filter-group">
            <div class="search-wrap">
              ${icon('search', 15)}
              <input class="input input-sm" id="mock-search" type="search" placeholder="Search mock tests..." value="${escapeHtml(mockState.search)}" />
            </div>
            <div class="pill-tabs">
              ${['all', 'Full Length', 'Sectional', 'PYQ Paper'].map(tp => `
                <button class="pill-tab ${mockState.typeFilter === tp ? 'active' : ''}" type="button" data-mock-type="${tp}">
                  ${tp === 'all' ? 'All Tests' : tp}
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        ${tableRows.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Accuracy</th>
                  <th>Percentile</th>
                  <th>Time</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows.map(m => {
                  const pct = m.maxMarks > 0 ? Math.round((m.score / m.maxMarks) * 100) : 0;
                  const acc = (m.correct + m.wrong) > 0 ? Math.round((m.correct / (m.correct + m.wrong)) * 100) : 0;
                  return `
                    <tr>
                      <td style="min-width:200px;">
                        <div style="font-weight:600; color:var(--ink-900);">${escapeHtml(m.name)}</div>
                        <div style="display:flex; gap:6px; align-items:center; margin-top:3px; flex-wrap:wrap;">
                          <span class="chip ${m.type === 'Full Length' ? 'chip-lav' : m.type === 'Sectional' ? 'chip-pink' : 'chip-mint'}">${escapeHtml(m.type)}</span>
                          ${m.series ? `<span style="font-size:11.5px; color:var(--ink-400);">${escapeHtml(m.series)}</span>` : ''}
                        </div>
                      </td>
                      <td class="tabular" style="white-space:nowrap; color:var(--ink-500);">${formatShortDate(m.date)}</td>
                      <td class="tabular" style="white-space:nowrap;">
                        <span style="font-weight:700; color:var(--ink-900);">${m.score}</span>
                        <span style="color:var(--ink-400);">/${m.maxMarks}</span>
                        <span class="chip ${pct >= 70 ? 'chip-mint' : pct >= 55 ? 'chip-lav' : 'chip-amber'}" style="margin-left:5px;">${pct}%</span>
                      </td>
                      <td class="tabular" style="white-space:nowrap;">
                        <div style="font-weight:600;">${acc}%</div>
                        <div style="font-size:11px; color:var(--ink-400);">${m.correct}✓ · ${m.wrong}✕ · ${m.unattempted || 0}−</div>
                      </td>
                      <td class="tabular">${m.percentile ? `${m.percentile}%ile` : '—'}</td>
                      <td class="tabular" style="color:var(--ink-500);">${m.timeTakenMins ? `${m.timeTakenMins}m` : '—'}</td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button class="icon-btn" type="button" data-mock-view="${m.id}" title="View analysis & notes">${icon('notes', 14)}</button>
                        <button class="icon-btn" type="button" data-mock-edit="${m.id}" title="Edit mock">${icon('edit', 14)}</button>
                        <button class="icon-btn danger" type="button" data-mock-del="${m.id}" title="Delete mock">${icon('trash', 14)}</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">${icon('mocks', 22)}</div>
            <div class="empty-state-title">No mock tests found</div>
            <div class="empty-state-desc">Log your mock test attempts to track score growth, accuracy, and mistake analysis.</div>
          </div>
        `}
      </section>
    </div>
  `;

  bindChartTooltips(container);

  container.querySelector('#mock-search')?.addEventListener('input', e => {
    mockState.search = e.target.value;
    renderMocks(container);
    const next = container.querySelector('#mock-search');
    if (next) {
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    }
  });

  container.querySelectorAll('[data-mock-type]').forEach(btn => {
    btn.addEventListener('click', () => {
      mockState.typeFilter = btn.getAttribute('data-mock-type');
      renderMocks(container);
    });
  });

  container.querySelector('#mock-add-btn')?.addEventListener('click', () => openMockModal(null));

  container.querySelectorAll('[data-mock-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = getState().mocks.find(x => x.id === btn.getAttribute('data-mock-edit'));
      if (m) openMockModal(m);
    });
  });

  container.querySelectorAll('[data-mock-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = getState().mocks.find(x => x.id === btn.getAttribute('data-mock-view'));
      if (!m) return;
      const pct = m.maxMarks > 0 ? Math.round((m.score / m.maxMarks) * 100) : 0;
      const acc = (m.correct + m.wrong) > 0 ? Math.round((m.correct / (m.correct + m.wrong)) * 100) : 0;
      openModal({
        title: m.name,
        subtitle: `${m.type} · ${formatShortDate(m.date)}${m.series ? ` · ${m.series}` : ''}`,
        bodyHtml: `
          <div class="stack-md">
            <div class="grid-3" style="gap:10px;">
              <div style="padding:12px; border-radius:12px; background:var(--lav-50); text-align:center;">
                <div style="font-size:11px; color:var(--ink-400);">Score</div>
                <div class="serif tabular" style="font-size:22px; color:var(--lav-700);">${m.score}/${m.maxMarks} (${pct}%)</div>
              </div>
              <div style="padding:12px; border-radius:12px; background:var(--mint-50); text-align:center;">
                <div style="font-size:11px; color:var(--ink-400);">Accuracy</div>
                <div class="serif tabular" style="font-size:22px; color:var(--mint-600);">${acc}%</div>
              </div>
              <div style="padding:12px; border-radius:12px; background:var(--pink-50); text-align:center;">
                <div style="font-size:11px; color:var(--ink-400);">Percentile</div>
                <div class="serif tabular" style="font-size:22px; color:var(--pink-600);">${m.percentile ? m.percentile + '%' : '—'}</div>
              </div>
            </div>
            ${Array.isArray(m.breakdown) && m.breakdown.length ? `
              <div>
                <div style="font-size:12px; font-weight:600; color:var(--ink-700); margin-bottom:8px;">Subject Breakdown</div>
                <div class="stack-sm">
                  ${m.breakdown.map(b => {
                    const sub = getSubjectById(b.subjectId);
                    const pal = getPalette(sub?.color);
                    const bp = b.max > 0 ? Math.round((b.score / b.max) * 100) : 0;
                    return `
                      <div>
                        <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
                          <span style="font-weight:500;">${escapeHtml(sub?.name || 'Subject')}</span>
                          <span class="tabular" style="font-weight:600;">${b.score}/${b.max} (${bp}%)</span>
                        </div>
                        <div class="progress-track"><div class="progress-fill" style="width:${bp}%; background:${pal.solid};"></div></div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}
            <div>
              <div style="font-size:12px; font-weight:600; color:var(--ink-700); margin-bottom:6px;">Mistake Analysis & Takeaways</div>
              <div style="padding:13px 15px; border-radius:12px; background:var(--bg-surface-soft); border:1px solid var(--border-subtle); font-size:13.5px; line-height:1.6; color:var(--ink-700);">
                ${escapeHtml(m.notes || 'No mistake analysis notes added yet.')}
              </div>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" type="button" data-modal-close>Close</button>
          <button class="btn btn-soft" type="button" id="mv-edit-btn">${icon('edit', 14)} Edit Entry</button>
        `,
        onMount: el => {
          el.querySelector('#mv-edit-btn')?.addEventListener('click', () => {
            closeModal();
            openMockModal(m);
          });
        }
      });
    });
  });

  container.querySelectorAll('[data-mock-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-mock-del');
      confirmDialog({
        title: 'Delete mock test record?',
        message: 'This will remove the score and mistake notes from your history and charts.',
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
          mutate(s => { s.mocks = s.mocks.filter(x => x.id !== id); });
          showToast('Mock test removed', 'default');
        }
      });
    });
  });
}

function openMockModal(existing) {
  const isEdit = Boolean(existing);
  const m = existing || {
    name: '',
    series: '',
    date: toDateKey(),
    type: 'Full Length',
    score: '',
    maxMarks: 200,
    correct: '',
    wrong: '',
    unattempted: 0,
    timeTakenMins: 120,
    percentile: '',
    notes: ''
  };

  openModal({
    title: isEdit ? 'Edit Mock Test' : 'Log Mock Test Score',
    subtitle: 'Track marks, accuracy, and key mistakes for rapid improvement.',
    wide: true,
    bodyHtml: `
      <form id="mock-form" class="form-grid">
        <div class="field full">
          <label class="field-label" for="mf-name">Test name *</label>
          <input class="input" id="mf-name" required value="${escapeHtml(m.name)}" placeholder="e.g., All-India Mock Test #7" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-series">Test series / platform</label>
          <input class="input" id="mf-series" value="${escapeHtml(m.series || '')}" placeholder="e.g., Vision / Allen / Oliveboard" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-type">Test type</label>
          <select class="select" id="mf-type">
            ${['Full Length', 'Sectional', 'PYQ Paper'].map(tp => `<option value="${tp}" ${m.type === tp ? 'selected' : ''}>${tp}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="mf-date">Date attempted</label>
          <input class="input" type="date" id="mf-date" value="${m.date}" required />
        </div>
        <div class="field">
          <label class="field-label" for="mf-time">Time taken (mins)</label>
          <input class="input" type="number" id="mf-time" min="5" max="360" value="${m.timeTakenMins || 120}" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-score">Score obtained *</label>
          <input class="input" type="number" step="0.01" id="mf-score" required value="${m.score}" placeholder="142" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-max">Maximum marks *</label>
          <input class="input" type="number" id="mf-max" required min="1" value="${m.maxMarks}" placeholder="200" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-correct">Correct answers</label>
          <input class="input" type="number" min="0" id="mf-correct" value="${m.correct}" placeholder="74" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-wrong">Wrong answers</label>
          <input class="input" type="number" min="0" id="mf-wrong" value="${m.wrong}" placeholder="12" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-unattempted">Unattempted</label>
          <input class="input" type="number" min="0" id="mf-unattempted" value="${m.unattempted ?? 0}" />
        </div>
        <div class="field">
          <label class="field-label" for="mf-percentile">Percentile (optional)</label>
          <input class="input" type="number" step="0.1" min="0" max="100" id="mf-percentile" value="${m.percentile ?? ''}" placeholder="91.5" />
        </div>
        <div class="field full">
          <label class="field-label" for="mf-notes">Mistake analysis & takeaways</label>
          <textarea class="textarea" id="mf-notes" placeholder="Which topics caused silly errors or guessing? What to revise before the next mock?">${escapeHtml(m.notes || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="mock-form">${isEdit ? 'Save Changes' : 'Log Mock Test'}</button>
    `,
    onMount: el => {
      el.querySelector('#mock-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const name = el.querySelector('#mf-name').value.trim();
        if (!name) return;
        const percRaw = el.querySelector('#mf-percentile').value.trim();
        const payload = {
          name,
          series: el.querySelector('#mf-series').value.trim(),
          type: el.querySelector('#mf-type').value,
          date: el.querySelector('#mf-date').value || toDateKey(),
          timeTakenMins: Math.max(1, Number(el.querySelector('#mf-time').value) || 60),
          score: Number(el.querySelector('#mf-score').value) || 0,
          maxMarks: Math.max(1, Number(el.querySelector('#mf-max').value) || 100),
          correct: Math.max(0, Number(el.querySelector('#mf-correct').value) || 0),
          wrong: Math.max(0, Number(el.querySelector('#mf-wrong').value) || 0),
          unattempted: Math.max(0, Number(el.querySelector('#mf-unattempted').value) || 0),
          percentile: percRaw !== '' ? Number(percRaw) : null,
          notes: el.querySelector('#mf-notes').value.trim()
        };
        mutate(s => {
          if (isEdit) {
            const idx = s.mocks.findIndex(x => x.id === existing.id);
            if (idx !== -1) s.mocks[idx] = { ...s.mocks[idx], ...payload };
          } else {
            s.mocks.push({ id: uid('mock'), breakdown: [], ...payload });
          }
        });
        closeModal();
        showToast(isEdit ? 'Mock test updated' : 'Mock test logged!', 'success');
      });
    }
  });
}
