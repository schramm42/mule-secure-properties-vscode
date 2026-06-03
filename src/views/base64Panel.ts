import * as vscode from 'vscode';
import { nonce } from './webviewUtils';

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
.row{display:flex;gap:8px}.row>*{flex:1}</style></head>
<body>
  <label>Input</label><textarea id="input"></textarea>
  <div class="row"><button id="enc">Encode</button><button id="dec">Decode</button></div>
  <label>Output</label><textarea id="output" readonly></textarea>
<script nonce="${n}">
  const vscode = acquireVsCodeApi();
  function run(op){ vscode.postMessage({type:'run',op,input:document.getElementById('input').value}); }
  document.getElementById('enc').addEventListener('click',()=>run('encode'));
  document.getElementById('dec').addEventListener('click',()=>run('decode'));
  window.addEventListener('message',(e)=>{ if(e.data.type==='result'){
    document.getElementById('output').value = e.data.ok ? e.data.output : ('Error: '+e.data.error);
  }});
</script></body></html>`;
  }
}
