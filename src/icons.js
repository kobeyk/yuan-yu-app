const paths = {
  book: 'M12 6C9 4 5 3 2 4v15c3-1 7 0 10 2 3-2 7-3 10-2V4c-3-1-7 0-10 2v15',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  grid: 'M4 3h6v7H3V4a1 1 0 0 1 1-1zm10 0h6a1 1 0 0 1 1 1v6h-7zM3 14h7v7H4a1 1 0 0 1-1-1zm11 0h7v6a1 1 0 0 1-1 1h-6z',
  list: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  check: 'M4 12l5 5L20 6',
  pin: 'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0Zm-4.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  person: 'M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM4 21v-1a8 6 0 0 1 16 0v1',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 11h18',
  landscape: 'M2 19 9 7l5 8 3-5 5 9H2ZM19 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  feather: 'M3 21 16 8M6 18v-6L15 3a4.25 4.25 0 1 1 6 6l-3 3h-5l2 2-4 4z',
  expand: 'M9 4H4v5m11-5h5v5m0 6v5h-5M4 15v5h5',
  down: 'M6 9l6 6 6-6',
};
function icon(name, size = 19) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"
    fill="none" stroke="currentColor" stroke-width="1.75"
    stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
