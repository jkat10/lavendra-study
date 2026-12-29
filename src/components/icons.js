/* Minimal crisp SVG icon library — stroke 1.65 for airy editorial look */
const ICONS = {
  dashboard: `<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>`,
  planner: `<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3.5v3M16 3.5v3M3.5 9.5h17"/><path d="M8.5 14h3M8.5 17h6" stroke-linecap="round"/>`,
  timer: `<circle cx="12" cy="13.2" r="7.3"/><path d="M12 9.4v3.8l2.5 1.8M9.5 3.3h5M12 3.3v2.6M17.5 6.8l1.4-1.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  syllabus: `<path d="M5 4.8A1.8 1.8 0 0 1 6.8 3H19v15.5H6.8A1.8 1.8 0 0 0 5 20.3V4.8Z"/><path d="M5 18.5h14M9 7.8h6M9 11.4h4.5" stroke-linecap="round"/>`,
  revision: `<path d="M4.2 12a7.8 7.8 0 0 1 13.5-5.3L19.8 8.5"/><path d="M19.8 4.4v4.1h-4.1"/><path d="M19.8 12a7.8 7.8 0 0 1-13.5 5.3L4.2 15.5"/><path d="M4.2 19.6v-4.1h4.1"/>`,
  mocks: `<path d="M4 19.5h16"/><path d="M6.5 15.5l4-4.2 3.2 2.8 4.8-5.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.5" cy="8.5" r="1.4"/>`,
  mcq: `<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.4 2.4 0 1 1 3.7 2c-.9.55-1.3 1.05-1.3 1.9v.3" stroke-linecap="round"/><circle cx="12" cy="16.7" r=".9" fill="currentColor" stroke="none"/>`,
  analytics: `<path d="M4 19.5h16"/><rect x="5.5" y="12.5" width="3.2" height="5" rx="1"/><rect x="10.4" y="8" width="3.2" height="9.5" rx="1"/><rect x="15.3" y="4.8" width="3.2" height="12.7" rx="1"/>`,
  goals: `<path d="M12 3.6l2.4 5 5.5.8-4 3.8.9 5.5-4.8-2.6-4.8 2.6.9-5.5-4-3.8 5.5-.8L12 3.6Z" stroke-linejoin="round"/>`,
  flame: `<path d="M12.2 3.4c.4 2.8-1.4 4.2-2.4 5.7-.9 1.3-1.2 2.6-.9 3.9-.8-.6-1.3-1.5-1.5-2.6-1.5 1.4-2.3 3.2-2.3 5A6.9 6.9 0 0 0 12 22a6.9 6.9 0 0 0 6.9-6.9c0-4.3-3.1-6.5-4.5-9.1-.5-.9-1.2-1.9-2.2-2.6Z" stroke-linejoin="round"/>`,
  plus: `<path d="M12 5v14M5 12h14" stroke-linecap="round"/>`,
  check: `<path d="M5 12.5l4.2 4.2L19 7" stroke-linecap="round" stroke-linejoin="round"/>`,
  trash: `<path d="M4.5 6.8h15M9.5 6.8V4.6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2.2M6.8 6.8l.9 12.4a1.4 1.4 0 0 0 1.4 1.3h5.8a1.4 1.4 0 0 0 1.4-1.3l.9-12.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  edit: `<path d="M14.7 5.2l4.1 4.1L8.5 19.6H4.4v-4.1L14.7 5.2Z" stroke-linejoin="round"/><path d="M12.6 7.3l4.1 4.1" stroke-linecap="round"/>`,
  close: `<path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/>`,
  chevLeft: `<path d="M14.5 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"/>`,
  chevRight: `<path d="M9.5 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>`,
  chevDown: `<path d="M6 9.5l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/>`,
  play: `<path d="M7.5 5.4v13.2L18 12 7.5 5.4Z" fill="currentColor" stroke="none"/>`,
  pause: `<rect x="6.5" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/>`,
  reset: `<path d="M4.8 12a7.2 7.2 0 1 0 2.1-5.1L4.6 9.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.6 4.8v4.4h4.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  skip: `<path d="M5.5 6.2v11.6L14.2 12 5.5 6.2Z" stroke-linejoin="round"/><path d="M17.5 6.2v11.6" stroke-linecap="round"/>`,
  search: `<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6L20 20" stroke-linecap="round"/>`,
  menu: `<path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round"/>`,
  bookmark: `<path d="M6.5 4.2h11a1 1 0 0 1 1 1V20l-6.5-3.8L5.5 20V5.2a1 1 0 0 1 1-1Z" stroke-linejoin="round"/>`,
  bookmarkFill: `<path d="M6.5 4.2h11a1 1 0 0 1 1 1V20l-6.5-3.8L5.5 20V5.2a1 1 0 0 1 1-1Z" fill="currentColor" stroke="none"/>`,
  sound: `<path d="M4.5 9.5h3.8l4.7-4v13l-4.7-4H4.5v-5Z" stroke-linejoin="round"/><path d="M16.2 8.7a4.6 4.6 0 0 1 0 6.6M18.8 6.4a8 8 0 0 1 0 11.2" stroke-linecap="round"/>`,
  soundOff: `<path d="M4.5 9.5h3.8l4.7-4v13l-4.7-4H4.5v-5Z" stroke-linejoin="round"/><path d="M16.5 9.5l4.2 5M20.7 9.5l-4.2 5" stroke-linecap="round"/>`,
  download: `<path d="M12 4.5v10.5M7.8 11.2L12 15.4l4.2-4.2M4.8 19h14.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  upload: `<path d="M12 15.4V4.8M7.8 8.6L12 4.4l4.2 4.2M4.8 19h14.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  settings: `<circle cx="12" cy="12" r="3"/><path d="M12 3.8v2M12 18.2v2M4.9 7.9l1.7 1M17.4 15.1l1.7 1M4.9 16.1l1.7-1M17.4 8.9l1.7-1" stroke-linecap="round"/>`,
  clock: `<circle cx="12" cy="12" r="8"/><path d="M12 7.8v4.5l3 1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  target: `<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>`,
  award: `<circle cx="12" cy="9.2" r="5"/><path d="M8.8 13.4L7.4 20.5l4.6-2.4 4.6 2.4-1.4-7.1" stroke-linejoin="round"/>`,
  sparkle: `<path d="M12 3.8l1.6 4.9 4.9 1.6-4.9 1.6-1.6 4.9-1.6-4.9-4.9-1.6 4.9-1.6L12 3.8Z" stroke-linejoin="round"/><path d="M18.6 15.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" stroke-linejoin="round"/>`,
  arrowRight: `<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  calendar: `<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3.5v3M16 3.5v3M3.5 9.5h17" stroke-linecap="round"/>`,
  notes: `<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.6 8.5h6.8M8.6 12h6.8M8.6 15.5h4.2" stroke-linecap="round"/>`,
  move: `<path d="M5 12h14M14 7l5 5-5 5" stroke-linecap="round" stroke-linejoin="round"/>`,
  info: `<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8.2v.1" stroke-linecap="round"/>`,
  more: `<circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none"/>`,
  trendUp: `<path d="M4.5 16.5l5.2-5.2 3.5 3.5 6.3-6.3M15.2 8.5h4.3v4.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  logoPetal: `<path d="M16 4.5c3.1 4.8 3.1 10.2 0 15-3.1-4.8-3.1-10.2 0-15Z" fill="#8768D0" stroke="none"/><path d="M16 19.5c5-2.1 9-6.1 10.6-10.6-4.5 1.4-8.5 5.4-10.6 10.6Z" fill="#E58CB0" opacity="0.88" stroke="none"/><path d="M16 19.5c-5-2.1-9-6.1-10.6-10.6 4.5 1.4 8.5 5.4 10.6 10.6Z" fill="#B69DE9" opacity="0.88" stroke="none"/><path d="M16 20.5c3.8 0 6.8 1.5 8.6 3.5-3.2.6-6.2-.4-8.6-3.5Z" fill="#F2B3CC" opacity="0.85" stroke="none"/><path d="M16 20.5c-3.8 0-6.8 1.5-8.6 3.5 3.2.6 6.2-.4 8.6-3.5Z" fill="#D5C4F3" opacity="0.85" stroke="none"/><circle cx="16" cy="21.5" r="2.2" fill="#FFFFFF" stroke="#8768D0" stroke-width="1.4"/>`
};

export function icon(name, size = 18, className = '') {
  if (name === 'logoPetal') {
    return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">${ICONS[name]}</svg>`;
  }
  const body = ICONS[name] || ICONS.sparkle;
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${body}</svg>`;
}
