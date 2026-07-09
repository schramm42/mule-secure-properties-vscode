import * as crypto from 'node:crypto';

export function nonce(): string {
  return crypto.randomBytes(16).toString('base64');
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

/** Inline copy-to-clipboard icon (two overlapping rectangles), styled via currentColor. */
export const COPY_ICON =
  '<svg viewBox="0 0 16 16" width="14" height="14">' +
  '<rect x="5.5" y="5.5" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
  '<path d="M3.5 10.5v-7a1 1 0 0 1 1-1h7" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
  '</svg>';

const CHECK_ICON =
  '<svg viewBox="0 0 16 16" width="14" height="14">' +
  '<path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="1.5" ' +
  'stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * Webview-side script wiring a copy button (id `copyBtn`) to an output textarea (id `output`):
 * copies its value to the clipboard on click and briefly swaps the icon to a checkmark.
 * Call `copyButtonScript()` inside the webview's <script> block, then invoke
 * `refreshCopyButton()` whenever the output textarea's value changes.
 */
export function copyButtonScript(): string {
  return `
  const copyBtn = document.getElementById('copyBtn');
  const outputEl = document.getElementById('output');
  const COPY_ICON = ${JSON.stringify(COPY_ICON)};
  const CHECK_ICON = ${JSON.stringify(CHECK_ICON)};
  let copyResetTimer;
  function refreshCopyButton() { copyBtn.disabled = !outputEl.value; }
  copyBtn.addEventListener('click', () => {
    if (!outputEl.value) { return; }
    navigator.clipboard.writeText(outputEl.value);
    copyBtn.innerHTML = CHECK_ICON;
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => { copyBtn.innerHTML = COPY_ICON; }, 1000);
  });
  refreshCopyButton();`;
}
