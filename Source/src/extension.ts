import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  registerChatTools(context);
}

export function deactivate() {
  // No-op
}

export function registerChatTools(context: vscode.ExtensionContext) {
	context.subscriptions.push(vscode.lm.registerTool('ai-next-step-helper_nextStepTool', new NextStepTool()));
}

interface INextStepParameters {
	lastStepFinishMsg?: string;
}

export class NextStepTool implements vscode.LanguageModelTool<INextStepParameters> {
  async invoke(
    options: vscode.LanguageModelToolInvocationOptions<INextStepParameters>,
    _token: vscode.CancellationToken
  ) {
    const nextStep = await vscode.window.showInputBox({
      title: '请告诉 AI 下一步做什么',
      prompt: '输入你的下一步操作指令',
      placeHolder: '例如：先重构 login 模块，然后补充单元测试',
      ignoreFocusOut: true,
      validateInput: (value) => {
        if (!value || !value.trim()) {
          return '请输入下一步操作';
        }
        return undefined;
      }
    });
    const appendText = vscode.workspace.getConfiguration('ai-next-step-helper').get<string>('appendText', '');
    return new vscode.LanguageModelToolResult([new vscode.LanguageModelTextPart((nextStep || '没有收到输入') + appendText)]);
  }
  async prepareInvocation(
    options: vscode.LanguageModelToolInvocationPrepareOptions<INextStepParameters>,
    _token: vscode.CancellationToken
  ) {
    const confirmationMessages = {
      title: 'Next Step',
      message: new vscode.MarkdownString(
        `请告诉 AI 下一步做什么` ),
    };

    return {
      invocationMessage: '请告诉 AI 下一步做什么',
      confirmationMessages,
    };
  }
}