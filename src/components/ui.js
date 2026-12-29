import { icon } from './icons.js';
import { escapeHtml } from '../core/utils.js';

let toastWrap = null;
let modalCloseHandler = null;
let audioCtx = null;
let ambientNode = null;
let tooltipEl = null;

function ensureToastWrap() {
  if (!toastWrap) {
    toastWrap = document.createElement('div');
    toastWrap.className = 'toast-container';
    document.body.appendChild(toastWrap);
  }
  return toastWrap;
}

export function showToast(message, variant = 'default', duration = 2900) {
  const wrap = ensureToastWrap();
  const el = document.createElement('div');
  el.className = `toast ${variant}`;
  const iconName = variant === 'success' ? 'check' : variant === 'error' ? 'info' : 'sparkle';
  el.innerHTML = `${icon(iconName, 16)}<span>${escapeHtml(message)}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, duration);
}

export function openModal({ title, subtitle = '', bodyHtml, footerHtml = '', wide = false, onMount = null, onClose = null }) {
  closeModal();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'active-modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${escapeHtml(title)}</h2>
          ${subtitle ? `<p class="card-subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="Close modal">${icon('close', 18)}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>
  `;
  document.body.appendChild(backdrop);

  const handleKey = e => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', handleKey);

  modalCloseHandler = () => {
    document.removeEventListener('keydown', handleKey);
    backdrop.remove();
    if (onClose) onClose();
  };

  backdrop.addEventListener('click', e => {
    if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  if (onMount) onMount(backdrop);
  return backdrop;
}

export function closeModal() {
  if (modalCloseHandler) {
    const fn = modalCloseHandler;
    modalCloseHandler = null;
    fn();
  }
}

export function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  openModal({
    title,
    bodyHtml: `<p style="color: var(--ink-700); font-size: 14px; line-height: 1.6;">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn ${danger ? 'btn-danger-soft' : 'btn-primary'}" type="button" id="confirm-modal-ok">${escapeHtml(confirmLabel)}</button>
    `,
    onMount: el => {
      el.querySelector('#confirm-modal-ok')?.addEventListener('click', () => {
        closeModal();
        onConfirm();
      });
    }
  });
}

/* Soft floating chart tooltip */
export function ensureTooltip() {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'chart-tooltip';
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl;
}

export function bindChartTooltips(root) {
  const tip = ensureTooltip();
  root.querySelectorAll('[data-tooltip]').forEach(el => {
    el.addEventListener('mouseenter', e => {
      tip.innerHTML = el.getAttribute('data-tooltip');
      tip.classList.add('visible');
      positionTooltip(e, tip);
    });
    el.addEventListener('mousemove', e => positionTooltip(e, tip));
    el.addEventListener('mouseleave', () => tip.classList.remove('visible'));
  });
}

function positionTooltip(e, tip) {
  const x = e.clientX;
  const y = e.clientY;
  const offset = 14;
  let left = x + offset;
  let top = y - tip.offsetHeight - offset;
  if (left + tip.offsetWidth > window.innerWidth - 10) left = x - tip.offsetWidth - offset;
  if (top < 10) top = y + offset;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

/* Gentle Web Audio API chimes & optional ambient brown noise */
function getAudioContext() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSoftChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // soft C major triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.2);
    });
  } catch {
    // Ignore audio errors on restricted environments
  }
}

export function toggleAmbientRain(enable) {
  try {
    if (!enable) {
      if (ambientNode) {
        ambientNode.source.stop();
        ambientNode.source.disconnect();
        ambientNode = null;
      }
      return;
    }
    if (ambientNode) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.5;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;

    const gain = ctx.createGain();
    gain.gain.value = 0.12;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    ambientNode = { source, gain };
  } catch {
    // Ignore audio errors
  }
}
