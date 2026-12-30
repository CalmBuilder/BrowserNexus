# BrowserNexus 智能填单助手 · 0.1.1

BrowserNexus 是面向 Chrome 和 Edge 的智能填单助手。你提供材料，助手在侧栏列出拟填的字段和原值，等你确认后填写并核对结果。

建议使用独立浏览器配置和模拟表单。网页内容、任务材料、附件和工具结果可能发给所选模型，详见 [隐私说明](PRIVACY.md)。

## 安装与试用

1. 从源码安装时，按照下方“本地开发”步骤构建，使用 `dist/` 目录。已有 `BrowserNexus-0.1.1.zip` 时，可直接解压并保留目录。打开 `chrome://extensions/` 或 `edge://extensions/`，开启开发者模式，选择“加载已解压的扩展程序”，指向直接包含 `manifest.json` 的目录。
2. 在欢迎页或设置的“提供商”中选择 DeepSeek、Qwen · 通义千问或 OpenAI-compatible。按服务商授权填写基础地址、密钥和模型 ID。千问预设使用国内公共地址，工作空间或其他地域应先改地址。兼容服务使用 Chat Completions。保存后测试工具调用，在侧栏新会话中选中测试过的模型。
3. 从 [macOS 演示页面验收分支](https://github.com/CalmBuilder/BrowserNexus/tree/verify/macos-demo) 下载独立的 [模拟表单包](https://github.com/CalmBuilder/BrowserNexus/raw/256782fa7d1908ae26a64187ad6099ce39588f0e/BrowserNexus-demo-macOS.zip)，解压后在 `demo-kit` 中用 Node.js 24 执行 `node serve.mjs`。此命令也适用于 Windows 和 Linux。在同一台电脑上打开 `http://127.0.0.1:18765/`。每轮打开干净表单和新会话，在普通网页点扩展图标。若 Alt+Shift+N 与浏览器快捷键冲突，可以重新绑定。
4. 保持 Ask（询问），移除站点自动允许。选择智能填单快捷入口或输入 /fill，补充本轮材料后发送。核对预览里的新旧值、缺失项和范围。遇到冲突先澄清，确认无误后点击“确认填写”。点“修改内容”可以输入调整要求，发送后请重新核对。没有按钮时可手动回复“确认填写”。
5. 对照页面逐项复核，不执行保存或提交。停止任务后关闭网页，在终端按 Ctrl+C 停止演示服务，清除演示密钥和临时配置。

确认流程依赖模型遵守指令。Ask 只拦截识别出的部分动作，普通输入也可能触发网页自动保存。仅在获准的无副作用页面演示。不要提供真实敏感数据。

## 本地开发

Node 24，pnpm 10.34.7。用 `corepack pnpm` 代替版本不一致的全局 pnpm。

```sh
pnpm install --frozen-lockfile
pnpm exec prettier --check .
pnpm lint
pnpm type-check
pnpm test
pnpm build
pnpm zip
```

WXT 生成 dist/ 与 dist-zip/。生产构建排除开发测试面板和自动化检查。开发时使用 pnpm dev。安装 Chrome for Testing 后用 pnpm autorun permission-warnings,welcome,languages,keyboard-a11y,panel-fill 做浏览器检查。测试浏览器始终使用 --use-mock-keychain。

- entrypoints/ 和 src/extension/ 负责 MV3 入口、按标签页运行、权限和消息。
- src/side-panel/、src/options/ 和 src/ui/ 负责交互、设置和三套语言资源。
- src/agent/ 的单一智能体通过 src/llm/ 调模型，经 src/browser-control/ 快照和操作网页。src/store/ 保存本机状态。
- pros/nanobrowser/ 仅用于跟踪上游。docs/、temp.txt 和 release/ 属于本地资料或产物，均已忽略。
