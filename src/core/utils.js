/* Shared pure helper utilities */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function toDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateKey, days) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toDateKey(dt);
}

export function diffDays(aKey, bKey) {
  const [y1, m1, d1] = aKey.split('-').map(Number);
  const [y2, m2, d2] = bKey.split('-').map(Number);
  const dt1 = new Date(y1, m1 - 1, d1);
  const dt2 = new Date(y2, m2 - 1, d2);
  return Math.round((dt2 - dt1) / (1000 * 60 * 60 * 24));
}

export function formatShortDate(dateKey) {
  if (!dateKey) return '—';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatLongDate(dateKey) {
  if (!dateKey) return '';
  const today = toDateKey();
  const diff = diffDays(today, dateKey);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatWeekday(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'narrow' });
}

export function formatMinutes(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
}

export function formatHours(mins) {
  return (Math.max(0, mins || 0) / 60).toFixed(1) + 'h';
}

export function formatMMSS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const SUBJECT_PALETTE = [
  { key: 'lavender', bg: '#EFE9FA', color: '#6F51B8', solid: '#8768D0', label: 'Lavender' },
  { key: 'pink', bg: '#FCE9F1', color: '#C05683', solid: '#E07FA8', label: 'Rose Pink' },
  { key: 'orchid', bg: '#F4EAFB', color: '#8A52AE', solid: '#A978C9', label: 'Orchid' },
  { key: 'blush', bg: '#FDECEB', color: '#BD5D69', solid: '#DE8590', label: 'Blush' },
  { key: 'mint', bg: '#E6F7F0', color: '#3B8269', solid: '#62B094', label: 'Sage Mint' },
  { key: 'periwinkle', bg: '#EAEFFB', color: '#4E66AA', solid: '#7891D4', label: 'Periwinkle' },
  { key: 'peach', bg: '#FEF3E7', color: '#B06E35', solid: '#E2A369', label: 'Soft Peach' }
];

export function getPalette(key) {
  return SUBJECT_PALETTE.find(p => p.key === key) || SUBJECT_PALETTE[0];
}

export function formatTime12(time24) {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = Number(hStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

export function downloadFile(filename, content, mime = 'application/json') {
  if (typeof window !== 'undefined' && window.LavendraAndroid && typeof window.LavendraAndroid.shareBackup === 'function') {
    window.LavendraAndroid.shareBackup(filename, content);
    return;
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
