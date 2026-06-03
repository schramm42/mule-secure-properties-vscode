import * as vscode from 'vscode';
import { encrypt, decrypt, CipherOptions } from '../crypto/muleCipher';
import { ALGORITHMS, MODES, Algorithm, Mode } from '../crypto/algorithms';
import { KeyStore } from '../storage/keyStore';
import { nonce, escapeHtml } from './webviewUtils';

interface RunMessage {
  type: 'run';
  op: 'encrypt' | 'decrypt';
  algorithm: Algorithm;
  mode: Mode;
  keyName?: string;
  keyValue?: string;
  useRandomIV: boolean;
  wrap: boolean;
  input: string;
}

export class CryptoPanel implements vscode.WebviewViewProvider {
  public static readonly viewId = 'muleCryptoView';
  constructor(private readonly extensionUri: vscode.Uri, private readonly keys: KeyStore) {}

  private view?: vscode.WebviewView;

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = { enableScripts: true };
    void this.render(view.webview);

    // Re-render when the view becomes visible again so saved-key changes show up.
    view.onDidChangeVisibility(() => { if (view.visible) { void this.render(view.webview); } });

    view.webview.onDidReceiveMessage(async (msg: RunMessage) => {
      if (msg.type === 'run') {
        try {
          const key = msg.keyName ? (await this.keys.get(msg.keyName)) ?? '' : (msg.keyValue ?? '');
          const opts: CipherOptions = {
            algorithm: msg.algorithm, mode: msg.mode, key, useRandomIV: msg.useRandomIV,
          };
          let output = msg.op === 'encrypt' ? encrypt(msg.input, opts) : decrypt(msg.input, opts);
          if (msg.op === 'encrypt' && msg.wrap) { output = `![${output}]`; }
          await view.webview.postMessage({ type: 'result', ok: true, output });
        } catch (e) {
          await view.webview.postMessage({ type: 'result', ok: false, error: (e as Error).message });
        }
      }
    });
  }

  /** Re-render the panel (e.g. after keys were saved in the settings panel). */
  refresh(): void {
    if (this.view) { void this.render(this.view.webview); }
  }

  private async render(webview: vscode.Webview): Promise<void> {
    const n = nonce();
    const keyNames = (await this.keys.getAll()).filter((e) => e.key.length > 0).map((e) => e.name);
    const algoOptions = (Object.keys(ALGORITHMS) as Algorithm[])
      .map((a) => `<option value="${a}">${a}</option>`).join('');
    const modeOptions = MODES.map((m) => `<option value="${m}">${m}</option>`).join('');
    const keyOptions = ['<option value="">— inline key —</option>',
      ...keyNames.map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(k)}</option>`)].join('');

    webview.html = `<!DOCTYPE html>
<html><head>
<meta http-equiv="Content-Security-Policy"
  content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${n}';">
<style>
  body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); padding: 8px; }
  label { display:block; margin-top:8px; font-size:12px; }
  select, input, textarea, button { width:100%; box-sizing:border-box; margin-top:2px; font-family: inherit; font-size: 12px; padding: 4px 6px; border-radius: 2px; }
  input:not([type=checkbox]), textarea { background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border, transparent); }
  input::placeholder, textarea::placeholder { color: var(--vscode-input-placeholderForeground); }
  select { background: var(--vscode-dropdown-background); color: var(--vscode-dropdown-foreground); border: 1px solid var(--vscode-dropdown-border, transparent); }
  option { background: var(--vscode-dropdown-background); color: var(--vscode-dropdown-foreground); }
  button { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: 1px solid var(--vscode-button-border, transparent); cursor: pointer; }
  button:hover { background: var(--vscode-button-hoverBackground); }
  input:focus, textarea:focus, select:focus { outline: 1px solid var(--vscode-focusBorder); outline-offset: -1px; }
  input[type=checkbox] { width:auto; }
  textarea { min-height:70px; resize: vertical; }
  .row { display:flex; gap:8px; }
  .row > * { flex:1; }
  .err { color: var(--vscode-errorForeground); white-space:pre-wrap; }
</style></head>
<body>
  <div class="row">
    <div><label>Algorithm<select id="algorithm">${algoOptions}</select></label></div>
    <div><label>Mode<select id="mode">${modeOptions}</select></label></div>
  </div>
  <label>Saved key<select id="keyName">${keyOptions}</select></label>
  <label>Inline key (used when no saved key selected)<input id="keyValue" type="password" /></label>
  <label><input id="useRandomIV" type="checkbox" style="width:auto" /> Use random IV</label>
  <label><input id="wrap" type="checkbox" style="width:auto" checked /> Wrap output as ![...]</label>
  <label>Input<textarea id="input"></textarea></label>
  <div class="row">
    <button id="encryptBtn">Encrypt</button>
    <button id="decryptBtn">Decrypt</button>
  </div>
  <label>Output<textarea id="output" readonly></textarea></label>
  <div id="error" class="err"></div>
<script nonce="${n}">
  const vscode = acquireVsCodeApi();
  function run(op) {
    vscode.postMessage({
      type:'run', op,
      algorithm: document.getElementById('algorithm').value,
      mode: document.getElementById('mode').value,
      keyName: document.getElementById('keyName').value,
      keyValue: document.getElementById('keyValue').value,
      useRandomIV: document.getElementById('useRandomIV').checked,
      wrap: document.getElementById('wrap').checked,
      input: document.getElementById('input').value,
    });
  }
  document.getElementById('encryptBtn').addEventListener('click', () => run('encrypt'));
  document.getElementById('decryptBtn').addEventListener('click', () => run('decrypt'));
  window.addEventListener('message', (e) => {
    const m = e.data;
    if (m.type === 'result') {
      document.getElementById('output').value = m.ok ? m.output : '';
      document.getElementById('error').textContent = m.ok ? '' : m.error;
    }
  });
</script>
</body></html>`;
  }
}
