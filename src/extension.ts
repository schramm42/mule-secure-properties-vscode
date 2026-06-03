import * as vscode from 'vscode';
import { KeyStore } from './storage/keyStore';
import { CryptoPanel } from './views/cryptoPanel';
import { Base64Panel } from './views/base64Panel';
import { SettingsPanel } from './views/settingsPanel';
import { registerEditorCommands } from './commands/editorIntegration';

export function activate(context: vscode.ExtensionContext): void {
  const keys = new KeyStore(context.secrets);
  const cryptoPanel = new CryptoPanel(context.extensionUri, keys);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(CryptoPanel.viewId, cryptoPanel),
    vscode.window.registerWebviewViewProvider(Base64Panel.viewId, new Base64Panel()),
    vscode.commands.registerCommand('muleSecure.manageKeys', () => {
      SettingsPanel.render(keys, () => cryptoPanel.refresh());
    }),
  );

  registerEditorCommands(context, keys);
}

export function deactivate(): void { /* no-op */ }
