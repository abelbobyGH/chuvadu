const I = {
  today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/>',
  exercises: '<circle cx="12" cy="4.6" r="2.2"/><path d="M4.5 9.2c4 1.6 11 1.6 15 0M9.3 10.4V15L7.6 21M14.7 10.4V15l1.7 6M9.3 15h5.4"/>',
  routines: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.6 6l1 1 1.7-2M3.6 12l1 1 1.7-2M3.6 18l1 1 1.7-2"/>',
  progress: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.8h17M8 3v3.6M16 3v3.6M8.6 14.8l2.3 2.3 4.4-4.5"/>',
  settings: '<path d="M4 7h9M18.5 7H20M4 17h1.5M11 17h9"/><circle cx="15.7" cy="7" r="2.6"/><circle cx="8.3" cy="17" r="2.6"/>',
  back: '<path d="M14.5 5L7.5 12l7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.4"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4"/>',
  next: '<path d="M6 6l8 6-8 6zM18 6v12"/>', prev: '<path d="M18 6l-8 6 8 6zM6 6v12"/>', tick: '<path d="M5 12.5l4.6 4.6L19 7.5"/>',
};
export const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
