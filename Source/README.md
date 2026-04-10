# AI Next Step Helper

一个给 AI 调用的 VS Code 插件命令：调用后弹出输入框，让用户输入“下一步操作”，并把结果返回给调用方。

现在也支持以 Model Context Protocol (MCP) tools 的方式接入 AI 工作流。

## MCP Tools

本扩展会在激活后动态发布一个 MCP Server：`AI Next Step Helper MCP`。

可用工具：

- `set_next_step`: 保存 next step 指令
- `get_last_next_step`: 读取上一次保存的 next step
- `build_continue_payload`: 生成可直接给 AI 续跑的 payload（包含 `callbackCommand`）
- `end_to_end_next_step`: 一次调用完成保存 next step 并返回续跑 payload

### MCP 调用示例（end_to_end_next_step）

请求参数示例：

```json
{
   "name": "end_to_end_next_step",
   "arguments": {
      "nextStep": "先完成登录模块重构，再补充单元测试",
      "source": "copilot-agent",
      "continueArgs": {
         "taskId": "abc-123"
      },
      "callbackCommand": "aiNextStepHelper.onAgentCompleted"
   }
}
```

返回内容（text 中的 JSON）示例：

```json
{
   "stored": {
      "ok": true,
      "nextStep": "先完成登录模块重构，再补充单元测试",
      "timestamp": "2026-03-23T03:20:00.000Z",
      "source": "copilot-agent"
   },
   "payload": {
      "nextStep": "先完成登录模块重构，再补充单元测试",
      "timestamp": "2026-03-23T03:20:00.000Z",
      "source": "ai-next-step-helper-mcp",
      "continueArgs": {
         "taskId": "abc-123"
      },
      "callbackCommand": "aiNextStepHelper.onAgentCompleted"
   }
}
```

提示：在 VS Code 的 Agent/MCP 工具列表中刷新后即可看到这些 tools。

## Command

- Command ID: `aiNextStepHelper.askNextStep`
- Title: `AI Next Step: Ask User`
- Command ID: `aiNextStepHelper.askNextStepAndContinue`
- Title: `AI Next Step: Ask and Continue`
- Command ID: `aiNextStepHelper.configureContinueCommand`
- Title: `AI Next Step: Configure Continue Command`
- Command ID: `aiNextStepHelper.debugReceiveNextStep`
- Title: `AI Next Step: Debug Receive Payload`
- Command ID: `aiNextStepHelper.continueWithCopilotAgent`
- Title: `AI Next Step: Continue with Copilot Agent`
- Command ID: `aiNextStepHelper.onAgentCompleted`
- Title: `AI Next Step: Agent Completed Callback`

## 行为

1. 弹出输入框询问用户下一步操作。
2. 用户输入并确认后：
   - 返回对象 `{ cancelled: false, nextStep, timestamp }`
   - 把输入保存到 `globalState`（key: `aiNextStepHelper.lastNextStep`）
   - 复制到系统剪贴板
3. 如果用户取消：
   - 返回对象 `{ cancelled: true, message }`

## 自动续跑（接入 AI Agent 工作流）

`aiNextStepHelper.askNextStepAndContinue` 会在拿到用户输入后，自动执行另一个命令（通常是你的 AI Agent 命令）。

推荐直接使用内置桥接命令 `aiNextStepHelper.continueWithCopilotAgent`，它会尝试打开 Copilot Chat 并带上 nextStep 指令。

如果你希望“AI 执行完成后自动调用本插件”，请让你的 AI 命令在结束时执行 `aiNextStepHelper.onAgentCompleted`。
该回调命令默认会再次弹出输入框，询问下一步操作（可通过设置 `aiNextStepHelper.autoAskAfterAgentCompleted` 控制）。

可配置方式：

1. 执行命令 `AI Next Step: Configure Continue Command`
2. 在 VS Code 设置里配置 `aiNextStepHelper.continueCommandId`
2. 或者在调用时通过参数传入 `continueCommand`

`aiNextStepHelper.debugReceiveNextStep` 作为可选调试命令保留，用于排查参数传递问题。

调用示例：

```ts
const result = await vscode.commands.executeCommand(
   'aiNextStepHelper.askNextStepAndContinue',
   {
      continueCommand: 'your.ai.agent.command',
      continueArgs: { taskId: 'abc-123' }
   }
);
```

自动执行时，插件会把如下 payload 传给目标命令：

```ts
{
   nextStep: string,
   timestamp: string,
   source: 'aiNextStepHelper.askNextStepAndContinue',
   continueArgs?: unknown,
   callbackCommand: 'aiNextStepHelper.onAgentCompleted'
}
```

## 端到端联调步骤

1. 按 F5 启动 Extension Development Host。
2. 执行命令 `AI Next Step: Configure Continue Command`，输入 `aiNextStepHelper.continueWithCopilotAgent`。
2. 在新窗口执行命令 `AI Next Step: Ask and Continue`。
3. 输入任意下一步操作并回车。
4. Copilot Chat 会被自动唤起，并带有可继续执行的提示词。
5. 如果你的环境不支持目标命令，插件会自动把提示词复制到剪贴板。

## 给 AI 的调用方式（示例）

```ts
const result = await vscode.commands.executeCommand('aiNextStepHelper.askNextStep');
if (result && !result.cancelled) {
  // result.nextStep 就是用户给 AI 的下一步指令
}
```

## 开发

```bash
npm install
npm run compile
```

按 F5 启动 Extension Development Host 进行调试。
