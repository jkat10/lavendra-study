import {
  getState,
  getMinutesForDate,
  getSubjectHoursMap,
  getMockStats,
  getStreakStats,
  getSyllabusStats
} from '../core/store.js';
import {
  escapeHtml,
  toDateKey,
  addDays,
  formatHours,
  formatShortDate,
  formatWeekday,
  getPalette
} from '../core/utils.js';
import { icon } from '../components/icons.js';
import { renderBarChart, renderDonutChart, renderLineChart } from '../components/charts.js';
import { bindChartTooltips } from '../components/ui.js';

let analyticsState = {
  rangeDays: 14 // 7 | 14 | 30
};

export function renderAnalytics(container) {
  const state = getState();
  const today = toDateKey();
  const range = analyticsState.rangeDays;

  const dateKeys = Array.from({ length: range }, (_, i) => addDays(today, -(range - 1 - i)));
  const dateSet = new Set(dateKeys);

  const dailyBars = dateKeys.map((dk, idx) => {
    const mins = getMinutesForDate(dk);
    return {
      label: range <= 7 ? (idx === range - 1 ? 'Today' : formatWeekday(dk)) : formatShortDate(dk).replace(' ', ' '),
      tooltipTitle: dk === today ? 'Today' : formatShortDate(dk),
      value: Number((mins / 60).toFixed(2)),
      extra: `${mins}m focused`,
      highlight: dk === today
    };
  });

  const totalRangeMins = dateKeys.reduce((s, dk) => s + getMinutesForDate(dk), 0);
  const avgDailyHours = (totalRangeMins / 60 / range).toFixed(1);
  const goalHitDays = dateKeys.filter(dk => getMinutesForDate(dk) >= (state.profile.dailyGoalHours || 6) * 60).length;

  // Subject distribution donut
  const hoursMap = getSubjectHoursMap(dateSet);
  const donutSegments = state.subjects
    .map(sub => {
      const mins = hoursMap[sub.id] || 0;
      const pal = getPalette(sub.color);
      return {
        label: sub.name,
        value: mins,
        color: pal.solid,
        displayValue: formatHours(mins)
      };
    })
    .filter(s => s.value > 0)
    .sort((a, b) => b.value - a.value);

  // Revision funnel
  const totalRev = Math.max(state.revisions.length, 1);
  const r1Count = state.revisions.filter(r => r.r1Done).length;
  const r2Count = state.revisions.filter(r => r.r2Done).length;
  const r3Count = state.revisions.filter(r => r.r3Done).length;

  // Subject-wise MCQ accuracy
  const mcqBySub = {};
  state.mcqHistory.forEach(h => {
    const k = h.subjectName || 'Mixed Practice';
    if (!mcqBySub[k]) mcqBySub[k] = { correct: 0, total: 0 };
    mcqBySub[k].correct += h.correct || 0;
    mcqBySub[k].total += h.total || 0;
  });
  const mcqAccuracyList = Object.entries(mcqBySub)
    .map(([name, v]) => ({ name, pct: v.total ? Math.round((v.correct / v.total) * 100) : 0, total: v.total }))
    .sort((a, b) => b.pct - a.pct);

  // Mock score curve
  const mockTrend = [...state.mocks]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m, i) => ({
      label: `#${i + 1}`,
      tooltipTitle: m.name,
      value: m.maxMarks > 0 ? Number(((m.score / m.maxMarks) * 100).toFixed(1)) : 0,
      extra: `${m.score}/${m.maxMarks}`
    }));

  // 91-day consistency heatmap (13 weeks x 7 days)
  const heatmapCells = [];
  for (let i = 90; i >= 0; i--) {
    const dk = addDays(today, -i);
    const mins = getMinutesForDate(dk);
    let lvl = 0;
    if (mins >= 300) lvl = 4;
    else if (mins >= 180) lvl = 3;
    else if (mins >= 90) lvl = 2;
    else if (mins > 0) lvl = 1;
    heatmapCells.push({ dk, mins, lvl });
  }

  // Dynamic actionable insights
  const topSub = donutSegments[0];
  const strongestMcq = mcqAccuracyList[0];
  const weakestMcq = mcqAccuracyList.length > 1 ? mcqAccuracyList[mcqAccuracyList.length - 1] : null;
  const syl = getSyllabusStats();
  const mockStats = getMockStats();
  const streak = getStreakStats();

  const insights = [
    topSub
      ? `Most time invested in <strong>${escapeHtml(topSub.label)}</strong> (${topSub.displayValue} in last ${range} days).`
      : 'Start a Pomodoro cycle to unlock subject time insights.',
    strongestMcq
      ? `Highest MCQ accuracy in <strong>${escapeHtml(strongestMcq.name)}</strong> (${strongestMcq.pct}%).${weakestMcq ? ` Revisit <strong>${escapeHtml(weakestMcq.name)}</strong> (${weakestMcq.pct}%) next.` : ''}`
      : 'Take an MCQ quiz to spot your strongest & weakest subjects.',
    mockStats.count
      ? `Mock score average is <strong>${mockStats.avgPct}%</strong> with <strong>${mockStats.avgAccuracy}%</strong> average accuracy.`
      : 'Log mock tests to visualize your exam readiness curve.',
    `Consistency: <strong>${streak.current}-day active streak</strong> and <strong>${syl.pct}%</strong> of syllabus topics completed.`
  ];

  container.innerHTML = `
    <div class="stack-lg">
      <!-- Range Selector + Summary KPIs -->
      <div class="filter-row" style="margin-bottom:0;">
        <div>
          <h2 style="font-size:17px; font-weight:600; color:var(--ink-900);">Performance Overview</h2>
          <p class="card-subtitle">Live insights generated from your study sessions, revisions, mocks & MCQs</p>
        </div>
        <div class="pill-tabs">
          ${[7, 14, 30].map(r => `
            <button class="pill-tab ${analyticsState.rangeDays === r ? 'active' : ''}" type="button" data-range="${r}">Last ${r} Days</button>
          `).join('')}
        </div>
      </div>

      <section class="grid-4">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total Study Time</span><span class="kpi-icon lav">${icon('clock', 17)}</span></div>
          <div class="kpi-value">${formatHours(totalRangeMins)}</div>
          <div class="kpi-meta">Over last ${range} days</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Daily Average</span><span class="kpi-icon pink">${icon('analytics', 17)}</span></div>
          <div class="kpi-value">${avgDailyHours}h</div>
          <div class="kpi-meta">Target: ${state.profile.dailyGoalHours}h/day</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Goal Days Hit</span><span class="kpi-icon mint">${icon('target', 17)}</span></div>
          <div class="kpi-value">${goalHitDays}/${range}</div>
          <div class="kpi-meta">${Math.round((goalHitDays / range) * 100)}% target consistency</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Revisions Mastered</span><span class="kpi-icon amber">${icon('revision', 17)}</span></div>
          <div class="kpi-value">${r3Count}/${state.revisions.length}</div>
          <div class="kpi-meta">Completed all 3 cycles</div>
        </div>
      </section>

      <!-- Row 1: Daily Hours + Subject Donut -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Daily Study Hours</h3>
              <p class="card-subtitle">Dashed line shows your ${state.profile.dailyGoalHours}h daily goal</p>
            </div>
          </div>
          ${renderBarChart({ data: dailyBars, goalValue: state.profile.dailyGoalHours, height: 225, unit: 'h', barGradientId: 'anBarGrad' })}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Subject Time Distribution</h3>
              <p class="card-subtitle">Balance across syllabus subjects (last ${range} days)</p>
            </div>
          </div>
          <div class="donut-layout">
            ${renderDonutChart({ segments: donutSegments, centerValue: formatHours(totalRangeMins), centerLabel: `${range}-day total` })}
            <div class="legend-list">
              ${donutSegments.length ? donutSegments.slice(0, 7).map(seg => {
                const pct = totalRangeMins ? Math.round((seg.value / totalRangeMins) * 100) : 0;
                return `
                  <div class="legend-row">
                    <div class="legend-left">
                      <span class="color-dot" style="background:${seg.color};"></span>
                      <span class="legend-name">${escapeHtml(seg.label)}</span>
                    </div>
                    <span class="tabular" style="font-size:12.5px; font-weight:600; color:var(--ink-700);">${seg.displayValue} · ${pct}%</span>
                  </div>
                `;
              }).join('') : `<div style="font-size:13px; color:var(--ink-400);">No sessions logged in this range.</div>`}
            </div>
          </div>
        </div>
      </section>

      <!-- Row 2: Mock Trend + Revision Funnel -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Mock Score Trajectory</h3>
              <p class="card-subtitle">Percentage progression across all logged tests</p>
            </div>
          </div>
          ${renderLineChart({ data: mockTrend, height: 215, maxY: 100, unit: '%', gradId: 'anMockGrad' })}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Revision Funnel (R1 → R3)</h3>
              <p class="card-subtitle">Retention progress across ${state.revisions.length} tracked topics</p>
            </div>
          </div>
          <div class="stack-md" style="padding-top:6px;">
            ${[
              { label: '1st Revision Completed (R1)', count: r1Count, color: 'var(--lav-500)' },
              { label: '2nd Revision Completed (R2)', count: r2Count, color: 'var(--pink-400)' },
              { label: '3rd Revision Mastered (R3)', count: r3Count, color: 'var(--mint-500)' }
            ].map(row => {
              const pct = Math.round((row.count / totalRev) * 100);
              return `
                <div>
                  <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:6px;">
                    <span style="font-weight:500; color:var(--ink-700);">${row.label}</span>
                    <span class="tabular" style="font-weight:700; color:var(--ink-900);">${row.count}/${state.revisions.length} (${pct}%)</span>
                  </div>
                  <div class="progress-track thick">
                    <div class="progress-fill" style="width:${pct}%; background:${row.color};"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="mt-4">
            <div style="font-size:12px; font-weight:600; color:var(--ink-500); margin-bottom:8px;">Smart Insights</div>
            <div class="stack-sm">
              ${insights.slice(0, 2).map(txt => `
                <div class="insight-item">
                  <span style="color:var(--lav-500); margin-top:2px;">${icon('sparkle', 15)}</span>
                  <div>${txt}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- Row 3: MCQ Accuracy + 90-day Heatmap -->
      <section class="grid-dash-rev">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">MCQ Accuracy by Subject</h3>
              <p class="card-subtitle">Spot high-yield strength & revision gaps</p>
            </div>
          </div>
          ${mcqAccuracyList.length ? `
            <div class="stack-sm">
              ${mcqAccuracyList.map(item => `
                <div>
                  <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
                    <span style="font-weight:500; color:var(--ink-900);">${escapeHtml(item.name)}</span>
                    <span class="tabular" style="color:var(--ink-500);"><strong style="color:var(--ink-900);">${item.pct}%</strong> (${item.total} Qs)</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${item.pct >= 75 ? 'mint' : item.pct >= 55 ? 'lav' : 'pink'}" style="width:${item.pct}%;"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state" style="padding:22px 10px;"><div class="empty-state-desc">Practice MCQs to populate accuracy bars.</div></div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">90-Day Study Heatmap</h3>
              <p class="card-subtitle">Daily focus intensity across the past 13 weeks</p>
            </div>
            <div style="display:flex; align-items:center; gap:4px; font-size:10.5px; color:var(--ink-400);">
              <span>Less</span>
              <span class="hm-cell"></span>
              <span class="hm-cell hm-lvl-1"></span>
              <span class="hm-cell hm-lvl-2"></span>
              <span class="hm-cell hm-lvl-3"></span>
              <span class="hm-cell hm-lvl-4"></span>
              <span>More</span>
            </div>
          </div>
          <div class="heatmap-scroll">
            <div class="heatmap-grid">
              ${heatmapCells.map(c => `
                <div class="hm-cell ${c.lvl ? `hm-lvl-${c.lvl}` : ''}"
                  data-tooltip="${escapeHtml(`<strong>${formatShortDate(c.dk)}</strong><br/>${c.mins}m focused`)}"></div>
              `).join('')}
            </div>
          </div>
          <div class="stack-sm mt-3">
            ${insights.slice(2).map(txt => `
              <div class="insight-item">
                <span style="color:var(--pink-500); margin-top:2px;">${icon('award', 15)}</span>
                <div>${txt}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    </div>
  `;

  bindChartTooltips(container);

  container.querySelectorAll('[data-range]').forEach(btn => {
    btn.addEventListener('click', () => {
      analyticsState.rangeDays = Number(btn.getAttribute('data-range'));
      renderAnalytics(container);
    });
  });
}
