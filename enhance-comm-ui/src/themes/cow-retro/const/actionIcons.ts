// Chunky filled glyphs with cut-out details, like stickers; holes come from evenodd sub-paths
const icon = (body: string) =>
  `<svg class="ecu-btn-icon" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true" focusable="false">${body}</svg>`;

/** Bottom-right buttons, by the kind `chromeActions` gives them */
export const ACTION_ICONS: Record<string, string> = {
  center: icon(
    '<path d="M12 2a10 10 0 1 1 0 20a10 10 0 0 1 0-20zM12 6a6 6 0 1 0 0 12a6 6 0 0 0 0-12z"/><circle cx="12" cy="12" r="3"/>',
  ),
  follow: icon(
    '<circle cx="9.5" cy="7" r="4"/><path d="M2 21c0-4.4 3.3-7 7.5-7s7.5 2.6 7.5 7z"/><path d="M17 5.5l5.5 4.5-5.5 4.5z"/>',
  ),
  travel: icon('<path d="M12 2a10 10 0 1 1 0 20a10 10 0 0 1 0-20zM16.5 7.5l-3 6-6 3 3-6z"/>'),
  bag: icon(
    '<path d="M5 8h14l1.2 11a2 2 0 0 1-2 2.2H5.8a2 2 0 0 1-2-2.2z"/><path d="M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  ),
  chat: icon(
    '<path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9.6 10a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 0 1 3.2 0zM13.6 10a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 0 1 3.2 0zM17.6 10a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 0 1 3.2 0z"/>',
  ),
  // the gap between flap and body draws the fold
  mail: icon(
    '<path d="M3 6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v.6l-9 6.6-9-6.6z"/><path d="M3 9.2l9 6.6 9-6.6V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  ),
  market: icon(
    '<path d="M3 3h18l1 6a3 3 0 0 1-5 1.6a3 3 0 0 1-5 0a3 3 0 0 1-5 0A3 3 0 0 1 2 9z"/><path d="M4 13h16v8H4zM10 16h4v5h-4z"/>',
  ),
  bank: icon('<path d="M12 2L2 7v2h20V7z"/><path d="M4 10h3v8H4zM10.5 10h3v8h-3zM17 10h3v8h-3zM2 19h20v3H2z"/>'),
  command: icon(
    '<path d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM6.3 8.3l1.4-1.4 5.1 5.1-5.1 5.1-1.4-1.4L10 12zM13 15.5h5v2h-5z"/>',
  ),
  docs: icon(
    '<path d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM14 3.5V8h4.5zM7 12h10v2H7zM7 16h7v2H7z"/>',
  ),
  mainframe: icon(
    '<path d="M3 3h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM4.5 5.5v9h15v-9z"/><path d="M7 8h10v2H7zM7 11.5h7v2H7zM11 17h2v2h-2zM8 19h8v2H8z"/>',
  ),
};
