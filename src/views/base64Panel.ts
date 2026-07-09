import * as vscode from 'vscode';
import { nonce, COPY_ICON, copyButtonScript } from './webviewUtils';

interface B64Message { type: 'run'; op: 'encode' | 'decode'; input: string; }

export class Base64Panel implements vscode.WebviewViewProvider {
  public static readonly viewId = 'muleBase64View';

  resolveWebviewView(view: vscode.WebviewView): void {
    view.webview.options = { enableScripts: true };
    view.webview.html = this.html();
    view.webview.onDidReceiveMessage(async (msg: B64Message) => {
      if (msg.type !== 'run') { return; }
      try {
        const out = msg.op === 'encode'
          ? Buffer.from(msg.input, 'utf8').toString('base64')
          : Buffer.from(msg.input, 'base64').toString('utf8');
        await view.webview.postMessage({ type: 'result', ok: true, output: out });
      } catch (e) {
        await view.webview.postMessage({ type: 'result', ok: false, error: (e as Error).message });
      }
    });
  }

  private html(): string {
    const n = nonce();
    return `<!DOCTYPE html><html><head>
<meta http-equiv="Content-Security-Policy"
  content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${n}';">
<style>body{font-family:var(--vscode-font-family);font-size:var(--vscode-font-size);color:var(--vscode-foreground);padding:8px}
label{display:block;margin-top:8px;font-size:12px}
textarea{width:100%;min-height:70px;box-sizing:border-box;margin-top:4px;font-family:inherit;font-size:12px;padding:4px 6px;border-radius:2px;resize:vertical;background:var(--vscode-input-background);color:var(--vscode-input-foreground);border:1px solid var(--vscode-input-border, transparent)}
textarea:focus{outline:1px solid var(--vscode-focusBorder);outline-offset:-1px}
button{margin-top:4px;padding:4px 6px;border-radius:2px;font-family:inherit;font-size:12px;cursor:pointer;background:var(--vscode-button-background);color:var(--vscode-button-foreground);border:1px solid var(--vscode-button-border, transparent)}
button:hover{background:var(--vscode-button-hoverBackground)}
.row{display:flex;gap:8px}.row>*{flex:1}
.output-row{display:flex;align-items:center;justify-content:space-between;margin-top:8px}
.output-row label{margin-top:0}
.icon-btn{width:auto;margin-top:0;padding:3px;display:inline-flex;align-items:center;justify-content:center;background:transparent;border:1px solid transparent}
.icon-btn:hover:not(:disabled){background:var(--vscode-toolbar-hoverBackground, rgba(128,128,128,0.2))}
.icon-btn:disabled{opacity:0.4;cursor:default}
.icon-btn svg{display:block;pointer-events:none}
</style></head>
<body>
  <label>Input</label><textarea id="input"></textarea>
  <div class="row"><button id="enc">Encode</button><button id="dec">Decode</button></div>
  <div class="output-row">
    <label for="output">Output</label>
    <button id="copyBtn" class="icon-btn" type="button" title="Copy to clipboard" disabled>${COPY_ICON}</button>
  </div>
  <textarea id="output" readonly></textarea>
<script nonce="${n}">
  const vscode = acquireVsCodeApi();
  function run(op){ vscode.postMessage({type:'run',op,input:document.getElementById('input').value}); }
  document.getElementById('enc').addEventListener('click',()=>run('encode'));
  document.getElementById('dec').addEventListener('click',()=>run('decode'));
  window.addEventListener('message',(e)=>{ if(e.data.type==='result'){
    document.getElementById('output').value = e.data.ok ? e.data.output : ('Error: '+e.data.error);
    refreshCopyButton();
  }});
  ${copyButtonScript()}
</script></body></html>`;
  }
}
