<div align="center">
  <img src="public/logo.png" width="144" height="144" alt="Terax" />
  <h1>Terax 中文版</h1>

  <p><strong>开源轻量级、终端优先的 AI 原生开发工作区 (ADE)</strong></p>
  <p>
    <a href="https://github.com/crynta/terax-ai">原项目</a>
    ·
    <a href="https://terax.app">官方网站</a>
    ·
    <a href="https://terax.app/docs">文档</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/版本-v1.0.1--cn-blue" alt="版本" />
    <img src="https://img.shields.io/badge/协议-Apache--2.0-green" alt="协议" />
    <img src="https://img.shields.io/badge/平台-Windows%20%7C%20Linux-lightgrey" alt="平台" />
  </p>
</div>

<p align="center">
  <a href="docs/readme/README.zh-CN.md">简体中文</a> |
  <a href="docs/readme/README.es.md">Español</a> |
  <a href="docs/readme/README.de.md">Deutsch</a> |
  <a href="docs/readme/README.fr.md">Français</a> |
  <a href="docs/readme/README.ja.md">日本語</a> |
  <a href="docs/readme/README.ko.md">한국어</a> |
  <a href="docs/readme/README.pt-BR.md">Português</a> |
  <a href="docs/readme/README.pl.md">Polski</a> |
  <a href="docs/readme/README.ru.md">Русский</a> |
  <a href="docs/readme/README.id.md">Bahasa Indonesia</a> |
  <a href="docs/readme/README.hi.md">हिन्दी</a>
</p>

---

> **声明**：本项目是 [Terax](https://github.com/crynta/terax-ai) 的中文汉化版本，原作者为 [Crynta](https://github.com/crynta)。本汉化版本遵循 Apache License 2.0 协议。

## 下载

前往 [Releases](https://github.com/JackalEthen/terax-ai-cn/releases/tag/v1.0.1-cn) 页面下载 `v1.0.1-cn`。

| 文件 | 说明 |
|------|------|
| `Terax_1.0.1-cn_x64-setup.exe` | Windows x64 安装包（NSIS，推荐） |
| `Terax_1.0.1-cn_x64_en-US.msi` | Windows x64 MSI 安装包 |
| `Terax_1.0.1-cn_amd64.AppImage` | Linux x86_64 AppImage |
| `Terax_1.0.1-cn_amd64.deb` | Linux Debian / Ubuntu 安装包 |
| `Terax-1.0.1-cn-1.x86_64.rpm` | Linux Fedora / RHEL 安装包 |

> 当前版本由 GitHub Actions 自动构建，提供 Windows x64 与 Linux x86_64 共 5 个安装包。

## 项目简介

Terax 是一款开源轻量级、终端优先的 AI 原生开发环境 (ADE)，基于 Tauri 2 + Rust 和 SolidJS 2.0 构建。它将原生 PTY 后端与 GPU 加速的块级终端相结合，集成了 AI 代理侧边面板（支持自带密钥或完全本地模型）、代码编辑器、文件资源管理器、源码管理（含 Git 图谱），以及网页预览面板。磁盘占用约 7-8 MB，无遥测，无需账号。

## 截图

<table>
  <tr>
    <td align="center"><img src="docs/terminal.png" alt="终端" /><br/><sub>块级 WebGL 终端，类编辑器的命令输入面板</sub></td>
    <td align="center"><img src="docs/themes.png" alt="主题与背景" /><br/><sub>自定义主题、预设和背景图片</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/web-preview.png" alt="网页预览" /><br/><sub>本地开发服务器网页预览</sub></td>
    <td align="center"><img src="docs/source-control.png" alt="源码管理" /><br/><sub>源码管理面板与 Git 历史图谱</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/ai-workflow.png" alt="AI 窗口" /><br/><sub>AI 代理工作流，支持代码编辑器中的编辑差异对比</sub></td>
  </tr>
</table>

## 功能特性

### 终端

- libghostty 块级终端，GPU 加速，类编辑器的命令输入体验
- 多标签，支持后台流式传输
- 通过 `portable-pty` 实现原生 PTY 后端（支持 zsh、bash、pwsh、fish、cmd）
- 分屏面板（水平与垂直）
- 内联搜索、链接检测、真彩色、屏幕阅读器可访问输出
- 从资源管理器或桌面拖入文件，自动转为 shell 安全引号路径
- Windows 下支持按标签设置工作区环境（本地或任意已安装的 WSL 发行版）
- 工作区（Spaces）跨启动恢复标签、工作目录与分屏布局

### 代码编辑器

- CodeMirror 6，支持所有主流语言（TS/JS、Rust、Python、Go、C/C++、Java、HTML/CSS、JSON、Markdown、Svelte 等）
- 内联 AI 自动补全，支持本地模型
- AI 编辑差异对比，可逐块接受或拒绝
- 可选的语言服务器 (LSP)：诊断、跳转、补全、格式化，支持自定义服务器
- Markdown 渲染预览，以及图片、视频、音频、PDF 查看
- Vim 模式
- 内置多款编辑器主题：Kanagawa、Catppuccin、Rosé Pine、Everforest、Dracula、Solarized、Nord、Tokyo Night、GitHub、Xcode

### 源码管理

- 暂存/取消暂存代码块，提交（Cmd+Enter / Ctrl+Enter），推送时感知上游
- 分支显示，包括分离 HEAD 状态
- Git 历史面板，带真实提交图谱（合并和分支的车道渲染）
- 提交搜索与筛选，点击跳转到远程提交页面
- Git 差异支持预览标签页

### 文件资源管理器

- Catppuccin 图标主题
- 模糊搜索、键盘导航、内联重命名、上下文操作
- 磁盘文件变化时实时刷新
- 可将文件和选区直接附加到 AI 侧边面板

### 网页预览

- 自动检测本地开发服务器并在预览标签中打开
- 通过原生子 WebView 预览外部 URL

### 主题与自定义

- 在应用内创建自定义主题，在预设与你的主题之间切换
- 创建并分享主题，或从社区导入
- 背景图片，支持透明度与模糊调节
- 编辑器主题与应用主题独立设置
- 终端字体（字族/字重/字号）、光标样式、渲染后端可自定义

### AI（自带密钥）

- **支持的提供商：** OpenAI、Anthropic、Google (Gemini)、Groq、xAI (Grok)、Cerebras、OpenRouter、DeepSeek、Mistral，以及任意 OpenAI 兼容接口
- **本地/离线：** LM Studio、MLX、Ollama
- **代理工作流：** 计划、子代理、通过 `TERAX.md` 实现项目记忆、文件读写/编辑/批量编辑/grep/glob、带审批门控的 bash、后台进程
- **编码代理编排：** 在终端中启动 Claude Code，查看其输出并通过审批门控工具派发后续任务
- **Composer：** 通过 `#handle` 使用代码片段，通过 `@path` 引用文件，斜杠命令，语音输入，从资源管理器或选区附加到代理
- **自定义代理：** 可自定义系统提示词和工具子集
- **计划模式：** 多步骤工作，先生成计划再确认执行
- **分屏代理：** 支持在分割窗格中直接启动编码代理，运行状态显示在标签页上

### 语言与本地化

- 内置中文/English 双语界面，设置 → 通用中可切换
- 界面语言跟随系统自动选择，可手动覆盖

### 品质

- 轻量快速（Windows 安装包约 11 MB）
- API 密钥存储在系统密钥链中
- 无遥测，无需账号

## 安装

前往 [Releases](https://github.com/JackalEthen/terax-ai-cn/releases) 页面下载对应文件。

| 版本 | 说明 |
|------|------|
| **v1.0.1-cn**（当前） | 基于上游 v1.0.1，提供 Windows x64 安装版和便携版 |
| 历史 | 见 [Releases](https://github.com/JackalEthen/terax-ai-cn/releases) |

### Windows 安装

1. 运行 `Terax_1.0.1-cn_x64-setup.exe` 或 `Terax_1.0.1-cn_x64_en-US.msi`，按向导完成安装。
2. 需要 Microsoft Edge WebView2 Runtime（Windows 11 通常已自带）。

### Linux 安装

- **Debian / Ubuntu**：`sudo apt install ./Terax_1.0.1-cn_amd64.deb`
- **Fedora / RHEL**：`sudo dnf install ./Terax-1.0.1-cn-1.x86_64.rpm`
- **AppImage**：`chmod +x Terax_1.0.1-cn_amd64.AppImage` 后直接运行；若系统无 FUSE，可尝试 `./Terax_1.0.1-cn_amd64.AppImage --appimage-extract-and-run`。AppImage 已移除内置 `libwayland-*`，会优先使用系统库。

**注意事项**

- 本版本未进行代码签名，Windows 首次运行可能出现“Windows 已保护你的电脑”，点击**更多信息** → **仍要运行**。
- 若安装器提示 `Error writing temporary file`，请确认 `%TEMP%` / `%TMP%` 指向可写目录。
- 当前不包含自动更新签名产物（`latest.json`），后续版本请手动从 Releases 下载。
- 默认 Shell 检测顺序：`pwsh.exe` (PowerShell 7+) → `powershell.exe` (Windows PowerShell 5.1) → `cmd.exe`。
- WSL 是一等公民的工作区环境，而非包装的子进程。

## 配置 AI

1. 打开 **设置 → AI**。
2. 选择提供商并粘贴你的 API 密钥。对于本地推理，将 Terax 指向你的 LM Studio、MLX 或 Ollama 端点。
3. 密钥通过 `keyring` 写入系统密钥链——它们永远不会接触磁盘或 `localStorage`。

## 从源码构建

**前置要求**
- Rust（stable）— https://rustup.rs
- Node 22+ 和 [pnpm](https://pnpm.io)
- 平台特定的 Tauri 前置要求 — https://tauri.app/start/prerequisites/

**运行**
```bash
pnpm install
pnpm tauri dev          # 开发模式
pnpm tauri build        # 生产打包
```

**检查**
```bash
pnpm lint
pnpm check-types
pnpm test
cd src-tauri && cargo clippy --all-targets --locked -- -D warnings   # Rust 检查（与 CI 一致）
cd src-tauri && cargo nextest run --locked                           # 或：cargo test --locked
```

## 技术栈

Tauri 2 · Rust · `portable-pty` · libghostty · SolidJS 2.0 · TypeScript · Vite · CodeMirror 6 · Vercel AI SDK v6 · Tailwind v4 · shadcn/ui · Zustand

## 贡献

欢迎 Issue 和 PR！请随时提交问题、建议功能或拉取请求。详见 [CONTRIBUTING.md](CONTRIBUTING.md) 和[架构文档](docs/README.md)。

## 许可证

本项目基于 Apache License 2.0 许可证。详见 [LICENSE](LICENSE)。

## 代码签名

本汉化版本的构建**未进行代码签名**（无签名密钥），Windows 首次运行时按上方提示操作即可。上游项目使用 [SignPath.io](https://signpath.io) 签名，详情见[原项目](https://github.com/crynta/terax-ai)。

## 致谢

- 原项目：[terax-ai](https://github.com/crynta/terax-ai)
- 原作者：[Crynta](https://github.com/crynta)
- 本仓库维护者：[JackalEthen](https://github.com/JackalEthen)
