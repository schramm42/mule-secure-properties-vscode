import * as vscode from 'vscode';
import { KeyStore, KeyEntry } from '../storage/keyStore';
import { nonce, escapeHtml } from './webviewUtils';

const DEFAULT_NAMES = ['DEV', 'UAT', 'PROD'];

const EYE_SVG =
  '<svg class="icon-show" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 3C4.5 3 1.5 5.5 0 8c1.5 2.5 4.5 5 8 5s6.5-2.5 8-5c-1.5-2.5-4.5-5-8-5zm0 8.5A3.5 3.5 0 1 1 8 4.5a3.5 3.5 0 0 1 0 7zm0-5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg><svg class="icon-hide" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2.05 2.05a.5.5 0 0 1 .7 0l11.2 11.2a.5.5 0 0 1-.7.7l-2.06-2.05A8.7 8.7 0 0 1 8 13c-3.5 0-6.5-2.5-8-5 .8-1.33 2.06-2.84 3.7-3.94L2.05 2.76a.5.5 0 0 1 0-.71zM4.43 5.14C3.13 6 2.07 7.13 1.4 8c1.1 1.45 3.4 3.5 6.6 3.5.95 0 1.83-.18 2.62-.48l-1.4-1.4a2.5 2.5 0 0 1-3.34-3.34L4.43 5.14zM8 3c-.6 0-1.18.07-1.73.2l1.16 1.16A2.5 2.5 0 0 1 10.64 7.57l1.85 1.85C13.6 8.55 14.4 7.6 14.6 7c-1.1-1.45-3.4-3.5-6.6-3.5z"/></svg>';

/** Settings panel (WebviewPanel) for managing named encryption keys. */
export class SettingsPanel {
  private static current: SettingsPanel | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly keys: KeyStore,
    private readonly onSaved?: () => void,
  ) {
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    void this.render();

    this.panel.webview.onDidReceiveMessage(
      async (msg: { command: 'save'; entries: KeyEntry[] } | { command: 'reset' }) => {
        if (msg.command === 'save') {
          await this.keys.replaceAll(msg.entries);
          await this.panel.webview.postMessage({ command: 'saved' });
          this.onSaved?.();
        } else if (msg.command === 'reset') {
          await this.keys.replaceAll(DEFAULT_NAMES.map((name) => ({ name, key: '' })));
          await this.render();
          this.onSaved?.();
        }
      },
      null,
      this.disposables,
    );
  }

  static render(keys: KeyStore, onSaved?: () => void): void {
    if (SettingsPanel.current) {
      SettingsPanel.current.panel.reveal(vscode.ViewColumn.One);
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      'muleSecure.settings',
      'Mule Secure Properties — Keys',
      vscode.ViewColumn.One,
      { enableScripts: true, retainContextWhenHidden: true },
    );
    SettingsPanel.current = new SettingsPanel(panel, keys, onSaved);
  }

  private dispose(): void {
    SettingsPanel.current = undefined;
    this.panel.dispose();
    while (this.disposables.length) { this.disposables.pop()?.dispose(); }
  }

  private async render(): Promise<void> {
    const n = nonce();
    const stored = await this.keys.getAll();
    const entries = stored.length > 0 ? stored : DEFAULT_NAMES.map((name) => ({ name, key: '' }));

    const rows = entries.map((e) => this.rowHtml(e.name, e.key)).join('');

    this.panel.webview.html = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy"
  content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${n}';">
<style>
  body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); background: var(--vscode-editor-background); padding: 20px; }
  .container { max-width: 860px; margin: 0 auto; }
  h2 { margin-top: 0; }
  p.hint { color: var(--vscode-descriptionForeground); font-size: 12px; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { text-align: left; font-size: 11px; color: var(--vscode-descriptionForeground); padding: 6px 8px; border-bottom: 1px solid var(--vscode-panel-border); }
  th:nth-child(1) { width: 30%; } th:nth-child(3) { width: 90px; text-align: center; }
  td { padding: 6px 8px; border-bottom: 1px solid var(--vscode-panel-border); vertical-align: middle; }
  input[type=text], input[type=password] {
    width: 100%; box-sizing: border-box; padding: 5px 7px; border-radius: 2px; font-family: var(--vscode-font-family); font-size: 12px;
    background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border, transparent);
  }
  input:focus { outline: 1px solid var(--vscode-focusBorder); outline-offset: -1px; }
  .key-wrapper { display: flex; gap: 6px; align-items: center; }
  .key-wrapper input { flex: 1; }
  button { padding: 5px 12px; border-radius: 2px; cursor: pointer; font-family: var(--vscode-font-family); font-size: 12px;
    background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: 1px solid var(--vscode-button-border, transparent); }
  button:hover { background: var(--vscode-button-hoverBackground); }
  .btn-secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
  .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
  .eye-btn { padding: 4px 7px; display: inline-flex; align-items: center; }
  .eye-btn .icon-hide { display: none; }
  .eye-btn[aria-pressed="true"] .icon-show { display: none; }
  .eye-btn[aria-pressed="true"] .icon-hide { display: inline-block; }
  .del-btn { background: transparent; color: var(--vscode-errorForeground); border-color: var(--vscode-errorForeground); }
  .del-btn:hover { background: var(--vscode-inputValidation-errorBackground); }
  .toolbar { margin-top: 12px; }
  .actions { margin-top: 20px; display: flex; gap: 10px; align-items: center; }
  #savedMsg { color: var(--vscode-testing-iconPassed, #4caf50); display: none; font-size: 12px; }
</style></head>
<body>
<div class="container">
  <h2>Encryption keys</h2>
  <p class="hint">Named keys are stored locally in VS Code SecretStorage and never leave your machine. Empty keys are kept as placeholders but won't appear in the encrypt/decrypt picker.</p>
  <table>
    <thead><tr><th>Name</th><th>Encryption key</th><th>Action</th></tr></thead>
    <tbody id="rows">${rows}</tbody>
  </table>
  <div class="toolbar"><button id="addBtn" class="btn-secondary">+ Add key</button></div>
  <div class="actions">
    <button id="saveBtn">Save changes</button>
    <button id="resetBtn" class="btn-secondary">Reset to defaults</button>
    <span id="savedMsg">✓ Saved</span>
  </div>
</div>
<script nonce="${n}">
  const vscode = acquireVsCodeApi();
  const eyeSvg = ${JSON.stringify(EYE_SVG)};
  const rowsEl = document.getElementById('rows');

  function attach(row) {
    row.querySelector('.del-btn').addEventListener('click', () => row.remove());
    const eye = row.querySelector('.eye-btn');
    eye.addEventListener('click', () => {
      const inp = row.querySelector('.k-key');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', String(show));
      eye.title = show ? 'Hide key' : 'Show key';
    });
  }
  function addRow() {
    const row = document.createElement('tr');
    row.innerHTML =
      '<td><input type="text" class="k-name" placeholder="e.g. PROD" /></td>' +
      '<td><div class="key-wrapper"><input type="password" class="k-key" placeholder="encryption key" />' +
      '<button type="button" class="eye-btn btn-secondary" title="Show key" aria-pressed="false">' + eyeSvg + '</button></div></td>' +
      '<td style="text-align:center"><button type="button" class="del-btn">Delete</button></td>';
    rowsEl.appendChild(row);
    attach(row);
  }
  Array.from(rowsEl.querySelectorAll('tr')).forEach(attach);
  document.getElementById('addBtn').addEventListener('click', addRow);
  document.getElementById('saveBtn').addEventListener('click', () => {
    const entries = Array.from(rowsEl.querySelectorAll('tr')).map((row) => ({
      name: row.querySelector('.k-name').value.trim(),
      key: row.querySelector('.k-key').value,
    }));
    vscode.postMessage({ command: 'save', entries });
  });
  document.getElementById('resetBtn').addEventListener('click', () => vscode.postMessage({ command: 'reset' }));
  window.addEventListener('message', (e) => {
    if (e.data.command === 'saved') {
      const m = document.getElementById('savedMsg');
      m.style.display = 'inline';
      setTimeout(() => { m.style.display = 'none'; }, 2500);
    }
  });
</script>
</body></html>`;
  }

  private rowHtml(name: string, key: string): string {
    return `<tr>
      <td><input type="text" class="k-name" value="${escapeHtml(name)}" placeholder="e.g. PROD" /></td>
      <td><div class="key-wrapper">
        <input type="password" class="k-key" value="${escapeHtml(key)}" placeholder="encryption key" />
        <button type="button" class="eye-btn btn-secondary" title="Show key" aria-pressed="false">${EYE_SVG}</button>
      </div></td>
      <td style="text-align:center"><button type="button" class="del-btn">Delete</button></td>
    </tr>`;
  }
}
