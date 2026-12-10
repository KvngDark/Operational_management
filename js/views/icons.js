/** Ícones SVG internos. */


export const iconPaths = { "▦": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z", "♙": "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 3.1a4 4 0 0 1 0 7.8 M22 21v-2a4 4 0 0 0-3-3.9 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8", "▤": "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01", "⚑": "M12 3 2 20h20L12 3z M12 9v4 M12 17h.01", "▥": "M3 3v18h18 M8 16v-4 M13 16V8 M18 16V5", "♧": "M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10z M9 12l2 2 4-4", "◷": "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2", "↻": "M20 7v5h-5 M4 17v-5h5 M20 12a8 8 0 0 0-14-5 M4 12a8 8 0 0 0 14 5", "✓": "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M8 12l3 3 5-6", "!": "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 7v6 M12 17h.01", "☰": "M4 6h16 M4 12h16 M4 18h16", "♢": "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4" };

export const icon = i => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[i] || iconPaths["▦"]}"/></svg>`;
