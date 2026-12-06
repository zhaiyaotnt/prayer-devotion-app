# Codex project instructions

Read `DESIGN.md`, `PRODUCT_CONTEXT.md`, `chapters/CHAPTER_06.md` and `PROFILE_EXAMPLES.md` before implementing. The design and context are the current product decisions; the chapter and profiles are seed content, not verified quotations.

## 应用定位与当前实现

「昼夜思想」是中文优先、个人数据留在设备上的读经与祷告 PWA。它帮助用户从阅读中学习灵修方法，按方法操练并留下笔记；每日祷告清单是可独立使用的另一项日常操练，不是灵修流程中的必做步骤。

- **今日｜资源｜方法｜笔记**：「今日」可开始或继续灵修，也可直接祷告。「资源」提供凯勒《祷告》的章节伴读；「方法」提供路德四重默想、奥古斯丁祷告原则、自由灵修等入口。阅读 → 选择方法和经文 → 操练 → 本地保存与回顾的主流程已实现，支持草稿续写、JSON 备份恢复及 Markdown 导出。
- **笔记 → 灵修笔记／祷告清单**：前者回顾和筛选灵修记录；后者先显示当天可勾选的单列清单（当天 → 近期 → 长期），再提供添加表单和「管理全部祷告事项」入口。当天事项只出现在指定日期，近期和长期事项在有效期内自动列入。
- **实际技术栈**：Vite 6 + TypeScript 5，原生 DOM 与 CSS，无前端框架或后端。章节来自 `chapters/` 下的 Markdown，方法配置在 `src/profiles.ts`，经文来自本地 JSON。个人数据使用浏览器原生 IndexedDB（非 Dexie）；Web App Manifest 与 Service Worker 支持安装及离线缓存。`npm test` 运行 Node 内置测试，`npm run build` 先检查类型再打包为可静态托管的 `dist/`。
- **交付边界**：当前本地实现不等同于线上已发布版本。发布前仍需核对内容与再分发许可，并在真机验证 iOS 安装、离线及数据持久性；逐次验证与部署记录见 `HANDOFF.md`。

## Implementation guidelines

Inspect the existing repository before choosing implementation details; avoid unnecessary dependencies and premature abstractions. Keep content configurable and personal data local. Never send notes to servers, analytics or AI. Do not invent scripture text, source quotations or licensing claims. Document unresolved content/licensing issues and test on mobile and desktop, including iOS installed PWA when available.

Service worker updates: the app shell is served cache-first, so an installed PWA only picks up a new version when `sw.js` itself changes. The build stamps the current commit into `dist/sw.js` (`scripts/stamp-sw.mjs`, run as the last step of `npm run build`); never bypass the build script, and never hand-edit the version token in `public/sw.js`.

## Content integrity

- Do not write invented prayers, sample responses, source quotations, or auxiliary questions into the app or chapter profiles. Keep only source-grounded content; label any app-authored guidance as editorial prompts, not historical quotations.
- Scripture text must come from the bundled, source-documented translation data or be supplied by the user. Preserve the translation wording.
- Luther's fourfold meditation and Lord's Prayer guidance should appear together on one page, without step tabs. Keep method descriptions and source text comfortably readable on mobile and desktop.
- At the end of every task or work session, update `HANDOFF.md` so it states the project's latest status, completed changes, verification, and next actions; keep the newest status at the top.
- For visual checks, inspect whether a Vite preview is already running before starting one. Use the project Node 26 arm64 runtime documented in `README.md`; an `EPERM` while binding localhost is an execution-environment restriction for that command, not proof that the app or preview workflow is broken. Try an unused port (recent sessions used `5179`) and the available approved preview/terminal route before reporting a blocker. Record the command, URL, and which desktop/mobile checks actually passed in `HANDOFF.md`; building successfully is not a substitute for visual verification.
