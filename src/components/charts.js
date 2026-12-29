/* Bespoke crisp pastel SVG chart builders with hover tooltips */
import { escapeHtml } from '../core/utils.js';

export function renderBarChart({ data, goalValue = null, height = 210, unit = 'h', barGradientId = 'barGradLav' }) {
  const width = 560;
  const pad = { top: 20, right: 16, bottom: 32, left: 36 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    goalValue || 0,
    ...data.map(d => d.value),
    1
  );
  const yMax = Math.ceil((maxVal * 1.15) * 2) / 2;

  const step = innerW / Math.max(data.length, 1);
  const barW = Math.min(34, Math.max(8, step * 0.56));

  // Horizontal grid lines (4 ticks)
  let gridHtml = '';
  for (let i = 0; i <= 4; i++) {
    const val = (yMax * i) / 4;
    const y = pad.top + innerH - (val / yMax) * innerH;
    gridHtml += `
      <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#EFE9F6" stroke-width="1" />
      <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#998FAF">${val % 1 === 0 ? val : val.toFixed(1)}</text>
    `;
  }

  let goalLineHtml = '';
  if (goalValue && goalValue > 0) {
    const gy = pad.top + innerH - (goalValue / yMax) * innerH;
    goalLineHtml = `
      <line x1="${pad.left}" y1="${gy}" x2="${width - pad.right}" y2="${gy}" stroke="#D96F9B" stroke-width="1.3" stroke-dasharray="4 4" opacity="0.85" />
      <text x="${width - pad.right - 2}" y="${gy - 5}" text-anchor="end" font-size="9.5" font-weight="600" fill="#C05683">Goal ${goalValue}${unit}</text>
    `;
  }

  const labelEvery = data.length > 20 ? Math.ceil(data.length / 7) : data.length > 9 ? 2 : 1;

  const barsHtml = data
    .map((d, i) => {
      const cx = pad.left + i * step + step / 2;
      const bh = Math.max(d.value > 0 ? 4 : 0, (d.value / yMax) * innerH);
      const y = pad.top + innerH - bh;
      const tip = escapeHtml(`<strong>${d.tooltipTitle || d.label}</strong><br/>${d.value.toFixed(1)}${unit}${d.extra ? ` · ${d.extra}` : ''}`);
      const fill = d.highlight ? `url(#${barGradientId})` : `url(#${barGradientId}Soft)`;
      return `
        <g data-tooltip="${tip}" style="cursor:pointer;">
          <rect x="${cx - barW / 2 - 4}" y="${pad.top}" width="${barW + 8}" height="${innerH}" fill="transparent" />
          <rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${bh}" rx="${Math.min(7, barW / 2)}" fill="${fill}" />
          ${i % labelEvery === 0 || i === data.length - 1 ? `<text x="${cx}" y="${height - 10}" text-anchor="middle" font-size="10.5" fill="${d.highlight ? '#573E96' : '#998FAF'}" font-weight="${d.highlight ? '600' : '400'}">${escapeHtml(d.label)}</text>` : ''}
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Study hours bar chart">
        <defs>
          <linearGradient id="${barGradientId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#8768D0" />
            <stop offset="100%" stop-color="#E58CB0" />
          </linearGradient>
          <linearGradient id="${barGradientId}Soft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#B9A3EA" />
            <stop offset="100%" stop-color="#F2BDD3" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${barsHtml}
        ${goalLineHtml}
      </svg>
    </div>
  `;
}

export function renderLineChart({ data, height = 220, maxY = 100, unit = '%', gradId = 'lineAreaGrad' }) {
  const width = 560;
  const pad = { top: 20, right: 20, bottom: 32, left: 38 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  if (!data.length) {
    return `<div class="empty-state" style="padding:28px 16px;"><div class="empty-state-desc">Add data points to see your trend curve.</div></div>`;
  }

  let gridHtml = '';
  for (let i = 0; i <= 4; i++) {
    const val = (maxY * i) / 4;
    const y = pad.top + innerH - (val / maxY) * innerH;
    gridHtml += `
      <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#EFE9F6" stroke-width="1" />
      <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#998FAF">${Math.round(val)}${unit}</text>
    `;
  }

  const pts = data.map((d, i) => {
    const x = data.length === 1
      ? pad.left + innerW / 2
      : pad.left + (i / (data.length - 1)) * innerW;
    const y = pad.top + innerH - (Math.min(maxY, Math.max(0, d.value)) / maxY) * innerH;
    return { x, y, d };
  });

  // Smooth cubic bezier path
  let linePath = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const mx = (p0.x + p1.x) / 2;
    linePath += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const areaPath = pts.length > 1
    ? `${linePath} L ${pts[pts.length - 1].x} ${pad.top + innerH} L ${pts[0].x} ${pad.top + innerH} Z`
    : '';

  const pointsHtml = pts.map(({ x, y, d }) => {
    const tip = escapeHtml(`<strong>${d.tooltipTitle || d.label}</strong><br/>${d.value.toFixed(1)}${unit}${d.extra ? `<br/>${d.extra}` : ''}`);
    return `
      <g data-tooltip="${tip}" style="cursor:pointer;">
        <circle cx="${x}" cy="${y}" r="12" fill="transparent" />
        <circle cx="${x}" cy="${y}" r="4.8" fill="#FFFFFF" stroke="#8768D0" stroke-width="2.4" />
        <text x="${x}" y="${height - 10}" text-anchor="middle" font-size="10.5" fill="#998FAF">${escapeHtml(d.label)}</text>
      </g>
    `;
  }).join('');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Score trend line chart">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#A58CE0" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#F7CFE0" stop-opacity="0.04" />
          </linearGradient>
          <linearGradient id="${gradId}Stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#8768D0" />
            <stop offset="100%" stop-color="#E07FA8" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ''}
        <path d="${linePath}" fill="none" stroke="url(#${gradId}Stroke)" stroke-width="2.6" stroke-linecap="round" />
        ${pointsHtml}
      </svg>
    </div>
  `;
}

export function renderDonutChart({ segments, centerValue, centerLabel }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 68;
  const cx = 95;
  const cy = 95;
  const circ = 2 * Math.PI * r;

  if (!total) {
    return `
      <div class="donut-svg-wrap">
        <svg viewBox="0 0 190 190">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EFE9FA" stroke-width="22" />
        </svg>
        <div class="donut-center">
          <div class="donut-center-val">0h</div>
          <div class="donut-center-lbl">${escapeHtml(centerLabel)}</div>
        </div>
      </div>
    `;
  }

  let offset = 0;
  const arcs = segments
    .filter(s => s.value > 0)
    .map(s => {
      const frac = s.value / total;
      const len = Math.max(0, frac * circ);
      const dashArray = `${Math.max(1, len - 2)} ${circ}`;
      const dashOffset = -offset;
      offset += len;
      const tip = escapeHtml(`<strong>${s.label}</strong><br/>${s.displayValue || s.value} (${Math.round(frac * 100)}%)`);
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}" stroke-linecap="butt" data-tooltip="${tip}" style="cursor:pointer; transition: opacity 150ms;" />`;
    })
    .join('');

  return `
    <div class="donut-svg-wrap">
      <svg viewBox="0 0 190 190" style="transform:rotate(-90deg);" role="img" aria-label="Distribution donut chart">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F4EFFA" stroke-width="22" />
        ${arcs}
      </svg>
      <div class="donut-center">
        <div class="donut-center-val">${escapeHtml(centerValue)}</div>
        <div class="donut-center-lbl">${escapeHtml(centerLabel)}</div>
      </div>
    </div>
  `;
}
