import * as vscode from 'vscode';
import { encrypt, decrypt, CipherOptions } from '../crypto/muleCipher';
import { ALGORITHMS, MODES, Algorithm, Mode } from '../crypto/algorithms';
import { KeyStore } from '../storage/keyStore';

async function chooseOptions(keys: KeyStore): Promise<(CipherOptions & { wrap: boolean }) | undefined> {
  const algorithm = (await vscode.window.showQuickPick(Object.keys(ALGORITHMS), {
    title: 'Algorithm',
  })) as Algorithm | undefined;
  if (!algorithm) { return undefined; }

  const mode = (await vscode.window.showQuickPick(MODES, { title: 'Mode' })) as Mode | undefined;
  if (!mode) { return undefined; }

  const ivChoice = await vscode.window.showQuickPick(['No', 'Yes'], { title: 'Use random IV?' });
  if (!ivChoice) { return undefined; }
  const useRandomIV = ivChoice === 'Yes';

  const names = await keys.list();
  let key: string | undefined;
  if (names.length > 0) {
    const picked = await vscode.window.showQuickPick(['— enter inline key —', ...names], {
      title: 'Key',
    });
    if (!picked) { return undefined; }
    if (picked !== '— enter inline key —') { key = await keys.get(picked); }
  }
  if (key === undefined) {
    key = await vscode.window.showInputBox({ title: 'Encryption key', password: true });
    if (key === undefined) { return undefined; }
  }
  return { algorithm, mode, key, useRandomIV, wrap: true };
}

export function registerEditorCommands(context: vscode.ExtensionContext, keys: KeyStore): void {
  const apply = (op: 'encrypt' | 'decrypt') => async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.selection.isEmpty) { return; }
    const savedSelection = editor.selection;
    const selected = editor.document.getText(savedSelection);
    const opts = await chooseOptions(keys);
    if (!opts) { return; }
    try {
      let out = op === 'encrypt' ? encrypt(selected, opts) : decrypt(selected, opts);
      if (op === 'encrypt' && opts.wrap) { out = `![${out}]`; }
      await editor.edit((b) => b.replace(savedSelection, out));
    } catch (e) {
      void vscode.window.showErrorMessage(`Mule Secure: ${(e as Error).message}`);
    }
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('muleSecure.encryptSelection', apply('encrypt')),
    vscode.commands.registerCommand('muleSecure.decryptSelection', apply('decrypt')),
  );
}
