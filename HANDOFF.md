# Latest handoff — 2026-12-18 · 经文背诵更新合并与发布

- 完成本轮经文背诵 UI 对齐与导航修正，覆盖今日任务、待背诵、复习计划、归档与首页快捷入口；没有修改调度算法、数据模型或同步行为。
- 合并提交 `63ee63e` 已推送至 `origin/main`。Node 26.13.1 arm64 下 `npm test` 70/70、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 约 1.22 MB，超过 Vite 500 kB 提醒阈值。
- Firebase Hosting 项目 `devotional-517204` 已发布 24 个 `dist/` 静态文件至 https://devotional-517204.web.app/。线上首页返回 HTTP 200，Service Worker 标记为 `git-63ee63e-f3eee558b000`。未部署 Firestore 规则或用户数据。
- 工作区仍有 `.firebase/`、设计图、生成图和 `sync-check/` 未跟踪文件，均未纳入提交或发布。未检查 iOS 安装态。

# Latest handoff — 2026-12-18 · 首页背诵状态文字右对齐

- 修正首页「经文背诵」入口网格被通用 flex 样式覆盖的问题。状态小字现在填充标题与箭头之间的区域并右对齐，箭头保持最右，和其他首页入口的说明文字一致。
- 本地预览已确认状态小字靠右，`npm run build` 和 `git diff --check` 通过。仅改样式，未提交、推送或部署。

# Latest handoff — 2026-12-18 · 背诵导航统一与待背诵子页

- 首页「待背诵」「复习计划」「归档经文」现在是同一白色圆角容器内的三个等高导航行，统一图标尺寸、文本/数量位置与右箭头。首页背诵快捷入口采用单行网格，图标、主标题、副标题、箭头对齐。
- 移除待背诵列表的首页内联展开，新增待背诵独立子页，保留原经文详情和开始背诵操作。每月重温入口从首页移至归档页，并继续导航到原独立月度重温页。
- 未改练习、排期、归档或同步逻辑。Node 26.13.1 arm64 下 `npm test` 70/70、`npm run build`、`git diff --check` 通过。复用 `http://127.0.0.1:5181/` 检查 545×710 CSS px 移动视口内首页、待背诵页、归档页和月度重温入口。未提交、推送或部署。

# Latest handoff — 2026-12-18 · 首页背诵入口字号对齐

- 将首页「经文背诵」标题与「从经文开始」设为相同的无衬线字体、16px/600；副标题对齐为13.33px/400并右对齐。仅修改样式。
- 在本地预览比较两种入口的浏览器计算样式，字体、字号、字重和对齐一致。`npm run build` 与 `git diff --check` 通过。未提交、推送或部署。

# Latest handoff — 2026-12-18 · 经文背诵视觉样式修整

- 首页经文背诵入口标题恢复应用无衬线字形与常规字级；经文背诵页标题保留衬线字形，列表、分组标题、状态、按钮与元数据统一使用应用无衬线字体。隐藏冗余「个人操练」眉题。
- 待背诵行取消额外缩进；复习计划和归档收进同一白色圆角导航容器并用细分隔线区分。保留淡紫今日任务卡作为首要视觉焦点，次级入口图标使用低对比底色，收敛按钮描边和箭头。
- 仅调整记忆模块呈现标记/样式，没有改变功能、导航目标、状态、数据或调度。Node 26.13.1 arm64 下 `npm test` 70/70、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 在现有本地预览 `http://127.0.0.1:5181/` 的 545×710 CSS px（DPR 2）移动视口检查背诵首页与详情页，确认卡片边界、字体层级、行对齐和详情页经文阅读；没有可用的独立视口模拟控制，未检查 iOS 已安装 PWA。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-18 · 背诵首页改为今日任务视图

- 首页每日任务区分别列出今日未完成复习与今日已完成复习；提交任一评分后，经文按当天 scheduled review 记录从待复习移入已完成列表。未来日期项目不再显示在首页活跃列表。
- 原活跃列表改为「复习计划」导航行，显示活跃容量与最近复习日期；新增计划子页，沿用共享状态与动作 helper 展示所有活跃经文、未来复习日期、自由练习和管理菜单。待背诵、归档、每月重温保持原导航入口。
- 新增今日完成列表数据 helper 测试，确认已掌握归档仍列入、暂停/超时归档和自由练习不计入。未改调度、归档或同步行为。Node 26.13.1 arm64 下 `npm test` 70/70、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 复用 `http://127.0.0.1:5181/` 检查首页与复习计划页。检查仅浏览，没有触发状态写入。未提交、推送或部署。

# Latest handoff — 2026-12-18 · 今日完成数排除暂不背诵经文

- 今日完成数和个人完成标记基于当天 scheduled review 记录，并限定为仍进行中的经文或已掌握归档经文。「暂不背诵」及超时归档不计数、不显示完成标记；已掌握归档的今日复习仍计入。今日已完成数按经文 ID 去重，评分不影响计数，自由练习不计入。
- 本地数据中发现“约珥书 2:13”属于暂不背诵归档。更新后首页摘要从 2 段变为 1 段，罗马书仍显示今日已完成并留在进行中，因为复习周期尚未完成、下一次复习在明日。调度算法、数据结构与同步未改。
- Node 26.13.1 arm64 下 `npm test` 69/69、`npm run build`、`git diff --check` 通过。复用 `http://127.0.0.1:5181/` 检查背诵主页和详情页移动布局，浏览未触发状态写入。构建保留主 JS chunk 超过 500 kB 的提醒。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-18 · 经文背诵最终规格核对

- 按最终规格将活跃未到期项按钮/练习页标题恢复为「自由练习」；首页日任务剩余文案为「今日有 N 段待复习」，完成态只显示「今日任务已完成」，无任务且无完成记录显示「今日暂无待复习」，批量入口为「复习」。
- 新增全状态、到期/未到期及归档原因/容量下主动作组合测试。未改调度算法、五段上限、自动归档、历史、来源、数据库或云同步。Node 26.13.1 arm64 下 `npm test` 68/68、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 未提交、推送或部署。

# Latest handoff — 2026-12-18 · 背诵动作文案精简

# Latest handoff — 2026-12-18 · 背诵状态与动作语义统一

- 在 `src/memory.ts` 新增共享 `memoryPresentation`，集中按经文项和当前上下文计算四种展示状态、主要动作、管理动作、复习标签与练习标题。首页入口、背诵概览、归档列表、详情页和练习页均使用它。UI 不再显示「巩固中」或活跃项「重新开始」；暂停状态改为「暂不背诵」。
- 活跃到期项执行「复习」并明确启动 scheduled 会话，未到期项使用自由练习；每月重温从显式 practice kind 驱动。名额满时，归档经文主操作会准确加入待背诵池，已在待背诵池且无名额时「开始背诵」保持禁用并说明原因。已提交的 scheduled review 不论 grade 均计入今日任务；完成横幅使用「今日任务已完成」，无任务且未完成显示「今日暂无待复习」。
- 月度重温在已选集合全部完成后显示「本月重温已完成」，仍可自愿重温且写为自由练习，不生成月度必做项。未改数据库结构、阶段间隔、归档原因或数据迁移。经文来源和复习历史仍随状态转换保留。
- 新增状态、主要动作、容量边界、管理动作、超时归档、显式练习类型、每日及月度完成状态测试。Node 26.13.1 arm64 下 `npm test` 67/67、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 复用 `http://127.0.0.1:5181/` 检查移动视口的背诵首页、待背诵操作和归档详情；浏览检查未触发任何状态修改。未检查桌面或 iOS 安装态。
- 本次未提交、推送或部署。此前跨设备冲突协调、Firestore Emulator 和真实账号同步验证仍待完成。

# Latest handoff — 2026-12-18 · 经文背诵信息架构与归档导航

- 修正自由重温页「返回」按钮事件名，点击后返回背诵主页。主页「我的背诵」改为「进行中」，进行中与待背诵分节显示；待背诵项目仅显示经文引用和开始按钮，点击组标题可折叠，空列表是静态紧凑行。
- 归档经文与每月重温现在各自导航到背诵 Tab 内的子页。归档页提供全部、已掌握、暂时搁置筛选和经文搜索；暂停类归档项目状态显示「已归档」，操作菜单使用「归档」。每月重温页保留当前月份固定选择，并提供独立开始按钮。完成今日任务后横幅简化为单行状态，不再提示开始新经文。
- 复习调度、归档数据类型、删除确认和已有管理操作逻辑未改。Node 26.13.1 arm64 下 `npm test` 57/57、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 复用本地预览 `http://127.0.0.1:5181/` 检查主页、归档过滤、每月重温空状态、归档经文子页、自由重温及返回导航。测试仅浏览既有资料，未开始背诵、归档或删除；仅检查移动视口，未检查桌面或 iOS 安装态。
- 本次未提交、推送或部署。跨设备冲突协调、Firestore Emulator 和真实账号同步验证仍待完成。

# Latest handoff — 2026-12-18 · 首页背诵入口与经文详情精简

- 首页「今日灵修」加入经文背诵入口，根据到期段数或活跃段数显示简短状态。背诵列表的三点菜单现在展开详情、暂时搁置、标记已掌握和删除等明确操作。
- 经文详情页移除大卡片外框并去掉重复经文标题，标题下显示状态和相对复习日期；保留原有经文阅读样式，正文下方提供单一整行主要练习按钮。来源改为紧凑行，复习记录默认显示最近三次并可展开。管理动作移至右上菜单，保留删除确认、来源回跳和原有调度行为。
- Node 26.13.1 arm64 下 `npm test` 57/57、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 复用已有本地预览 `http://127.0.0.1:5181/` 检查首页、背诵列表、列表菜单与详情页窄屏布局；菜单打开后未触发任何状态修改。仅检查了移动视口，本轮没有桌面视口或 iOS 安装态验证。
- 本次未提交、推送或部署。此前记录的跨设备冲突协调、Firestore Emulator 和真实账号同步验证仍待完成。

# Latest handoff — 2026-12-18 · 经文背诵页面视觉精简

- 按参考图调整经文背诵主页层级，今日任务改为柔和强调底色，完成态更紧凑；「我的背诵」标题移至列表外，活跃项目采用细分隔线、状态标签与相对复习日期。待背诵、归档和每月重温改为紧凑导航行，空待背诵列表只显示数量。原有按钮、数据、状态与复习调度逻辑保持不变。
- Node 26.13.1 arm64 下 `npm test` 57/57、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 500 kB。
- 复用本地 Vite 预览 `http://127.0.0.1:5181/`（已有服务，5179/5180 被占用）。已检查桌面与 390×844 手机窄屏，首页内容宽度无溢出，低项目数页面约 419px 高，可舒适放在移动屏幕底部导航上方。没有触发复习、归档或其他数据写入。未进行 iOS 已安装 PWA 检查。
- 本次未提交、推送或部署。后续仍需完成前一条记录中的跨设备冲突协调、Firestore Emulator 和真实账号同步验证，以及 iOS 安装态验证。

# Latest handoff — 2026-12-18 · 经文背诵 V1 首轮实现

- 已在 `codex/devotional-memory-v1` 实现经文背诵 Tab 与基础闭环。包括待背诵池、5 段活跃上限、阅读/提示/背诵模式、评价调度、30/60 天自动搁置、已掌握/暂时搁置归档、恢复或重新开始、单项详情和复习历史、每月重温固定选择、来源摘要及灵修笔记/每日灵修回跳。可从独立经文选择页、本次灵修经文和每日灵修引用加入清单；阅读入口支持逐节选择并将非连续选择拆成独立范围；不复制个人笔记正文。
- 新增 `src/memory.ts` 作为纯函数调度与类型模块，新增 IndexedDB `memoryItems` / `memoryReviews` stores；本地库从 v1 升至 v2，账号库从 v2 升至 v3。账号数据沿用 outbox 与 UID 下 Firestore 子集合，新增 `memoryMonthlySelection` 账号设置及安全规则。JSON 备份增补经文、复习记录和每月选择，旧备份继续可导入；访客数据仅通过现有明确导入流程复制。
- 经文选择器已支持首次选定起始经节后将结束范围设为相同经节，调整后保持结束不早于起始。引用去重键包含 CUVS 译本和规范化书卷名、章、节。
- 验证使用 README 指定的 Node 26.13.1 arm64。`npm test` 57/57 通过，`npm run build` 与 `git diff --check` 通过。构建仍显示 Vite 主 JS chunk 超过 500 kB 的提醒。视觉检查时复用已运行预览，在 CUA 浏览器打开 `http://127.0.0.1:5179/`；桌面多选面板和 390×844 窄屏经文选择器通过，罗马书 8:28 的结束经节默认同步正确；打开引用多选面板后取消，没有保存测试经文。未执行 iOS 安装态验证。
- 尚未完成的规格项包括跨设备对同一调度事件的确定性冲突裁决与离线分叉/删除并发测试、Firestore 规则 Emulator 验证（本机没有 `firebase` CLI）、来源回跳的真实点击验收，以及多设备真实账号同步验证。当前 Firestore 规则已限制 UID、记录 ID 和关键枚举字段，但 Emulator/生产账号测试前不要把当前实现视作完整同步验收。
- 没有提交、推送或部署。下一步应先补调度事件冲突协调和并发测试，再完成来源回跳验收，接着运行 Firestore Emulator 与在线/离线双端验证，最后在 iOS 已安装 PWA 上复测存储、缓存更新和窄屏交互。

# Latest handoff — 2026-12-16 · 经文方法下拉菜单按分类分组

- 经文优先准备页的兼容方法下拉菜单按「方法」Tab 顺序显示 optgroup：综合灵修、祷告操练、内心预备与省察、自由灵修。每组仅列出兼容当前经文的方法；凯勒的多个方案保留为组内独立选项。
- 新增分组行为回归断言。Node 26.13.1 arm64 下 `npm test` 50/50、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 Vite 500 kB 提醒阈值。
- 本地 `http://127.0.0.1:5180/` 手机视口实查下拉菜单，分类标签、方法顺序及兼容筛选正常。没有开始操练或修改本地草稿/偏好。
- 应用提交 `9baf894` 已推送到 `origin/main`。Firebase Hosting 项目 `devotional-517204` 发布成功，共 24 个静态文件；线上 `https://devotional-517204.web.app/`、`/data/daily_light_index.json` 均返回 HTTP 200。线上 Service Worker 标记为 `git-9baf894-8946faeb501e`，HTML 引用本次构建的 JS/CSS。

# Latest handoff — 2026-12-16 · 经文优先方法选择区简化

- 经文准备页的方法区现直接显示下拉框，移除「选择灵修方法」标题、「兼容此经文的方法」字段说明及成功状态下方的引导语。方法简介和多方案预设仍在选择后显示；无效或不兼容经文时保留必要提示。
- Node 26.13.1 arm64 下 `npm test` 49/49、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 Vite 500 kB 提醒阈值。
- 本地 `http://127.0.0.1:5180/` 手机视口确认经文正文下方只显示方法下拉框和开始按钮，没有说明文字；未开始操练，也未更改偏好或草稿。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-16 · 经文优先 Session 收起选择控件

- 从经文优先页面开始的 Session 现在直接显示「本次经文」和和合本正文，来源单选、范围选择器及通用提示默认收起。用户可通过「更换经文」展开原选择控件，或返回准备页继续修改经文和方法；重新打开已保存 Session 时保留完整原有选择界面。其他入口不变。
- 新增控件呈现与返回状态的回归断言。Node 26.13.1 arm64 下 `npm test` 49/49、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 超过 Vite 500 kB 提醒阈值。
- 本次没有在浏览器中启动额外操练 Session，以免在现有本地资料中生成测试草稿；尚未对这条精简态 Session 页面做实机视觉检查。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-16 · 首页三条灵修入口与未完成提示

- 「今日灵修」区域现在提供默认每日灵修资源、「从经文开始」、「从方法开始」和祷告清单。方法优先路径沿用现有方法库；经文优先页面先选本地和合本经文范围，再显示正文预览、兼容方法及简介。常用方法兼容时会预选，包含多个方案的方法按兼容结果列出方案。只有按下「开始操练」才创建并保存 Session，经文与范围直接写入操练，临时自选经文不会改动默认资源。
- 首页原独立继续行已移除。仅当今天存在草稿时，「今日灵修」标题旁显示「继续未完成 (N)」；单项直达，多项进入当天列表。草稿按本地创建日期计算，其他日期仍可从笔记访问。
- Node 26.13.1 arm64 下 `npm test` 48/48、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 约 1.17 MB，超过 Vite 500 kB 提醒阈值。
- 本地 `http://127.0.0.1:5180/` 检查 390×844 手机和 1440×1000 桌面布局。手机经文准备页可见书卷/章节/经节选择器，正文可折叠，方法说明和开始按钮不被底部导航遮挡；桌面首页入口和布局正常。测试中选择创世记 1:1 和路德四重默想法后确认兼容方法、说明及正文显示，再离开页面，没有新增草稿或更改偏好。浏览器原已有当天一项草稿，未触碰。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-16 · 本地规格文档整理

- `devotional-ui-methods-implementation.md` 与 `devotional-v2-implementation-spec.md` 已移至 `docs/`，并在 `.gitignore` 中按路径忽略；整个 `docs/` 目录仍可正常纳入版本控制。这两份本地规格不会推送。
- 已用 `git check-ignore -v` 确认两份规格均被指定规则忽略。仅整理文档，没有改动应用代码，未重跑 build/tests。
- 本地文件整理尚未提交。此前应用代码已于 `1cbfa28` 部署至 Firebase Hosting，部署记录提交为 `e6ed36c`。

# Latest handoff — 2026-12-16 · 移除默认按钮并发布

- 每日灵修资源详情页不再显示「设为默认／取消默认」控件；资源列表卡片仍可管理默认资源与早晚时段。日期选择器下方间距收至 10px，接续经文引用时没有留下操作按钮的空位。
- Node 26.13.1 arm64 下 `npm test` 47/47、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 约 1.17 MB，超过 Vite 500 kB 提醒阈值。
- 本地 `http://127.0.0.1:5180/` 在 390px 手机视口检查 New Morning Mercies 详情，未显示默认按钮，日期至经文引用间距约 16px。测试保留了资源卡片设置入口。
- 应用更改提交 `1cbfa28` 已推送至 `origin/main`。Firebase Hosting 项目 `devotional-517204` 发布成功，共 24 个静态文件，线上 `https://devotional-517204.web.app/` 返回 HTTP 200。线上 HTML 引用本次构建的 JS/CSS，线上及本地 Service Worker 版本均为 `git-1cbfa28-cc2063af3e0d`。
- 部署后只更新了此交接记录，应用代码与已发布构建一致。

# Latest handoff — 2026-12-16 · 首页祷告入口与足迹图例间距

- 首页「今日灵修」卡片内收紧最后一项「祷告清单」与卡片底边的间距；足迹图例与上分隔线增加 8px 顶部间距。「事项祷告」标签简化为「祷告」，对应的两种祷告记录圆点保留。
- Node 26.13.1 arm64 下 `npm test` 47/47、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 约 1.17 MB，超过 Vite 500 kB 提醒阈值。
- 本地 `http://127.0.0.1:5180/` 检查 390px 手机全页和 1280px 桌面视口。手机卡片末项离底边约 17px，足迹图例离分隔线约 8px；页面无横向溢出。桌面视口无横向溢出。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-16 · 每日灵修资源默认控件收紧

- 资源卡片取消重复的「默认」长条提示。默认设置控件移至书名同一行，按钮字号为桌面 12px、手机 12px；普通书籍显示「设默认／默认✓」，双时段书籍保留清晨与夜间的分别设置。点击卡片仍可打开详情，设置按钮独立响应。
- Node 26.13.1 arm64 下 `npm test` 47/47、`npm run build`、`git diff --check` 通过。构建继续提示主 JS chunk 约 1.17 MB，超过 Vite 500 kB 提醒阈值。
- 本地 `http://127.0.0.1:5180/` 检查 390px 手机及 1280px 桌面视口。手机截图中双时段书名按剩余宽度换行，按钮无重叠；桌面卡片标题与按钮同行，页面无横向溢出。未改变现有默认资源偏好。
- 本次未提交、推送或部署。

# Latest handoff — 2026-12-16 · 凯勒每日灵修整组设为常用

- 凯勒每日灵修现在以一个方法组作为常用对象，`commonMethodId` 保留组 ID，`commonPresetId` 表示首页快捷开始时的优先方案。方法卡和详情页只有一个整组设置入口；选择预设只更新优先方案，不会变成另一种常用方法。各方案仍能独立开始，临时选择不会改写默认方案。收藏仍独立。
- Preset 名称改为「入门」「晨祷」「晚祷」，去掉原标题中的预计分钟数。方法说明同步移除“所标时间供参考”。旧 Session 的历史标题和快照不改写。
- Node 26.13.1 arm64 下 `npm test` 47/47、`npm run build`、`git diff --check` 通过。主 JS chunk 约 1.17 MB，Vite 仍提示超过 500 kB。
- 本地 Vite `http://127.0.0.1:5180/` 验证卡片统一方案选择入口、选择方案后的常用标记、取消与详情页整组设置，以及每个方案独立开始按钮。窄屏检查标题和控件不重叠，1280px 桌面视口无横向溢出。测试没有更改现有常用设置；预览留在凯勒详情页。
- 本次尚未提交、推送或部署。线上版本不包含本次常用组别和方案名称调整。

# Latest handoff — 2026-12-16 · 默认灵修资源与常用方法

- 首页每日灵修改为可选的单一默认资源卡片、开始灵修操练及祷告清单三个入口。没有默认资源时仅显示「选择灵修资源」。资源卡片和详情页可设置或取消默认资源，双时段书籍可指定时段；资源选择页仍保留所有书籍供浏览。旧版 `dailyHomeShelf` 偏好继续读取、备份及同步，不会自动挑选其中一本或删除旧记录。
- 方法库卡片和详情页可设置或取消一个常用方法。凯勒等多 Preset 方法保存所选方案，收藏仍独立。方法选择不会改写常用设置。首页仅在默认资源当日经文与常用方法兼容时提供一键开始。固定经文保持原有预填，必需和推荐经文可自动使用兼容的默认经文，可选经文继续通过来源选择器作为快捷来源；每日短文详情使用当前日期、时段和经文，不会被默认资源覆盖。
- 新增偏好校验、单一默认替换、Preset 校验、备份合并和经文自动预填规则测试。Node 26.13.1 arm64 下 `npm test` 45/45、`npm run build`、`git diff --check` 通过。构建仍提示主 JS chunk 大于 500 kB。
- 本地预览 `http://127.0.0.1:5180/` 检查首页无默认资源状态、资源列表的单时段/双时段默认按钮、方法库常用按钮，并实际验证设置 New Morning Mercies 与路德方法后首页一键进入 Session，加载 12 月 16 日的但以理书经文。测试期间的默认设置已清除，临时草稿已删除。窄屏检查首页主要入口、足迹日历和底部导航；1280px 桌面视口检查首页及页面无横向溢出。浏览器恢复原始窄屏并留在首页。
- Firestore 规则和云端设置同步代码已部署。提交 `33c42c7` 已推送至 `origin/main`。Firebase Hosting 项目 `devotional-517204` 已发布 24 个文件至 `https://devotional-517204.web.app`，Firestore 规则已成功编译并发布；线上首页、`sw.js` 和每日亮光索引均返回 HTTP 200。Node 26.13.1 arm64 下重新从提交构建，Service Worker 版本为 `git-33c42c7-64b6b407fc4e`。Miller 三篇 OCR 补录仍待逐字核对扫描图。

# Latest handoff — 2026-12-16 · 首页个人每日灵修书架

- 首次使用时，首页「今日灵修」预选资料源配置中标为默认的一本书，目前为 New Morning Mercies。用户可在首页设置中移除、替换或添加多本资料与独立早晚时段。已保存为空的偏好仍保持为空；现有书架偏好不被默认值覆盖。导入旧备份时也保留现有书架偏好。
- 资源详情页按钮改为「添加到今日灵修」和「从今日灵修移除」，对应持久化首页书架偏好。云端不存在书架记录与明确保存空列表区分处理。
- Node 26.13.1 arm64 下 `npm test` 41/41、`npm run build`、`git diff --check` 通过。构建仍提示 JS chunk 大于 500 kB。已在 `http://127.0.0.1:5180/` 检查首页默认书目、首页多选设置及详情页移除文案。服务继续运行。未部署或推送。

# Latest handoff — 2026-12-16 · 入门推荐徽标位置与样式

- 方法卡的「入门推荐」改为浅底圆角小徽标，与右侧箭头并排，靠近箭头显示。手机尺寸收紧徽标与箭头间距，并补充暗色主题配色。
- Node 26.13.1 arm64 下 `npm test` 39/39、`npm run build`、`git diff --check` 均通过。构建仍提示 JS chunk 大于 500 kB。已在 472px 本地视口查看方法卡，徽标位置、文字换行及间距正常。
- 本地 Vite 服务 `http://127.0.0.1:5180/` 仍在运行并已打开。未部署或推送。

# Latest handoff — 2026-12-16 · 经文要求提示统一

- 方法配置新增独立的经文提示与范围属性。方法列表、详情及每日资料的操练选择菜单共用「需要经文」「推荐经文」「经文可选」及范围说明。推荐类仍保留 `scripture: 'optional'`，运行时经文必需性、诗篇限制、固定经文预填与 Session 校验逻辑未改。
- 按用户 mapping 覆盖全部 15 种方法，并为晚祷诗篇、诗篇方法、主祷文及以弗所书固定范围补充范围提示。操练步骤和历史记录结构未变。
- Node 26.13.1 arm64 下 `npm test` 39/39 通过，`npm run build` 与 `git diff --check` 通过。构建仍有约 1.17 MB 主 JS chunk 的 Vite 提示。预览 `http://127.0.0.1:5179/` 已检查桌面 1280×900 和手机 472px 视口：首页、方法分类/标签、方法详情和资源卡片显示正常。
- 本次未部署或推送。工作区保留先前的未提交改动；Miller 的三篇 OCR 补录正文仍待与扫描图逐字核验。

# Latest handoff — 2026-12-15 · Hosting 发布首页标题与书目排版更新

- 已按用户要求发布最新 `dist/` 到 Firebase Hosting 项目 `devotional-517204`。Firebase CLI 报告上传 24 个静态文件并成功 release。线上 `https://devotional-517204.web.app/` 返回 HTTP 200，线上 JS/CSS 文件名与本地构建一致。
- 仅更新 Hosting 静态文件，未部署 Firestore rules、未推送 Git。部署前 `npm test` 38/38、`npm run build` 与 `git diff --check` 通过。Firebase CLI 15.39.0 在项目 Node 26 下显示 `superstatic` 引擎支持到 Node 24 的提示，但部署完整成功。
- Miller 的 3 篇 OCR 补录正文仍待上线前逐字核对扫描图。工作区其余未提交改动及未跟踪文件保留。

# Latest handoff — 2026-12-15 · 首页标题与书名字号二次调整

- 首页「灵修短文」标题改用与「今日安排」同级字号；日历标题保持同级层次，屏幕宽度不超过 380px 时让月份控件换行，标题不再缩小。
- 每日四本书的中文主标题设为桌面 19px、手机 17px，与 Prayer 卡片中的中文书名相同；Prayer 英文标题改为桌面 26px、手机 19px，并分开强调中文书名和作者署名。
- 手机预览实看首页标题层级、日历标题与月份布局，以及 Prayer 和每日书目的书名层级。`npm test` 38/38 通过，Node 26.13.1 arm64 `npm run build` 成功，`git diff --check` 通过。Vite 主 JS chunk 1,166.59 kB（gzip 310.86 kB），保留体积提示。未部署或推送。

# Latest handoff — 2026-12-15 · 每日灵修资源与首页文案、配图调整

- 资源页将「灵修指南」标题移至书架横幅图片下方。为《每日默想基督生平》和《每日亮光》新增本地原创 SVG 配图，并加入 Service Worker 离线壳缓存；标注为配图，不冒充原版封面。四本每日读物的标题字号跟随《Prayer》书籍标题的桌面、平板和手机响应式尺寸。
- 首页书架标题改为「灵修短文」，日历标题改为「灵修与祷告日历」，表意覆盖两类记录。窄屏下额外缩小日历标题与月份控件，避免 320px 宽度争抢空间。
- Node 26.13.1 arm64 下 `npm test` 38/38 通过，`npm run build` 成功，`git diff --check` 通过。主 JS bundle 1,166.56 kB（gzip 310.85 kB），仍有 Vite chunk 大小提示。既有本地预览 `http://127.0.0.1:5179/` 手机视口实看：首页新文案、资源页标题顺序、两张新配图加载及四本每日读物卡片。未部署或推送。
- Miller 的 3 篇缺失正文仍来自扫描文本层 OCR，尚未与扫描图逐字核验；上线前需人工核对。此前工作区更改和未跟踪文件均保留。

# Latest handoff — 2026-12-15 · 新增《每日默想基督生平》与《每日亮光》

- 每日灵修资源页加入 J. R. Miller《每日默想基督生平》及 Bagster 家族《每日亮光》。复用既有日期/早晚时段详情、CUV 经文卡、今日书架、Session 来源选择和方法适配入口。Miller 默认展开完整英文灵修正文；Daily Light 保留原主题与早晚经文组合及顺序，不复制原模块 KJV 正文，改由本地和合本显示。
- 已导入 Miller 全年 366 篇正文和 Daily Light 全年早晚索引 732 份。Daily Light 使用 CrossWire SWORD `Daily` 模块的公共领域经文引用字段；Miller 以 Grace Gems 的 363 个日条目为主，按 1909 年扫描本顺序重排两个重复日期，并用扫描文本层 OCR 补齐 3 个缺项。归档来源、版本、许可和提取步骤见 `DATA_SOURCES.md`。
- `npm test` 37/37 通过；Node 26.13.1 arm64 `npm run build` 成功，TypeScript 检查和 SW 版本戳记均通过；`git diff --check` 通过。Vite 仍提示主 JS chunk 1,166.34 kB（gzip 310.78 kB）超过 500 kB 建议值。
- 浏览器在既有 `http://127.0.0.1:5179/` 预览验证桌面和 472px 手机视口。检查资源列表、Miller 默认展开与正文阅读、Daily Light 早晚切换和 CUV 经文、多段经文来源直接进入 Session 的引用/日期/时段传递，以及首页书架添加/移除同步。测试时添加的 Daily Light 清晨书架偏好已移除，原有书架设置恢复。测试草稿未保留。
- 内容核验待办：Grace Gems 页面缺少 1 月 31 日、4 月 4 日、6 月 3 日三篇，当前补充来自 Internet Archive 1909 扫描本的 OCR 文本层并做了明显 OCR 字符清理，未能逐字对照扫描图像。上线前应人工核对这三篇正文。未部署或推送；工作区原有未提交更改及未跟踪文件均保留。

# Latest handoff — 2026-12-15 · 每日灵修资料与方法联动、首页书架

- 首页「今日安排」增加紧凑的每日灵修书架。可从首页多选现有资料及早晚时段，也可在资源详情页逐时段添加/移除。偏好写入现有 IndexedDB 设置，并沿用账号同步、访客数据转移及 JSON 备份/恢复机制。新加入的数据源自动可选，不会默认上架。早晚均选时首页合并书封，分别展示经文与入口。
- 每日资料详情在经文后新增「进一步默想与祷告」。候选方法和 Preset 使用现有 scripture-policy 与兼容规则筛选，包含多处经文时须全部兼容。开始后直接进入 Session，并填入来源 ID、阅读日期、时段、所有经文引用及方法/Preset。Session 来源日期采用灵修资料日期，因此历史阅读不会错用今天的经文；原有方法库入口、自定义经文、笔记和操练步骤不变。
- Firestore allowlist 与现有客户端设置同步增加 `dailyHomeShelf` 设置项。此规则变更尚未部署，已登录账号的云端同步需待发布规则后生效；本地 IndexedDB 偏好已验证。
- Node 26.13.1 arm64 下 `npm test` 35/35 通过，`npm run build` 通过，`git diff --check` 通过。构建保留既有主 JS chunk 大小提示（1,122.72 kB，gzip 302.58 kB）。本地预览为 `http://127.0.0.1:5179/`。浏览器已验证 390px 手机书架空/多选状态、刷新后偏好保留、资源详情同步移除、历史日期含多段经文的 Session 初始化及引用正文。桌面关键交互已检查；未验证已安装 iOS PWA。
- 当前代码改动未提交。2026-12-15 已用 Firebase CLI 发布 Hosting 和 Firestore rules 至 `devotional-517204`，规则编译及发布成功，Hosting 20 个文件发布成功；线上 `https://devotional-517204.web.app/` 返回 HTTP 200，页面引用本轮构建的 JS/CSS。`.firebase/`、设计图、规格文件、生成图和 `sync-check/` 为工作区未跟踪内容，本轮未纳入部署。

# Session Handoff

# Latest handoff — 2026-12-15 · Session 每日经文显示与选择器

- Session 中的每日资料按书目和早晚时段成组选择，同一索引含多段引用时整组载入。每日来源直接呈现各段引用及本地和合本正文，不展示经文起止选择器；选择「不使用经文」也隐藏起止选择器。选择「自定义经文」后恢复起止选择器，并保留切换前的自定义范围。去掉「自定义经文」后的「默认」字样。
- 可选来源的空白状态会明确选中「不使用经文」；用户点选「自定义经文」后，选择状态会保留。旧 Session 数据仍可读取。
- Node 26.13.1 arm64 下 `npm test` 33/33 通过，`npm run build` 成功，`git diff --check` 通过。Vite 主 JS chunk 约 1.12 MB，仍有体积提示。手机 390px 与桌面浏览器已实点验证无经文、清晨经文正文及自定义范围选择器状态。多段引用的数据标签与所有引用内容由测试覆盖，未在浏览器中逐个切换历史日期验证。
- 提交 `c59ae94` 已推送至 `origin/main`。Firebase Hosting 发布成功，地址 `https://devotional-517204.web.app`，仅发布 `dist/` 的 20 个静态文件；线上 HTTP 返回 200。未发布 Firestore 规则或数据。本地工作区未提交文件仅为 `.firebase/` 缓存、预览目录及设计截图/实施规格文件。

# Latest handoff — 2026-12-15 · 灵修正文排版对齐 Prayer

- 司布真每日灵修的正文与经文引句字号已对齐《Prayer》章节伴读。桌面采用 1.125rem，手机采用 1.03rem，使用相同的无衬线字体及约 1.9 行距。手机 390px 浏览器已检查，正文默认展开，阅读密度与伴读一致。
- Node 26.13.1 arm64 下 `npm test` 32/32 通过，`npm run build` 通过并更新 Service Worker 缓存版本，`git diff --check` 通过。Vite 仍提示主 JS chunk 约 1.11 MB。
- 本轮将当前 V2 应用和现存的可选账号同步实现一并纳入提交 `63031c4`，推送到 `origin/main` 成功。Firebase Hosting 发布成功，地址为 `https://devotional-517204.web.app`，仅发布 `dist/` 的 20 个静态文件，没有部署 Firestore 规则或数据。线上 HTTP 返回 200。
- 部署与推送前的 Node 26.13.1 arm64 验证为 `npm test` 32/32 通过、`npm run build` 成功、`git diff --check` 通过。Vite 有主 JS chunk 约 1.11 MB 的体积提示。工作区仍有未提交的 `.firebase/`、预览目录和设计截图文件，它们没有纳入提交。

# Latest handoff — 2026-12-15 · Spurgeon 早晚灵修资料接入

- 资源页新增一本《清晨甘露与夜间甘露》，来源为 Common Weal Press Modern English v1.1。该版官网标注 CC0 1.0。通过来源 EPUB 导入 366 个日期、清晨/夜间各一篇，共 732 篇，覆盖 2 月 29 日。每篇保留原始英文经节、规范化中文引用、开篇经文引句及完整灵修段落。版本、许可、来源 URL 与 EPUB SHA-256 见 `src/SPURGEON_SOURCE.md`。
- 资源详情提供清晨/夜间切换和日期选择。正文默认展开，字号桌面 17px、手机 16px，采用更宽松的行距。Session 经文来源分别列出清晨甘露与夜间甘露，选择后通过现有解析器加载本地和合本经文正文，保留自定义经文和 New Morning Mercies。原有方法操练步骤未修改。完整正文由 PWA 缓存的同源静态 JSON 按需载入，不使用后端或外部运行时 API。
- New Morning Mercies 卡片图片框调整到与《Prayer》一致的桌面 204×277、手机 117×169，并裁掉出版社商品照四周留白以放大封面主体。司布真 CC0 封面已随应用本地打包并列入 SW 壳缓存。
- 增加 EPUB 导入脚本和数据测试。项目 Node 26.13.1 arm64 的 `npm test` 通过 31/31，`npm run build` 成功，`git diff --check` 通过。全量脚本检查所有 747 个可选经文范围在和合本章节与节数内。Build 仍提示 JS chunk 大于 500 kB，当前主包约 1.11 MB。
- 浏览器已实看桌面与 390px 手机资源卡，确认 NMM 封面主体和《Prayer》显示尺寸接近。详情页确认正文默认展开，早晚切换与 2024-02-29 夜间索引正常。Session 确认清晨甘露载入路得记 1:14、夜间甘露载入以赛亚书 54:11 和对应本地经文正文。临时隔离预览地址 `http://127.0.0.1:5182/` 完成检查后已关闭。原本地开发服务器 `npm run dev -- --host 127.0.0.1 --port 5179` 继续运行。未部署。
- 下一步为按需重新核对 CC0 发行包或未来修订版本，再考虑生产发布。New Morning Mercies 封面仍由 Crossway 静态站点远程提供，离线时可能不可见。


# Latest handoff — 2026-12-15 · 每日灵修卡片与详情去重

- 每日灵修资源卡现在显示 Crossway 商品页上的 New Morning Mercies 官方封面图（远程图片）；窄屏资源页实看封面正常，卡片比例和《Prayer》相近。
- 详情页移除重复日期标题、重复经文来源摘要及重复的正文提醒；作者只在副标题出现，日期由单一日期选择器呈现，每条来源经节只显示一次，并保留一处简短的原书阅读说明。空日期仍明确提示无索引且不替换日期。
- `npm test` 通过 28/28，`npm run build` 通过（含 TypeScript 与 SW stamp），`git diff --check` 通过。本地 Vite `http://127.0.0.1:5179/` 仍运行；窄屏资源卡已目视检查，详情交互未单独目视验证。未部署。
- 封面资源托管在 Crossway 静态站点，离线时图片可能不可用；Crossway 商品页来源：https://www.crossway.org/books/new-morning-mercies-tru-2/ 。后续可核实媒体包的图片使用条款，再决定是否打包本地。


# Latest handoff — 2026-12-15 · V2 daily devotional index integration

- Added the user-provided `new_morning_mercies_for_further_reading.csv` as runtime data in `src/new_morning_mercies_index.json`. It covers all 366 calendar dates, including leap day. Same-day passages are separate selectable candidates; the original CSV reference string is retained. The app includes reference data only, not devotional prose.
- Extended the existing passage parser for whole chapters and chapter ranges, resolved against bundled CUVS. Unparseable/out-of-bounds citations remain visible and are not truncated. The 06-15 CSV row's printed reference ends at verse 28; the user corrected the app index to `使徒行传 3:11-26`, retaining the printed reference and documenting the correction.
- The resource page keeps Keller under “灵修指南” and adds “每日灵修” with a date detail view. All 15 methods are grouped into six sections with scripture fit and source policy. Session defaults to custom scripture, offers the real daily references where policy permits, keeps optional no-scripture selection, restores the prior custom range when switching back, and snapshots the adopted source/date. Journal cards and Session show source metadata; JSON/cloud retain added fields and Markdown export includes the source.
- Added tests for all 366 dates, unique coverage, leap-day lookup, compound references, method classification, policies, Psalm constraints, source metadata compatibility, and no fallback for invalid dates. Simplified the Home devotion detail to show only the resumed method or a short completion state; removed its duplicate completion meter. Updated home-resume assertions accordingly.
- Node 26 ARM64: `npm test` passed 28/28; `npm run build` passed with the existing Vite large-chunk advisory; `git diff --check` passed. Desktop browser at `http://127.0.0.1:5180/` verified 2026-12-15 → Ephesians 1 loads CUVS Ephesians 1:1–23, daily/custom switching, origin persistence, and Journal source display; test data was deleted. Current Home at `http://127.0.0.1:5179/` now shows “继续灵修 · 路德四重默想法” without repeated counts/progress. The Vite dev server is left running with `npm run dev -- --host 127.0.0.1 --port 5179`. Mobile viewport and installed iOS PWA remain unverified.
- Next: verify mobile viewport and iOS PWA when available, and deploy only if separately requested. No production deployment was performed.


## 灵修笔记删除按钮简化（已部署）

- 笔记列表原来的紫色「⋮ 更多」菜单改成简洁的 ×。点击后使用确认弹窗，确认删除才沿用现有 IndexedDB/同步队列删除流程，取消不改记录。
- Node 26.13.1 arm64 `npm run build` 和 `git diff --check` 通过。Firebase CLI 发布 `dist/` 18 个文件成功至 `https://devotional-517204.firebaseapp.com/`；没有部署 Firestore 规则或数据。线上打开笔记页确认入口正常，但访客库没有笔记，无法目视检查记录卡及触发确认弹窗。下一步：在有笔记的账号下实点 ×，确认弹窗取消和确认两条路径。

## 首页继续灵修状态与进度（已部署）

- 首页按设备本地日期汇总灵修记录：未完成优先续写最近编辑的一条，显示已完成/总数；多条未完成时说明剩余数量。当天有记录但没有未完成项时仍显示完成进度，点击可去方法页开始另一项；当天无记录时点击直接去方法页并清空方法筛选。移除了“无草稿时继续灵修却默认路德”的误导路径。
- Node 26.13.1 arm64 `npm run build` 通过（TypeScript、Vite、SW stamp），`git diff --check` 通过。Firebase CLI 部署 `dist/` 18 个文件成功，Hosting URL `https://devotional-517204.firebaseapp.com/`；未部署 Firestore 规则或数据。线上打开首页确认显示「继续灵修 · 选择一个方法开始」及新主页。未运行测试（本任务未要求）。未用有记录的账号验证进度分支，也未完成手机/iOS 视觉验收。下一步：用户可在已打开的线上页查看无当日记录分支；有当日草稿/已完成记录时用自己的账号查看进度，再用 iPhone 主屏幕版复核。

## 首页灵修入口、编辑焦点与笔记卡菜单（本地，未部署）

- 首页只续写按设备本地日期归入今天的未完成记录；没有则「继续灵修」打开未筛选的方法库。云端记录及设置回调仍更新数据，但不替换正在使用的灵修编辑器，避免自动保存后输入框失焦。笔记卡右上角改为带边框和文字的「⋮ 更多」按钮。
- 项目 Node 26 `npm test && npm run build` 成功，22/22。复用 `vite --host 127.0.0.1 --port 5179 --strictPort`（http://127.0.0.1:5179/），访客首页无当日草稿，实际点「继续灵修」显示全部 15 种方法。内置浏览器无法生成截图；未目测菜单位置或验证 iOS 键盘。下一步：部署后用已登录的 iPhone 主屏幕应用连续中文输入跨过多次自动保存，并检查卡片菜单。

## 正式站：手机布局、祷告完成按钮与 PWA 自动更新已发布

- 项目 Node 26 `npm test && npm run build` 成功，20/20。Hosting API 仅发布 dist 的 18 个文件，活动 release `1796797705983000`，version `1bb3a8eaa322e5c9`；未部署 Firestore 规则或个人备份。
- https://devotional-517204.firebaseapp.com/ 初开仍是「继续祷告 · 5/5」，刷新后确认为可点的「祷告完成 · 5/5」，12/6 日历也不再报部分完成 4/5。未改线上事项测试新增。截图不可用；内置浏览器有通知权限 ACL 提示。下一步用现有 iPhone 主屏幕图标复核更新、横拖、日期框和键盘缩放。

## 手机布局与首页祷告按钮（本地，未部署）

- 资源卡不再使用超出手机页面的负边距；限制横向回弹，保留纵向滚动和手势缩放。笔记日期框收窄；祷告表单使用可收缩的单列布局，手机输入字号至少 16px。
- 首页按当天清单计算按钮文案，完成后仍可打开并添加事项。覆盖 5/5 完成 → 5/6 继续 → 6/6 完成。
- 项目 Node 26 `npm test` 20/20，`npm run build` 成功。复用 `vite --host 127.0.0.1 --port 5179 --strictPort`（http://127.0.0.1:5179/）打开首页并切到笔记，确认日期控件存在；截图未能生成，未验证桌面/手机视觉边界或 iOS 键盘行为。下一步：iPhone 主屏幕真机复核横向拖动、日期框和输入焦点。

## 主屏幕 PWA 自动更新：本地实现，未部署

- 启动、回到前台及恢复联网会检查 SW。完整新版接管后自动刷新一次；灵修编辑、未提交祷告表单、备份与写入操作期间延后刷新。安装新 shell 时绕过旧 HTTP 缓存，下载失败继续使用已安装版。
- 项目 Node 26 `npm test` 19/19，`npm run build` 成功。更新事件用模拟生命周期测试，未做浏览器跨版本或 iOS 真机验证。部署后旧客户端首次过渡可能需要联网完全退出再打开；之后用两次不同版本验证主屏幕自动更新，无需删除图标。

## 正式站：12/6 二次修复已发布，线上完成数仍待排查

- Node 26 `npm test` 17/17，`npm run build` 成功；Hosting API 仅发布 `dist/` 18 个文件，确认活动 release `1796795349957000`、version `0d9a1abd238e1b98`。未发布规则或修改个人记录。
- 正式站 https://devotional-517204.firebaseapp.com/ 可打开；内置浏览器刷新后仍读到 12/6 日历为「祷告部分完成 4/5」，尚不能确认原问题解决。未确认该客户端实际加载的 JS 版本；诊断有通知权限错误，截图不可用，未做手机验收。下一步先核对客户端资源版本，再查 12/6 清单实际计入哪一项。

## 12/6 历史清单二次修复：本地验收，未部署

- Node 26 `npm test` 17/17，`npm run build` 成功。回归覆盖明确起始日及无起始日旧事项：历史日不早于首次勾选证据，保留实际勾选，不改写旧数据。
- 复用 `vite --host 127.0.0.1 --port 5179 --strictPort`，在 http://127.0.0.1:5179/ 本地访客环境实点：日历 12/6 → 灵修日期 12/6 → 祷告日期 12/6；创建并勾选本地测试事项，从 12/8 点最近祷告 12/6 → 标题和日期切回 12/6，显示 1/1。截图未生成，未验证手机；控制台有通知权限 ACL 错误。本次未发布或修改线上数据。
- 当前应用用 Google 登录、Firestore 按 UID 隔离，没有邮箱邀请名单。本次未改权限或添加用户。下一步将二次修复部署到 Hosting 后复核手机。

## 正式站：最近祷告与新增事项起始日修复已部署

- 在项目 Node 26 下执行 `npm test`（16/16）和 `npm run build` 成功。构建的 SW 版本加入入口 HTML 摘要，同一提交下打包不同 JS/CSS 也会触发更新。
- 仅通过 Hosting API 发布 `dist/` 的 18 个文件，确认活动 release `1796794676944000`、version `c9034192cd13af8e`。未修改 Firestore 规则或迁移旧事项。
- 已打开 https://devotional-517204.firebaseapp.com/ 并读到已登录首页和导航；截图未生成，未验证手机历史日期点击。下一步：手机重新打开正式站，在笔记 → 祷告清单点开最近祷告的历史日期。

## 本地更新：起始日自动记录，不再手选（未上线）

- 近期及长期事项从创建时的本地日期起生效，编辑保留原起始日；移除管理表单的起始日期控件，旧数据不猜测补填。
- 使用项目 Node 26 执行 `npm test`（16/16）及 `npm run build` 通过；本次未做浏览器或手机实测。下一步部署后在手机核对历史清单。

## 本地修复：最近祷告与事项起始日期（未上线）

- 笔记中的祷告清单按所选日期渲染；新建近期／长期事项从创建当天生效。旧事项不推算起始日期，可在管理页补填；实际勾选记录保留。
- Node 26 下 `npm test` 15/15、`npm run build` 通过。复用 http://localhost:5179/，已进入访客的笔记 → 祷告清单；无历史数据，未实点最近祷告。截图失败，未验证手机布局；未改线上数据。下一步部署后用手机点历史日期复核。

## Firebase Hosting：完整正式版已上线，取代只读验证页

- 用户确认随站内容的公开发布许可。Node 26 arm64 下 `npm test` 13/13、`npm run build` 通过（JS 体积警告）。仅将 `dist/` 的 18 个文件通过 Hosting API 发布，未部署数据库规则或备份。线上 release `1796793351146000`，version `0cac7722a9d41a96`。
- 已打开 https://devotional-517204.firebaseapp.com/ ，读到已登录首页、继续灵修、4 项祷告事项和四栏导航。诊断有一条通知权限 ACL 错误；截图未生成，未验证视觉布局、手机安装或离线使用。下一步用手机刷新同址核对笔记和清单，不必导入。

## Firebase Hosting：只读同步验证页已上线（不是完整版）

- 用户选择公开同步验证版。已将 `output/sync-check/` 的 HTML 和单一 JS 文件通过 Hosting API 发布到 https://devotional-517204.firebaseapp.com/ ，release `1796793183541000`。未发布 `dist/`、个人备份、伴读、封面或经文文件；未改 Firestore 规则或资料。
- 已比对活动 Firestore 规则与项目文件一致，确认站点域名获 Auth 授权；未用其他账号做运行时拒绝测试。页面只从服务器读取当前账号的灵修记录和祷告清单，显示数量及可展开的标题。
- Node 26 下 `npm test` 13/13，`npm run build` 和 `./node_modules/.bin/vite build --config sync-check/vite.config.ts` 通过。线上浏览器读到「尚未登录」及 Google 登录按钮；截图不可用，未验证视觉布局或手机登录。下一步在第二台设备用同一账号登录，不导入备份，核对 5 条记录与 4 项祷告。


## 正式发布评估：尚未部署

- 已核对 README 发布门槛与工作区状态。已有本地登录与云端 ID 核对记录，但尚无两台设备同账号同步验收、线上规则拒绝未授权读取的验证或内容公开再分发授权确认。本轮未重跑构建、未改云端。

## 导入后已从 Firestore 核对

- 用户报告完成导入。对 `devotional-517204` 默认数据库作只读查询：根目录备份的 5/5 个灵修记录文档 ID 和 4/4 个祷告事项 ID 均在同一用户路径下匹配。核对范围为 ID，未逐字段比对正文；无需重复导入。

## 本地登录回报：备份尚待导入

- 用户报告已登录。Eury 内置浏览器打开 `http://localhost:5179/`，首页按钮仍为「访客，打开设置」，截图未生成。没有在访客库导入，也没有验证云端读回。请在实际显示已登录账号的浏览器中通过设置 → 备份与恢复合并导入根目录 JSON，再核对云端数据。

## Google 登录被拦截：已修正本地回调域名

- 控制台加载完毕后确认 Google 为 Enabled，`localhost` 已获授权。把 `.env.local` 和 `.env.example` 中 authDomain 从 web.app 改为项目默认 firebaseapp.com。未看到用户错误页的具体 OAuth 错误码，尚不能确认根因。
- Node 26 下 `npm test` 13/13、`npm run build` 通过；未部署，未导入数据。下一步在 `http://localhost:5179` 刷新后发起新登录；若仍被拒绝，核对错误码及请求中的 redirect_uri。

## Firebase Authentication：localhost 已授权，Google 提供方待保存

- 在控制台添加 `localhost`，提交后授权域名列表已显示该行。用户已确认支持邮箱，但内置浏览器未能在 Google 提供方表单选中邮箱，未保存该提供方；截图不可用。下一步手动选择支持邮箱并保存，确认 Enabled 后在 `http://localhost:5179` 用目标账号登录。未导入备份或验证真实账号持久化、Firestore 同步。

## 云端实查：数据库存在，本地真实登录未就绪；备份待登录后导入

- 只读查询确认 `devotional-517204/(default)` 为 `us-west1` Firestore Native；Identity Toolkit 的 `google.com` provider 查询返回 `404 CONFIGURATION_NOT_FOUND`，项目授权域名不含 `localhost`。没有修改云端配置或接受服务条款。
- 复用 `http://localhost:5179/?cloud-check=1`，设置页文字确认访客身份及 Google 登录按钮；截图未生成，没有做视觉验收或完成真实登录。
- 本地解析根目录 `jingshi-backup-2026-12-08.json`：schemaVersion 1，5 条灵修、4 个祷告事项、0 个收藏，两个列表各自 ID 唯一。用户选择在本地登录后导入；本轮未写云端、未导入访客库。下一步由所有者在 Firebase Authentication 启用 Google、按需接受条款，添加 `localhost` 授权域；本地登录到目标账号后再合并导入并核对云端结果。

## 可选登录：本地实现构建通过，未部署

- 补齐导入、祷告事项与打卡、收藏、单条和批量删除的同步路径。账号编辑与待发送记录在同一 IndexedDB 事务提交；访客没有同步队列。设置页可显示访客登录错误。切换账号后不继续先前发起的访客复制确认。祷告清单和收藏目前各为一个云端文档，多设备并发修改同一文档以最后提交为准，不是逐项合并。
- 验证：README 的 Node 26 arm64 环境下 `npm test` 13/13、`npm run build` 和 `git diff --check` 通过。新增队列单测覆盖访客隔离、发送失败后的重新提交和旧回执保护；不是 Firebase 端到端测试。构建有单个 JS 包超过 500 kB 提示。
- 浏览器复用已有 `vite --host 127.0.0.1 --port 5179 --strictPort`（`http://127.0.0.1:5179/?sync-check=2`），确认访客主页的灵修和祷告入口、设置页的登录按钮及本地存储说明。截图工具未能生成图片，本次不记桌面或手机视觉验收。未使用真实账号，未导入个人数据。当前 PATH 无 Firebase CLI，默认 Java 报 Bad CPU type，未运行 Auth/Firestore 模拟器集成验证。
- 待项目所有者接受 Firebase 条款并启用 Google 登录，再用测试账号验证首次登录、两台设备写入/删除、断网重连和退出后访客隔离，再考虑部署。以下记录为历史进度。

## 可选登录进度复查 · 未完成

- 已接入按账号区分的待同步队列；本次仅检查状态，没有改动应用代码或部署。使用 README 指定的 Node 运行 `npm test`，现有 10 项通过；`npm run build` 未通过，`src/main.ts` 仍有 7 处旧云端接口调用。下一步将导入、祷告、收藏和删除路径迁入队列并补测访客隔离、断线重试，再验证真实账号的两设备同步。下方较早的构建通过记录不代表当前工作区可发布。

## 可选 Google 登录与 Firestore 同步 · 开发中，未部署

- 2026-12-08：用户建立独立 GCP 项目 `devotional-517204`，确认云端资料可由运营方凭项目权限读取；之后会提供 JSON 备份，再一次性导入指定账号的 Firestore。本轮尚未上传任何个人资料，也未部署应用。
- GCP：已添加 Firebase，注册 Web App，创建 `us-west1` 的 Firestore Native `(default)` 数据库；`firestore.rules` 已作为 `cloud.firestore` release 部署，限制用户仅访问自己 UID 路径下的笔记与设置。Firebase Authentication 已初始化；Google 登录提供方尚未启用，因为控制台要求先接受 Firebase 服务条款，API 直接启用提供方还要求 OAuth client ID。已向用户请求同意接受条款，仍待答复。没有把新应用放进 `cfccsj-portal` 项目。
- 本地代码：新增 Firebase SDK、`src/cloud.ts`、Firebase/Firestore/Hosting 配置；登录账号使用按 UID 分开的本机 IndexedDB 并同步到 `users/{uid}`，访客仍使用原 `jing-shi-local`；首次登录不自动上传访客数据，设置页可主动复制。灵修记录、祷告事项与收藏可同步；账号退出后切回访客资料。`.env.local` 只含 Web App 公共配置且被 Git 忽略；未创建服务器凭据。`PRODUCT_CONTEXT.md` 与 `DESIGN.md` 已标注新决定。
- 验证：Node 26 arm64 `npm test` 10/10、`npm run build`、`git diff --check` 通过；`npm audit --omit=dev` 初见 gRPC 依赖公告，加入兼容的 patched override 后 npm install 报 0 漏洞。GCP API 再读确认 Firestore DB 与 Rules release 有效。先检查已有 Vite 监听 5173，再执行 `npm run dev -- --host 127.0.0.1 --port 5179 --strictPort`；默认沙箱绑定报 EPERM，获批准的终端路线启动成功，URL `http://127.0.0.1:5179/?login-check=1`。桌面与 390×844 手机视口目视设置页、登录入口及访客资料可见；该端口有旧 SW cache，使用查询参数绕过旧壳。未在 iOS 安装版或真实 Google 账号验证登录、跨设备及离线同步。
- 下一步：在用户同意 Firebase 条款后完成 Google provider/OAuth 设置；用测试账号验证首登、两设备读写、离线重连、删除和退出登录，并核对 Firestore 规则。修正验证中发现的问题，再决定 Firebase Hosting 发布与 GitHub Pages origin 的备份迁移。用户提供 JSON 前不要导入个人数据。

## 可选登录与云端同步 · 方案评估，尚未实施

- 2026-12-08 后续澄清：用户明确接受改变原先“运营方无法读取个人笔记”的定位，不要求客户端端到端加密。目标是同一账号在不同设备登录后读取并写入同一份云端资料，未登录继续纯本地。实现方案应以云端为登录账号的权威数据源、按账号隔离；不必在第一版实现复杂的双向版本合并。保留现有离线 PWA 能力时，仍须明确离线写入恢复联网后的提交、同时修改的覆盖顺序和删除传播。首次登录的旧本机资料迁入云端应由用户明确选择。
- 2026-12-08：用户提出可选登录：登录用户的个人资料同时保存在设备和云端 DB；不登录仍维持纯本地模式。本轮只评估，未改应用代码、未创建 GCP 资源、未部署。
- 现状：`src/main.ts` 用 `jing-shi-local` IndexedDB 保存 session 与 settings；祷告事项目前是 settings 中的单个 `prayers` 数组，收藏同在 settings。备份为 JSON，包含 session、prayers 和收藏。删除、导入与自动保存均直接操作本地仓库，尚无同步抽象或删除标记。
- 对照 `cfccsj-portal`：它在 GCP `cfccsj-portal` 的 `us-west1` Cloud Run 上运行；Google Identity Services 登录只给单一管理员，使用服务端会话；私有 GCS 保存目录状态，不是多用户个人数据系统。可借鉴部署和身份校验经验，不宜复用其管理员账户、GCS 数据格式或服务本身。
- 建议方向：本应用独立 GCP/Firebase 项目，Firebase Authentication 的 Google 登录、Cloud Firestore 按 UID 分隔数据，现有 IndexedDB 继续承载离线操作并作为同步队列的基础；访客数据绝不自动上传。每条祷告事项改为独立同步记录；要有版本/删除标记、首次合并预览、账号切换隔离、同步状态与错误提示。托管优先评估 Firebase Hosting 的稳定 HTTPS origin，以便 iOS 登录重定向与 PWA 安装；现有 GitHub Pages 可在过渡期保留，但跨 origin 数据须明确迁移。
- 隐私决定已在后续澄清：普通 Firestore 数据可由项目管理员凭 IAM 访问，用户接受此改变。发布前仍需审查书籍伴读与经文的再分发许可。
- 验证：完成代码和 portal 文档的只读检查，并对照 Firebase 官方 Auth、Firestore 离线/Rules、Hosting 文档；未执行构建或视觉检查，因为本轮无应用功能改动。下一步先确定隐私级别及首次登录时本地数据如何并入账号，再以隔离环境实现和测试双设备、离线、退出登录与冲突/删除场景。

## 祷告清单全选与首页入口字重 · 已部署

- 2026-12-06：每日祷告清单进度栏加入「全选」；一次将该日所有尚未记录的可见事项写入 IndexedDB，全部记录后按钮显示「已全选」并禁用。首页今日安排的灵修/祷告主入口标题统一为半粗体，次级事项说明仍保持常规字重。
- 发布：提交 `26f232e` 已推送至 `main`；GitHub Pages 工作流 [#14](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47772309723) 构建与部署成功，线上页面已打开确认新版本可访问。
- 验证：Node 26 arm64 `npm run build`（TypeScript + Vite）与 `git diff --check` 通过。未运行自动测试，未做手机真机视觉核对。线上浏览器没有祷告事项，因此无法从真实数据界面目视全选完成前后的状态；批量操作按当天可见且尚未记录的项目 ID 更新 IndexedDB，没事项时不显示按钮。
- 下一步：请在已有祷告事项的设备检查「全选」及完成后的禁用状态，并确认首页继续祷告标题与继续灵修字重一致。

## 日历部分祷告状态与笔记页横向溢出修正 · 已部署

- 2026-12-06：日历祷告标记改为比较当天已记录数与当天应祷告事项数；当天完成 1/2 显示空心点，全部完成显示实心点。近期/长期事项单独存在时不因每天有待办而在整月画空心点；当天型指定日期待办仍显示空心点。
- 笔记页手机筛选改为单列网格，日期框宽度限制在视口内；手机主内容强制视口宽度并裁切根页面横向溢出，防止整页左右拖动。方法卡继续保持卡片间距与已部署样式。
- 发布：提交 `454cc94` 已推送到 `main`；GitHub Pages 工作流 [#13](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47771834675) 构建和部署成功。线上强制刷新后确认新图例「灵修 祷告」及更新后的应用已加载。
- 验证：Node 26 arm64 `npm run build`（TypeScript + Vite）通过，`git diff --check` 通过。线上检查用的是没有祷告事项的独立浏览器存储，未能在真实 1/2 数据上目视验证圆点；逻辑按代码比较已记录数与应记录数。尚未完成 iPhone 真机视觉核对；下一步请用 iPhone 检查笔记页日期框/横向拖动及 1/2 日历圆点。

## 笔记/祷告布局修正与祷告数据丢失 · 已部署

- 2026-12-06：修复窄屏祷告事项管理表单的日期输入框宽度约束；笔记筛选区的日期输入改为手机上单列全宽，避免原生日期控件超出页面。保持手机底栏位于 `body` 下的固定导航层。方法卡片仍紧凑多列，手机卡片之间恢复 12px 间距，避免边框贴在一起。
- 祷告数据仍保存在 `jing-shi-local` IndexedDB 中的 `settings/prayers`；灵修保存在同库 `sessions` store。两者处于同一来源的浏览器存储空间，改放到 `sessions` store 不会提高浏览器数据被清理时的可靠性。备份提醒现将未备份祷告事项计入，并在备份对话框显示浏览器的持久存储许可状态（或不支持）。
- Yao 确认 iPhone Safari 的灵修记录与桌面可见记录一致，但祷告清单仍为空；这使 Safari 与主屏幕 PWA 存储隔离不足以单独解释现象。代码当前从 `settings/prayers` 读取，JSON 备份也包含 `prayers`；尚不能从现有设备/仓库确认原祷告是未写入、被清理，还是备份中未包含。请检查原始 JSON 备份的导入预览里是否显示祷告事项数量；若有，导入可恢复；若没有且所有入口管理页都为空，仓库没有其余副本可恢复。
- 发布：提交 `eaf3c80` 已推送至 `main`；GitHub Pages 工作流 [#12](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47770687197) 构建与部署成功。线上强制刷新后确认新日历图例及 15 种方法页已更新。
- 验证：Node 26 arm64 `npm run build`（含 TypeScript 检查）通过，`git diff --check` 通过。复用 Vite `http://localhost:5173/`：桌面入口在前一轮检查过；手机模拟器检查了笔记筛选、祷告页及 15 个方法卡的结构，导航挂载在 body 外层；该 Chrome DevTools 预览的截图画布未渲染，故未完成视觉像素核验。未运行自动测试。
- 下一步：用真机 iPhone 确认日期框和吸底导航；检查现有 JSON 备份的祷告计数以确定是否可恢复。若备份无祷告记录，需在原设备其它入口/浏览器数据中寻找；未找到前不能声称已恢复。

## Yao 报告 iPhone 祷告事项在重新部署后消失 · 调查中

- 2026-12-06：用户确认「管理全部事项」也为空。检查当前代码与历史：祷告数据始终写在同一 IndexedDB `jing-shi-local` 的 `settings` 仓库 `prayers` 键；Service Worker 激活只删除旧 shell cache，没有删除 IndexedDB 的路径。部署不应清空该记录。
- 调查到 iOS 可能的双存储上下文：WebKit 文档说明 Home Screen Web App 网站数据与 Safari 隔离。若同一手机交替从 Safari 与主屏幕独立 Web App 打开，即使地址相同也会看到不同本地数据库。项目在加载时调用 `navigator.storage.persist()`，但未检查/显示批准结果；WebKit 仍允许未持久化来源在存储压力等情况下回收数据。
- 尚待确认：用户是否在 Safari 标签页与主屏幕图标之间切换；请在两个入口分别检查管理事项，并在发现数据的一边立刻导出 JSON。若两边均空，则需判断原数据是否被 iOS 清理/删除；当前无云端副本可恢复。本轮没有改代码或测试用户设备。

## 日历、暗色主题、筛选栏与导航细节修复 · 已部署

- 2026-12-06：日历图例改成「灵修」「祷告」各配两个圆点，不再写完成/未完成；日期辅助说明保留记录数量，不标完成状态。笔记筛选的日期与方法栏各自约束宽度；方法库改用紧凑网格，桌面可多列、窄屏单列。暗色主题补齐今日页、日历、方法卡片/标签、章节与筛选文字及边框颜色。完整示例关闭按钮提高层级并扩展触控区域；从书籍进入目录后设置短暂误触保护，避免同一次触屏继续点中章节。
- 发布：提交 `110ea336200b8fd917bc6a10b729905e61c36e94` 已推送到 `main`；手动触发 [Pages 工作流 #11](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47767259747)，构建和部署均成功。生产页面：https://zhaiyaotnt.github.io/prayer-devotion-app/。
- 验证：项目 Node 26 arm64 `npm run build` 通过（TypeScript 与 Vite 均成功，`stamp-sw` 在系统 Git 架构错误时使用内置时间戳回退）；`git diff --check` 通过。复用已运行的 `http://localhost:5173/` 预览检查桌面首页和 15 种方法布局；示例弹窗右上角 X 可关闭；打开书籍后停留在目录页。生产页面刷新后确认新版日历图例、15 种方法与桌面三列紧凑布局。尝试在 5179 启动开发服务器时遇到 `listen EPERM`。未获得窄屏视口控制，本轮未完成手机宽度的视觉复核，也未测试 iOS 安装版。
- 下一步：用 390px 与 320px 视口复核笔记筛选栏和方法列表；在触屏设备确认书籍目录不会误触章节；之后继续真机 iOS PWA 检查。

## 手机完整示例按钮已上线

- 2026-12-06 19:26 PST：按钮布局修复已推送 `main`（`308e9a0`）；手动触发 [Pages 工作流 #10](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47742381176)，构建与部署成功。
- 线上核对：公开页面重新加载后使用新版样式，在 390×667 视口打开「主祷文展开式祷告 → 完整示例」，「用这个示例开始操练」与「关闭」均完整可见，手机底栏没有遮挡。此前本地还验证了 320×568 和桌面布局，以及长示例正文滚动后操作栏继续可见；iOS 安装版仍待真机核对。
- 下一步：在 iPhone 已安装的 PWA 中重开应用，检查示例底部按钮、安全区域与自动更新。

## 手机完整示例底部按钮修复 · 待部署

- 2026-12-06：修复「用这个示例开始操练」在手机长示例弹窗中被挤出或遮挡的问题。示例弹窗现在按动态视口高度限高，正文独立滚动，底部操作栏不收缩；弹窗层级高于手机底部导航，两个操作按钮在窄屏同一行完整显示。改动：`src/main.ts`、`src/reading.css`。
- 验证：项目 Node 26 arm64 `npm run build` 通过，`git diff --check` 通过。本地预览先检查到既有 5173 监听，但当前环境无法连接；用 `npm run preview -- --host 127.0.0.1 --port 5179` 在受限终端启动遇到 `EPERM`，改用获准终端成功，预览 URL 为 `http://127.0.0.1:5179/`（浏览器核对时也使用同一服务的 `http://localhost:5179/`）。桌面弹窗按钮可见；390×667 与 320×568 手机视口中，长主祷文示例的主按钮和关闭按钮均可见，滚动正文后底部操作栏仍可见。iOS 真机安装版未验证。
- 下一步：提交并推送修复，手动触发 Pages 工作流；部署后在 iPhone 安装版核对按钮及安全区域。

## 完整示例文案已推送并部署

- 2026-12-06 18:07 PST：示例文案及步骤口吻修订已推送至 `main`（`3b21dde`）。手动触发 [Pages 工作流 #9](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47733494457)，构建与部署成功；线上地址为 https://zhaiyaotnt.github.io/prayer-devotion-app/。
- 线上核对：公开页面打开「方法 → 慕勒晨间默想与祷告 → 完整示例」，确认三步分别呈现读经指示、第一人称默想、第一人称祷告，且标签为「方法示例」。本轮未检查其他 13 个示例的线上弹窗，也未做手机或 iOS 安装版验证。
- 下一步：发布前逐项核对历史引句、原书归属及经文措辞；在桌面和手机查看其余示例弹窗与预填后的阅读体验，iOS 安装版更新仍需真机确认。

## 完整示例文案整理 · 待 Yao 审阅

- Yao 进一步明确：示例的人称须服从步骤动作，不能把读经、默想或自省一律写成祷告。现按方法逐项调整：慕勒的读经是阅读指示，默想是第一人称观察，祷告才是第一人称祷词；欧文的思想、基督之爱的四维默想、每日自省等也用反思口吻，回应与祈求用祷告口吻。巴刻的希西家案例保留第三人称经文叙事和经文本身的祷告。不虚构个人经历，待 Yao 审阅。
- 本轮复核：Node 26 arm64 `npm run build` 和 `git diff --check` 通过；步骤定义与改写口吻已逐项对照。未做桌面、手机或 iOS 安装版视觉核对。
- 2026-12-06：本地 `main` 已从 `3ce4e66` 快进到 `origin/main` 的 `b1e360c`。随后按 Yao 的要求修改 11 个非作者示范的完整示例：移除虚构的第一人称处境和祷告，保留每个步骤的经文、作者案例或方法说明。路德两例与克兰麦原文示范保留，出处说明缩短。
- 示例标签统一为「作者示范」「方法示例」「经文案例」；移除「原文案例＋编辑填空」「编辑应用示例」和正文中的「编辑填空」。每日自省示例标题及方法页简短例子也去掉虚构场景。代码尚未提交或推送，待 Yao 审阅 diff。
- 验证：项目 Node 26 arm64 下 `npm run build` 通过，`npm test` 10/10 通过，`git diff --check` 通过。本轮是内容文案改动，未做桌面、手机或 iOS 安装版视觉核对。构建盖戳脚本调用系统 `/usr/local/bin/git` 时出现 `Bad CPU type in executable`，但脚本完成盖戳，构建退出码为 0。
- 下一步：Yao 审阅完整 diff；对仍保留的历史引句和原书归属做发布前逐项校对，再在桌面与手机查看完整示例弹窗及预填后的阅读体验。

## 审计三处措辞修正 · 加尔文、亨利、克兰麦

- 2026-12-06，Yao 改主意：审计报告里 deferred 的三处小措辞修正也做掉（之前是「先放着，只留审计报告」）。按审计报告（`~/workspace/your_files/prayer-devotion-profiles-audit.md`）的写法改 `src/profiles.ts`，只改文案，不动结构、不改 step ID。
- 加尔文（`calvin-prayer-orientation`）：`hope` 步骤加 `optional`——「恩典的限定：祷告的表现不是蒙垂听的资格；奉耶稣的名是依靠基督的救赎，而非自己的资历。」；`usage` 加一句「信靠与盼望是同一项规则的两面，须一同理解。」
- 亨利（`matthew-henry-scripture-prayer`）：`background` 改为审计给的写法——原书五部分（赞美、认罪、祈求、感恩、代祷），本方法只取赞美与感恩两部分，按凯勒第 12 章提纲使用；认罪见路德四重默想与每日自省，祈求代祷见克兰麦与巴刻；后半句保留原有的赞美／感恩提纲与 Lewis 说明。
- 克兰麦（`cranmer-collect`）：`background` 加一句——「这是按 Keller 对集祷文常见结构的介绍整理的操练，不是声称每篇 Cranmer 祷文都必然逐字符合此模板。」；`activities` 加「赞美」（凯勒原文说这结构「把赞美与祈求结合起来」），方法标签随之多一个赞美感恩。
- 版本号未动：三处仍是 v2。旧 session 存的是自己的提示快照，不受文案改动影响；若升版，旧克兰麦 session 反而会因 legacy 判定丢掉「祷告引导」标签，所以按审计「不影响旧 Session」的要求不升版。
- 审计报告末尾另两个「可顺手做的」（路德示例换第一诫到第一位、主祷文 usage 加颂赞不在原文的半句）本次没做——任务只定了上面三处。
- 验证：Node 24 `npm run build` 通过；`npm test` 10/10 通过；`git diff --check` 通过。
- 部署：已推送至 `main`（commit `ba2e6b7bb3d9841883400d55000faad561963b9e`，与 HANDOFF 更新同一批）；待触发 Pages 工作流（仍需 Yao 发新的 GitHub 两步验证码）。

## 完整示例补齐 · 其余 11 个方法各加 1 例

- 2026-12-06，Yao 批准后补齐：除已有的路德、慕勒、克兰麦外，其余 11 个有步骤的方法各加 1 个完整示例；自由灵修没有步骤，不加。至此 14 个有步骤的方法全部有完整示例（15 个方法中仅自由灵修除外）。
- 新增（标题 · 出处标签）：
  - 奥古斯丁：诗篇 27:4 · 一生一世住在耶和华的殿中（原文案例＋编辑填空）
  - 主祷文展开：马太福音 6:9–13 · 路德的七项祈求示范（作者示范）
  - 加尔文：但以理书 9:18–19 · 不敢因自己的义恳求（原文案例＋编辑填空）
  - 欧文默想：马可福音 1:17 · 来跟从我（原文案例＋编辑填空）
  - 基督之爱：以弗所书 3:18–19 · 基督的爱何等长阔高深（原文案例＋编辑填空）
  - 亨利赞美与感恩：诗篇 103:1–5 · 赞美与感恩（原文案例＋编辑填空；感恩一步含 Lewis 从礼物追溯赐予者）
  - 欧文治死罪：以弗所书 4:32 · 不肯饶恕（编辑应用示例）
  - 每日自省：受批评后 · 怀特腓的四项祈求（原文案例＋编辑填空；无经文）
  - 巴刻深度祈求：以赛亚书 37:14–20 · 希西家面对威胁（原文案例＋编辑填空）
  - 凯勒每日灵修：诗篇 63:1–3 · 入门方案（原文案例＋编辑填空；用 starter 方案）
  - 以诗篇祷告：诗篇 116 篇 · 三种祷告方式（原文案例＋编辑填空）
- 内容核对：引用的经文逐字对过内置和合本数据（`public/bible/cuvs.json`），包括笔记内引用的经文；与 v2 草稿措辞不一致处按内置译本改写（赛 37:20、太 27:46「为甚么」、约壹 3:2「主若显现」、太 26:39「我父啊」、但 9:18「原不是因自己的义」）。凯勒、刘易斯只转述结构与经文依据，不长引原文。诗篇 116 示例的经文出处只写「诗篇 116:1–2」（解析器只支持单一段落），第 7 节与第 17–18 节的经文在各步笔记中引用，出处说明里写明了。
- 小改动（为支持凯勒每日灵修的方案示例）：`FullExample` 增加可选 `presetId`；悬浮页找步骤标题时先查方法步骤、再查各方案步骤；「用这个示例开始操练」按指定方案建 session（与正常选方案开始一致）。其余方法的悬浮页与预填逻辑未动。
- 版本号未动：只加示例内容，未改任何方法的步骤与提示，旧 session 快照不受影响。
- 测试：`tests/examples.test.mjs` 增加「每个有步骤的方法都有完整示例」与方案示例校验；`tests/prayer-layout.test.mjs` 修了一个既有失败——断言里硬编码的日期与日期选择器的 `max`（真实当天）撞车，改为断言他日事项标题不出现（与本次改动无关，stash 验证过在改动前已失败）。
- 验证：Node 24 `npm run build` 通过（含 SW 盖戳）；`npm test` 10/10 通过；`git diff --check` 通过。线上悬浮页视觉未核对（待部署后核对）。
- 部署：代码与测试已推送至 `main`（commit `43ae2f1458bc5978416c366b8ea757a3e5c84261`），待触发 Pages 工作流（仍需 Yao 发新的 GitHub 两步验证码）。
- 下一步：部署后在线上逐个点开新示例核对悬浮页与预填；已知小问题：悬浮页「原文」折叠的标题写死为「原文（1549）」，目前只有克兰麦用到了 `originalText`，暂未改。

## 部署成功 · run #7 上线，6 项线上核对通过

- 2026-12-06 15:41 PST，Yao 发来新的 GitHub 两步验证码，用它登录并手动触发 Pages 工作流；run #7（https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47717720073）成功，commit 2f2e107，耗时 2 分 02 秒（构建 8 秒、部署 1 分 47 秒）。
- 线上核对 6/6 通过（全新浏览器资料，未登录）：首屏只显示「正在加载…」；日历图例四项齐全；新增未勾选祷告事项 → 当天空心金圆「祷告未完成 0/1」，勾选后实心金圆「祷告已完成」；第 6 章页顶无「本章小节」导航（底部「本章小结」是另一处摘要，非导航）；路德完整示例悬浮页显示出 20:2–3 与四步笔记，「用这个示例开始操练」预填经文与四步笔记并可编辑；克兰麦悬浮页五步齐全，「原文（1549）」可展开英文原文。
- 至此之前所有已推送内容全部上线：首屏修正、日历双圆点、章节导航去掉、SW 盖戳修复、路德／慕勒／克兰麦完整示例。慕勒悬浮页已上线，但本次线上未逐项点开（路德与克兰麦已点开核对）。
- 注意：浏览器核对时建的测试祷告事项与示例预填操练只存在那台云端浏览器的本地数据里，未上传，不影响 Yao 的设备。
- 下一步：Yao 在 iPhone 安装版上核对——关掉重开是否自动更新（不用删图标重建）、日历双圆点与悬浮页在手机上的布局；他看过三个示例效果后再决定是否继续补其余方法。

## 完整示例悬浮页 · 路德、慕勒、克兰麦先行

- 2026-12-06 15:24 PST，Yao 定：方法详情页的「参考经文与用法」留着，放在完整示例下面。已按此排布：方法详情页先是「完整示例」区块，再是原有的「参考经文与用法」。
- 先做三个方法，各 1 个完整示例（点击卡片弹出悬浮页）：
  - 路德四重默想：第一诫 · 出埃及记 20:2–3（作者示范，路德 1535 年示范译述）。
  - 慕勒晨间默想：马太福音 5:3（原文案例＋编辑填空；六问是小册子总结、经凯勒转述，经文为编辑选配）。
  - 克兰麦五段式：圣餐礼洁净内心祷告（作者示范，1549 年原文公有领域；中文为译述；悬浮页可展开看英文原文）。
- 数据模型：`Profile.fullExamples?: FullExample[]`（`src/profiles.ts`），每例含标题、经文出处、出处标签、出处说明、可选原文、按 step id 对齐的笔记。经文显示用内置和合本数据即时取字（`passageText`），不把经文写死在数据里；慕勒默想一步的三点（应许／罪／认识神）以换行分开，渲染时逐行显示。
- 悬浮页：沿用备份弹窗的 scrim + modal 结构，加宽到 680px；顶部「完整示例 · 仅供参考」眉题、标题、出处标签（作者示范金色、编辑填空紫色）与出处说明；经文块（金色左框，节号上标）；按步骤分段的笔记；底部固定操作栏：「用这个示例开始操练 →」＋关闭。手机上接近全屏，操作栏贴底。
- 「用这个示例开始操练」：按示例预填一次新操练（经文＋各步笔记），可自由修改，状态为草稿；是用户主动点的操作，符合 DESIGN.md「不替用户填答案，除非明确操作」。
- 内容核对：经文逐字对过 `public/bible/cuvs.json`（出 20:2–3、太 5:3 的标点与「」均按内置译本措辞，悬浮页显示即内置文本）。一处译文清理：v2 草稿路德教导段留了英文词「他最 earnest 的心意」，已改为「他极其迫切地要作我的神」。
- 验证：Node 24 `npm run build` 通过；`npm test` 9/9 通过（新增 `tests/examples.test.mjs`：示例 step id 须存在、出处标签与经文出处格式校验）。线上核对已在 run #7 后完成 6/6（见顶部）；慕勒悬浮页未逐项点开。
- 部署：run #7 已于 2026-12-06 15:41 PST 上线（commit 2f2e107），见顶部最新状态。
- 下一步：部署后在桌面与手机上核对悬浮页（路德／慕勒／克兰麦各点一次，检查经文显示、步骤分段、预填开始操练）；Yao 看效果后决定是否继续补其余方法。

## 日历双圆点、去掉章节导航、PWA 更新修复

- 2026-12-06 15:19 PST，Yao 报告回归：UI 批次上线后，安装版 app 关掉重开不刷新，必须删图标、重新从链接加到主屏幕才更新；之前没问题。原因：`public/sw.js` 是 cache-first，安装版只有在 `sw.js` 本身变化时才会装新版；本轮改动没有改 `sw.js`、版本号停在 v18，所以旧版一直吃缓存。之前每次发布都顺手 bump 了版本号（v14→v15→v18），这次漏了。
- 修复：构建时自动盖戳。`npm run build` 最后跑 `scripts/stamp-sw.mjs`，把当前 commit 写进 `dist/sw.js` 的缓存版本号，每次部署的 `sw.js` 都不同；`public/sw.js` 的 `v18` 字面量只作开发 fallback，不要手改。新增 `tests/sw-stamp.test.mjs`（2 项）。`AGENTS.md` 已记下这条规则。
- 日历改双色双圆：灵修紫、祷告金；实心＝完成、空心＝未完成；每天最多 2 个圆。灵修：当天有已保存操练为实心紫，只有草稿为空心紫。祷告：当天有应做事项，全部勾完为实心金，部分未勾为空心金；事项已过期但当天勾过的，仍显示实心金（历史记录）。图例改为四项：灵修完成／灵修未完成／祷告完成／祷告未完成；aria-label 同步。
- 章节页顶部「本章小节」导航已去掉（`chapter.ts` 的 sections 数据还在，未删；CSS 的 `.chapter-nav` 规则已清理）。
- 验证：Node 24 `npm run build` 通过（含盖戳，`dist/sw.js` 为 `git-9fdd861`）；`npm test` 8/8 通过（新增 2 项盖戳测试）。
- 部署：以上改动已提交推送，待触发 Pages 工作流（仍需 Yao 发新的 GitHub 两步验证码；首屏占位修正 `284b15d` 也在同一批里）。注意：这次部署后，Yao 的安装版应在下次打开时自动更新，不用再删图标重建；若 iOS 拖延，可再观察一天。
- 下一步：Yao 在 iPhone 上核对日历双圆点（今天应为灵修／祷告各一圆，按完成情况实心或空心）；与 Yao 讨论例子悬浮页方案。

## 部署收尾 · 第二次部署待验证码，例子设计讨论已开始

- 2026-12-06 15:07 PST，Yao：部署类操作全都 approve，以后不再逐项问；但 GitHub 两步验证码每次现生成，仍需他发。第二次部署（首屏占位修正 `284b15d`，已在 `main`）先放着：等他随手发验证码时触发，或随下一次改动一起发；等验证码的浏览器任务已关闭。
- UI 批次已在 run #6 上线，桌面 6 项核对通过；iOS 真机核对清单已交给 Yao（390px 步骤导航换行、吸底栏位置、章节导航换行、设置开关可达、安装/离线/数据持久性）。
- 例子设计讨论已开：建议形态为方法详情页「完整示例」区块（经文＋按步骤填好的笔记＋出处标签）＋「用这个示例开始操练」预填按钮；数据上把 `examples: string[]` 升级成结构化对象；先做路德、克兰麦，每方法先 1 个。三个待定点：预填要不要做、每方法几个示例、编辑应用示例口径是否接受。v2 草稿在 `~/workspace/your_files/prayer-devotion-examples-draft-v2.md`；未经 Yao 批准不写进 repo。

## UI 顺手改动 · 吸底栏、步骤导航、夜间模式、大字号、备份提醒、章节导航、日历祷告标记

- 本轮（2026-12-06 下午）：按 Yao 决定跳过新手推荐和搜索，实施其余 UI/UX 建议。改动文件：`src/main.ts`、`src/chapter.ts`、`src/reading.css`、`index.html`。
- 操练页：完成栏改为吸底（桌面贴视口底部，手机在底部导航之上）；6 步以上方法在引导区上方加「步骤导航」锚点链接（主祷文 9 项），全部步骤仍在同一页显示、不分页签（遵守 AGENTS.md 路德与主祷文同页规则）；进入操练页自动申请 Wake Lock，切出页面或结束时释放。
- 设置页新增「外观」：夜间模式（暖深紫配色，跟随系统默认值，可手动切换，存 IndexedDB）、大字号（放大共用阅读字号变量）。注意：正文字号本来已是 16px、章节 18px（`reading.css` 的变量 scale），本轮没有改基础字号，只加了大字号开关。
- 笔记页：已保存操练满 7 段且从未导出备份时显示提醒条（导出备份 / 不再提醒）；导出 JSON 备份后记录时间，提醒消失。
- 章节页：顶部加「本章小节」锚点导航（h2/h3，现有锚点 ID 保持不变）；日历：有祷告记录的日期加金色圆点，图例补「已祷告」。
- 首屏占位修正：`index.html` 内 `#app` 的旧文案「请通过本地开发服务器打开」在生产首访会短暂出现，已改为中性「正在加载…」。
- 验证：本地 Node 24 `npm run build`（tsc + vite）与 `npm test` 6/6 通过；线上桌面核对 6 项通过（设置开关及持久化、主祷文 9 项导航与跳转、吸底栏、章节导航、7 段备份提醒与导出、日历金点与图例）。云端浏览器无法调到 390px 视口，手机布局未在线上验过；iOS 真机安装、离线与数据持久性仍待 Yao 在手机上核对。
- 部署：`main` 提交 `72d8ede`（UI 改动）与 `284b15d`（首屏占位修正）已推送；Pages 工作流 #6 成功，线上已是新版本。本地工作拷贝在 `~/workspace/prayer-devotion-app`，与 `origin/main` 同步；推送经 GitHub connector 的 snapshot push（同步记录在 `~/workspace/prayer-devotion-app.muse-github-snapshot-sync.json`）。本地预览曾用 `vite preview --host 0.0.0.0 --port 5179`，云端浏览器仍连不上本机端口——后续线上核对直接用公开链接。
- 下一步：手机真机核对（390px 下步骤导航换行、吸底栏位置、章节导航换行、设置开关可达）；与 Yao 讨论加例子的设计与 UI（v2 草稿在 `~/workspace/your_files/prayer-devotion-examples-draft-v2.md`）。

## 祷告清单改版 · 每日记录与归档回看

- 今日祷告保留独立入口，主页显示事项数或已祷告进度；灵修入口保留开始操作，同时显示「今日灵修已完成」。祷告页支持按日期查看和补记，显示进度并回看最近日期；已归档事项的历史记录保留。管理页显示进行中与归档事项、各项累计记录天数。
- 按反馈移除祷告页多余的小字；TODO 改为紧凑单行、方形复选框，取消重复的频率副标签；分隔线缩进避开复选框，并增加「添加祷告事项」上方留白。主页显示「祷告事项」数量。
- 勾选改为原生复选框变更事件。浏览器实际点测：示例事项由未勾选变为已勾选，进度从 0/2 到 1/2，再取消后恢复 0/2；截图中的示例记录已恢复原状态。移动端预览确认两条清单及留白布局。
- `npm test` 6/6、Node 26 arm64 `npm run build`、`git diff --check` 通过；新增近期与长期事项每日自动列入的测试：近期在截止日（含）前显示，之后隐藏；长期持续显示。提交 `0de2103` 已推送至 `main`。
- GitHub Pages 工作流 [#5](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47684133922) 于 2026-12-06 成功；已在 [线上应用](https://zhaiyaotnt.github.io/prayer-devotion-app/) 确认主页与每日祷告页更新。未测 iOS 安装版。
- 下一步：桌面目测与 iOS PWA 持久性验证；手机真机检查长标题和大量事项列表。

## 本地更新 · 笔记导航与项目概况

- 主导航末项从「记录」改为「笔记」，页内标签为「灵修笔记｜祷告清单」，标题与当前标签一致。未改存储格式，无需迁移个人数据。
- `AGENTS.md` 已用当前实现替换早期开发顺序，说明产品用途、灵修与每日祷告的分工、已实现的流程、实际技术栈及尚待核实的发布条件。
- 复用本地 `npm run dev -- --host 127.0.0.1 --port 5194 --strictPort`，在 http://127.0.0.1:5194/ 点通「笔记 → 灵修笔记 → 祷告清单」，确认后者依次显示今日清单、添加表单、管理全部事项按钮。仅核对浏览器文字与交互，未测桌面和手机的视觉布局或 iOS 安装版。
- 测试工具启动失败后，用 README 指定的 Node 26 运行 `npm test`（5/5）、`npm run build`、`git diff --check`，均通过。未部署；下一步在手机真机核对四字标签与清单的触控布局。

## 首页减负 · 今日安排

- 去掉斜线摘要和重复的操作文案。一张卡保留两个整行可点的入口，祷告数量跟随祷告入口，草稿方法名跟随继续灵修；600px 及以下上下排列，宽屏并排，完成当日灵修后仍优先祷告。
- 复用 `npm run dev -- --host 127.0.0.1 --port 5194 --strictPort`，在 http://127.0.0.1:5194/?preview=today 读取实际首页，确认「开始灵修」「直接祷告 3 项」及日历。截图工具未能生成图像；手机和桌面间距未目测，未测 iOS 安装版。
- 测试工具未找到运行环境，改用 README 的 Node 26 路径运行 `npm test`（4/4）、`npm run build`、`git diff --check` 均通过。下一步在手机上查看卡片的触控和留白；未部署。

## 预览入口澄清

- 手机宽度检查页是 iframe 测试工具，外层只显示按钮和测量结果，不是应用入口。已在现有 5194 服务直接打开 http://127.0.0.1:5194/，核对首页含「开始灵修」「直接祷告」和四个主标签。查看手机 UI 时应对应用首页调整视口，不要用外层检查页代替视觉预览。未改应用代码，手机尺寸下的像素呈现仍未确认。

## 本地验证 · 当天事项与手机单列清单

- 「按需」已改为「当天」，只在对应日期列入。当天清单不分区，按「当天 → 近期 → 长期」排列，勾选不改变顺序。
- 复用 Node 26 的 `npm run dev -- --host 127.0.0.1 --port 5194 --strictPort`。在 http://127.0.0.1:5194/output/checklist-mobile.html 的 390 × 760 应用视口验证：有三类测试事项（含长标题），页面内容宽度 390px，无页面横向溢出；顺序正确。首项勾选后刷新仍为已勾选，再次切换恢复为未勾选。
- `npm test` 4/4、`npm run build`、`git diff --check` 通过。截图工具无法生成图像，未目测字距或换行；浏览器诊断记录一条通知权限 ACL 错误，未阻断上述检查。本轮未重测桌面布局或 iOS 安装版，未部署。下一步在手机真机检查长标题排版及触控手感。

## 本地完成 · 今日安排与独立祷告清单

- 首页合为一张「今日安排」，主导航为「今日｜资源｜方法｜记录」。祷告清单从灵修流程移出，首页可直接进入，保存灵修后也可接着祷告；事项在「记录 → 祷告」管理。
- 长期、近期在有效期内默认列入，按需只在选入当天显示。选入和已祷告分开记录。使用 README 的 Node 26 路径运行 `npm test`（3/3）、`npm run build` 和 `git diff --check` 均通过。
- 复用已有 Vite `--host 127.0.0.1 --port 5182 --strictPort`，桌面浏览器在 http://127.0.0.1:5182/ 实际点通「今日 → 直接祷告 → 管理事项 → 今日」，未改动已有个人记录。未在浏览器重走保存灵修或完整事项 CRUD，未验证手机或 iOS 安装版；下一步用手机实测。未部署。

## 方案讨论 · 今日祷告与灵修流程分开（未实施）

- 已核对 `src/main.ts` 的首页、笔记子页、灵修流程和备份入口，以及 `src/prayers.ts` 的分组和日期记录。仅讨论方案，未改应用代码，未运行测试或做视觉验证。
- 建议首页并列「今日灵修／今日祷告」，完整当天清单独立打开；「灵修笔记 → 祷告事项」管理事项和期限，灵修流程不再嵌入清单。待确认后实施，区分按需入选日期与已祷告日期，兼容旧备份。

## 最新发布 · 《祷告》封面与新 Logo 均已上线

- `main` 提交 `2a418e6` 已推送，[Pages 工作流](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47625804492) 构建、部署成功。本地 Node 26 `npm run build` 通过，产物封面与源文件一致。
- 已在 https://zhaiyaotnt.github.io/prayer-devotion-app/ 打开灵修资源页；线上 `images/keller-prayer.jpg` 可作为 298×450 图片打开。未验证手机或已安装 PWA。封面再分发许可仍待核实。

## 最新发布 · 昼夜书页 Logo 已上线

- `main` 提交 `a10d586` 已推送；[Pages 工作流](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47625615282) 构建与部署成功。发布范围仅限 Logo，出版社封面继续保留在本地，未部署。
- 本地 `npm run build` 通过；浏览器打开 https://zhaiyaotnt.github.io/prayer-devotion-app/images/day-night-512.png 确认为 512×512 图片。未实测手机主屏幕；下一步可在手机上核对安装后的图标。

## 最新交接 · 昼夜与书页图标（本地，未部署）

- 已将新图标接入桌面侧栏、favicon、Apple touch icon 和 PWA manifest，更新离线缓存。母图为 `generated/day-night-book.png`。
- Node 26 `npm run build`、`git diff --check` 通过，核对构建产物 48、180、192、512 四种 PNG 尺寸；无自动测试命令。
- 复用 `vite --host 127.0.0.1 --port 5182 --strictPort`，浏览器可打开 http://127.0.0.1:5182/images/day-night-512.png ；截图未能渲染，未目视确认桌面侧栏或实测手机与 iOS 安装图标。下一步确认小尺寸识别度。

## 最新交接 · 《祷告》英文版封面（本地，尚未发布）

- 以 [Penguin Random House 的 ISBN 9780525954149 封面](https://images.penguinrandomhouse.com/cover/9780525954149) 替换资源卡片上的模拟封面；图片在本地提供，并加入 PWA 预缓存。未确认封面再分发许可，公开发布前需核对。
- Node 26 `npm run build` 和 `git diff --check` 通过，产物 JPEG 与源文件一致。未配置自动测试。复用 `vite --host 127.0.0.1 --port 5182 --strictPort`，在 http://127.0.0.1:5182/ 打开灵修资源并确认本地图片地址可显示 298×450 JPEG。截图工具未能渲染，未目视验证卡片、手机或 iOS PWA。

## 最新发布 · GitHub Pages 已上线

- GitHub CLI 授权成功，`main` 已推送至 `97b5969`（含功能提交 `f40f582`）；手动触发的 [Pages 工作流](https://github.com/zhaiyaotnt/prayer-devotion-app/actions/runs/47624974236) 构建、部署均成功。
- 在 https://zhaiyaotnt.github.io/prayer-devotion-app/ 确认笔记页只有「灵修笔记」「祷告事项」，并点击了《祷告》目录入口。新增五章已核对构建产物，未逐章检查线上正文；未测试手机或已安装 PWA。

## 最新交接 · 笔记双标签与《祷告》全十五章

- 笔记页仅保留「灵修笔记」「祷告事项」，没有删除既有收藏。纳入用户提供的第 01–05 章，沿用按章号排序、只展示伴读部分的资源目录。
- Node 26 的 `npm run build` 通过，已逐章核对产物包含五个标题及对应概览正文；项目未配置自动测试。复用 `vite --host 127.0.0.1 --port 5182 --strictPort`（http://127.0.0.1:5182/），在浏览器确认两个标签及切换；未验证手机或 iOS PWA。
- 已在本地提交 `f40f582`。`git push origin main` 因当前环境无 GitHub HTTPS 凭据而失败，未触发部署。下一步：授权 GitHub 后推送，手动触发 Pages 并检查线上目录。

## 最新交接 · 新建时不预选方法

- 首页无草稿时「开始新的灵修」打开未筛选的方法库；有草稿仍可续写或浏览全部方法。移除方法库顶部的自由灵修捷径，保留普通方法卡。未改保存、完成或历史记录。
- 复用 `vite --host 127.0.0.1 --port 5182 --strictPort`，在 http://localhost:5182/ 核对有草稿首页与方法库（15 张卡，自由灵修无单独入口）。无草稿分支按代码核对；未测手机或实体 iOS。Node 26 构建和 diff 检查通过，项目无自动测试命令。
- 下一步建议核实慕勒第一手材料，试做一则有出处的实例；本次未新增清单或网络资料。

## 最新交接 · 保存、完成与自由灵修

- 保存保留当前状态，完成写入本机后结束；列表与日历统一使用未完成／已完成，沿用原备份字段。有草稿仍可续写，无草稿的首页主按钮直接启动自由灵修；方法库顶部也能跳过选方法。
- 复用 `vite --host 127.0.0.1 --port 5182 --strictPort`，在 http://localhost:5182/ 实际测试首页直接进入自由灵修 → 保存 → 笔记显示未完成 → 再次打开并完成 → 本地保存确认。Node 26 构建、diff 检查通过，无自动测试命令；未验证桌面／手机视觉布局或实体 iOS。下一步建议核实慕勒第一手材料，试做一则有出处的实践实例；未新增祷告清单或历史资料。

## 最新交接 · 经文靠左与首页状态提示

- 首页经文与出处限制在横幅左半区。无草稿时显示「开始新的灵修」并提示先选方法；有草稿时在入口下显示最近草稿的本地编辑时间，不展示正文。
- 复用 `vite --host 127.0.0.1 --port 5182 --strictPort`；http://127.0.0.1:5182/ 核对草稿方法名与时间，http://localhost:5182/ 核对无草稿提示并点击进入 15 种方法。Node 26 构建与 diff 检查通过，无自动测试命令。截图工具未能渲染；未目视确认桌面和手机裁切，实体 iOS 未测。下一步：窄屏实机核对圣经留白与经文换行。

## 最新交接 · 首页经文及灵修入口

- 首页恢复书桌图上的诗篇 1:2 正文与出处，不显示「主题经文」。有草稿时主按钮带方法名并打开原笔记；无草稿时「开始写的灵修」只打开方法库，不默认选用收藏或最近的方法。
- 复用 `vite --host 127.0.0.1 --port 5182 --strictPort`。本地浏览器在 http://127.0.0.1:5182/ 点击续写进入路德草稿；在独立存储源 http://localhost:5182/ 点击开始进入未筛选的 15 种方法列表。两处均确认经文与出处可见。Node 26 构建、`git diff --check` 通过；项目无自动测试命令。下一步：手机检查较长方法名的按钮换行，实体 iOS 未测。

## 最新交接 · 今日灵修与方法卡片

- 首页移除主题经文区，保留书桌横幅。有草稿时显示「继续未完成的灵修」及方法名，「继续灵修」指向该草稿；无草稿时不显示续写按钮。「全部方法」打开未筛选的方法库。
- 方法卡仅展示名称和简介，标签留在详情，筛选逻辑未改。复用 `vite --host 127.0.0.1 --port 5182 --strictPort`（http://127.0.0.1:5182/），本地浏览器确认有草稿的首页文案、全部方法的 15 张无标签卡片，以及路德详情的 8 个标签。Node 26 `npm run build` 通过；无自动测试命令。下一步：手机端目视检查首页按钮换行及横幅裁切，实体 iOS 未测。

## 最新交接 · 四页配图与方法筛选

- 首页、资源页沿用书桌和书架，方法页与笔记页新增小径、纸笔横幅，两张新图已加入 PWA 壳缓存。方法卡保留文字，筛选默认只有一个按钮，收起后显示可移除的已选标签。祷告事项仅作产品建议，未改动笔记数据模型。
- 复用 `vite --host 127.0.0.1 --port 5182 --strictPort`（http://127.0.0.1:5182/）。本地浏览器验证「祈求代祷」筛选 15 → 3，收起后仅显示所选标签，移除恢复 15。Node 26 `npm run build`、`node --check public/sw.js` 通过；无自动测试命令。截图工具无法渲染，桌面、手机横幅裁切和实体 iOS 离线显示仍待目视确认。

## 最新交接 · 2026-12-05 · 按 UI_REDESIGN.md 改版

- 以根目录 `UI_REDESIGN.md` 和效果图为参考，重做首页为个人状态页：缩小主题经文、突出草稿续写或方法开始、从现有本地 Session 派生可切换月份的日历及选中日期记录。空日期不生成记录；日期记录可打开原笔记。收藏与上次阅读按本机状态显示。
- 统一暖纸色和梅紫色、字体层级、按钮与线性 SVG 导航图标。方法页用紧凑卡片、活动快捷筛选及活动／主题／范围独立筛选；范围按现有分类说明在 UI 中派生，不改 Profile ID 或持久化模型。方法详情调整为用法、大纲、参考经文、背景与底部操作。笔记卡片增加首段非空笔记预览，删除入口收进更多菜单。备份与恢复移到首页设置页。
- 发现上次经 GitHub 连接器推送的 `src/main.ts` 被工具输出截断；已从本地完整提交 `031277a` 恢复，并将完整 blob 单独提交到远端 `f39d593`。本地 `main` 已对齐该远端提交，当前 UI 改版仍为未提交工作区改动。
- `npm run build` 通过。浏览器检查 390px 首页与日历、320px 方法列表及筛选、1280px 首页与路德详情、设置页备份入口。日历跨月至 2027 年 1 月可用；在独立的 5181 开发源创建两段无文字的自由灵修，首页同日显示两条并保留空笔记。5181 的本地浏览器存储含这两条仅供验证的空记录。实体 iOS PWA、键盘遮挡、导入删除后刷新仍待验证。预览服务本轮使用 `http://127.0.0.1:5181/`。
- 干净的用户预览另开在 `http://127.0.0.1:5182/`，没有 5181 开发源的两条验证记录。下一步：检查导入删除后日历刷新与草稿恢复、手机键盘及实体 iOS PWA；根据视觉反馈调整，之后再决定是否推送改版。

## 最新交接 · 2026-12-05 · 移动导航与备份入口

- 将方法导航图标从 iOS 会显示为绿色 emoji 的 `✳` 换为文字符号 `✧`，颜色继续由导航 CSS 控制。
- 强化窄屏底部导航固定定位、层级及 iPhone 安全区适配，并为页面内容预留导航和安全区高度，减少导航遮挡。
- 移除侧栏与各页标题区的通用备份入口，只在「灵修笔记」标题区保留「备份与恢复」。
- `npm run build` 通过。首次默认端口启动报 `EPERM` 后，换用获准的启动方式后成功：5179 已占用，Vite 自动使用 `http://127.0.0.1:5180/`。在约 500px 手机宽度预览中确认图标为金色文字符号，滚动后底部导航仍固定在视口底边；笔记页标题有备份入口，首页没有。桌面视觉检查和实体 iOS PWA 检查仍未做。
- 首页设计讨论建议：保留主题经文作为视觉锚点；移除「浏览全部方法」与资源入口这类重复导航；把首页改成个人今日入口——有草稿时突出继续草稿，无草稿时提供从主题经文开始一次灵修；另显示上次操练/阅读的轻量续接信息（不展示笔记正文）。这样首页提供“接下来做什么”，而方法和资源浏览仍留在各自标签页。待与用户讨论后再实现。
- 复盘：`EPERM` 仅代表那次默认端口启动命令失败，不能据此判断 localhost 预览不可用；已把先查已有服务、换空闲端口并尝试可用启动路径的说明写入 `AGENTS.md`。
- 下一步：确认首页方向后调整；再在桌面与窄屏浏览器、可用时在已安装 iOS PWA 中检查固定导航位置、内容遮挡及备份按钮位置。

## 最新交接 · 2026-12-05 · GitHub Pages 已上线

- 已把 `main` 推送到公开仓库 `zhaiyaotnt/prayer-devotion-app`。按用户确认的范围发布完整 App，原书及拆章 PDF 均排除。检查 GitHub 上用于部署的 `1787d46` 文件树，49 个文件中没有 PDF。
- GitHub Actions 首次构建和发布成功，运行编号 `47610251773`。正式地址为 `https://zhaiyaotnt.github.io/prayer-devotion-app/`。浏览器验证首页与十章目录可打开，线上经文数据和 service worker 均返回 HTTP 200。
- 下一步在实体 iPhone 上验证安装、离线重开、笔记持久性及 JSON 恢复。旧本地网址的笔记可通过应用的 JSON 导出和导入迁移。后续应用更新需手动运行 Pages 发布流程。

## 最新交接 · 2026-12-05 · 准备首次推送

- 用户确认按现有内容立即发布到 `zhaiyaotnt`，无需等待版权核查，原书 PDF 必须排除。已初始化本地 `main`，暂存区检查通过。原书及拆章 PDF、构建输出和本地备份未暂存。
- 目标仓库尚未创建。现有 Git 凭据被 GitHub 拒绝，准备通过官方 GitHub CLI 登录后继续创建仓库、推送及验证 Pages。

## 最新交接 · 2026-12-05 · 发布账号与内容核查

- 用户指定 GitHub 账号 `zhaiyaotnt`。连接器确认登录账号一致，拟用仓库 `zhaiyaotnt/prayer-devotion-app` 查询返回 404。未创建仓库或发布站点。
- 核对部署范围。现有构建包含《祷告》第 6–15 章中文伴读及和合本简体全文。源书 PDF 不在构建产物中，也已加入 Git 忽略规则。GetBible 将实际使用的 `cus` 3.1 数据标为公版，Bible Gateway 将该简体译本标为美国公版。目标地区核查及十章伴读公开分发判断仍待完成。
- 下一步是确认公开版的内容范围，并在指定账号下落实目标仓库。若优先让本人试用完整 App，需选用有访问控制的 HTTPS 部署。此次未修改应用代码，沿用上一条交接中的构建和测试结果。

## 最新交接 · 2026-12-05 · GitHub Pages 发布准备

- 已确认应用可作为静态 PWA 托管。新增手动触发的 GitHub Actions 工作流，使用 Node 24 构建并只上传 `dist/`。新增 `.gitignore`，排除本地输出、源 PDF 和应用默认命名的笔记及备份导出文件。README 记录了启用 Pages、更新缓存和迁移本机笔记的办法。
- Vite 继续使用相对资源路径。Service worker 缓存升级为 v10，并按安装路径隔离，避免同一 `github.io` 域下其他项目的缓存被清除。
- 生产构建、工作流 YAML 解析及 service worker 语法检查通过。使用仅在 `/prayer-devotion-app/` 提供构建产物的本地服务器，验证了桌面 Chrome 中第 6 章、路德操练、经文读取和笔记保存，以及 390px 移动视口中的离线重开和笔记读取。同域其他应用缓存保留。未执行远程 Actions 或 iOS 实机验收。
- 尚未发布。工作目录没有本地 Git 仓库，也未找到可用的目标 GitHub 仓库。确认书籍伴读和经文的公开分发许可、确定目标仓库后，启用 Pages 的 GitHub Actions 来源并运行发布，再检查 HTTPS 地址和安装后的 iOS PWA。

## 最新交接 · 2026-12-05 · 方法大纲、章节往返与个人记录

- 方法标签移除「安静默观」。详情去掉通用经文提示句和通用应用说明，路德页面聚焦四重默想。顺序型大纲及各日课方案用编号与纵向连接线，开放型用不编号的主题标题，慕勒显示读经、默想、祷告可往返。实际操练仍使用原有引导。方法来源按钮显示《祷告》的章节。
- 资源显示「章节概览」「深入阅读」与书名、章号，源 Markdown 保留原文。相关灵修方法在对应小节之后显示；从方法进入章节时，章内固定的「返回原方法」恢复原详情位置和来源按钮焦点。
- 首页标注诗篇 1:2 为固定主题经文，增加《祷告》及上次阅读章节入口。收藏保留首页快捷入口，并归入「灵修笔记」的「收藏方法」子页。笔记筛选与结果数量各占独立行，修复窄屏相叠。
- 备份界面说明 JSON 含全部本机笔记、草稿、经文与方法收藏；可从本机选择 JSON、预览并确认恢复。Markdown 供阅读和留存，上次阅读章节单独保存在浏览器的设置中。离线缓存更新到 v9。
- 验证通过。生产构建、1440px 和 390px Chrome、320px 标签布局。核对十章正文及中文显示标题、所有来源锚点与返回按钮、方法编号、首页收藏/上次阅读、笔记筛选结果间距、17 条 Session 启动路径、旧快照、离线重开及空白环境备份恢复。预览使用 `http://127.0.0.1:5179/`。
- 下一步仍是在稳定 HTTPS 源上用已安装的 iOS PWA 验证实际设备行为，并在发布前审查书籍伴读与经文数据的公开分发权限。

## 最新交接 · 2026-12-05 · 灵修资源、方法标签与首页调整

- 复核灵修资源第 06–15 章，生产页面正文、标题和列表与现有 `chapters/CHAPTER_*.md` 的阅读部分逐项相符。对比 `chapters/old/` 中的 Summary 与 Deep Dive（去除空白和 Markdown 标记），第 06 章一致，第 08 章新版多约 9%，第 07、09–15 章新版少约 12%–37%。本次未修改任何章节源文。
- 导航现为「灵修资源」「灵修方法」；列表区名为「方法库」。单一「方法标签」筛选可多选，按任一所选标签匹配，点「全部」可清除选择。范围分类已移除。收藏可从详情维护并在首页打开。
- 全部 15 个方法增加来源明确的背景和常开大纲。来源、可选提示、分支与范例直接显示，Session 也移除分步标签及折叠。首页保留经文、草稿续写，提供浏览全部方法和自由灵修的快捷入口，收藏按本机实际选择显示。
- 各页面使用更明显的衬线标题和无衬线正文。主题改用深梅紫 `#4C3B56`、暖米白 `#F8F6F0` 和少量原金色点缀，应用图标同步。移除了右上斜箭头，离线缓存升级到 v6。
- `npm run build` 通过。生产版 Chrome 验证 1440px 与 390px，另查 320px 方法库无横向溢出。逐章核对 10 章；检查标签多选与重置、首页快捷入口、15 个详情大纲与收藏。全部 17 条 Session 启动路径再次通过保存、重开，确认离线草稿、旧快照及 JSON/Markdown 导入导出行为。预览使用 `http://127.0.0.1:5179/`。
- 下一步仍是在稳定 HTTPS 源上用已安装的 iOS PWA 验证实际设备行为。公开发布前需完成伴读书籍与经文数据的授权审查。

## 最新交接 · 2026-12-05 · 第 06–15 章与属灵操练 V1

- 书斋已接入新版 `chapters/CHAPTER_06.md` 至 `CHAPTER_15.md`。按 Markdown 原顺序显示来源、Summary、Deep Dive、原著小标题、列表及正文；相关操练链接位于正文后的独立区域。开发者说明与 Profile 设计留在章节文件中。
- 当前有 13 个清单方法、已有的加尔文预备心及自由灵修，共 15 个入口。完整 ID、版本、来源、三维标签和引导见 `src/profiles.ts`。共新建 8 个方法，更新 7 个已有入口（含自由灵修）。仓库原先没有慕勒定义。主题式赞美与感恩沿用 `matthew-henry-scripture-prayer`；Lewis 的引导收入该方法，原独立入口退役，历史 `lewis-pleasure-to-praise` 记录继续按快照打开。
- 分类按操练内容、重点与范围筛选，收藏存于本地。凯勒每日灵修的 `starter`、`morning`、`evening` 分别启动独立 Session，保留晚祷的五项专属引导。灵修笔记按开始日期分组，每段有独立 ID，支持按日期及方法筛选。旧 IndexedDB 结构及 schemaVersion 1 保持兼容；JSON 同时备份收藏，Markdown 导出含方案和引导。
- 验证通过。Apple Silicon Node 26 的 `npm run build`；生产版 Chrome 1440px 与 390px 移动视口；逐字核对 10 章的正文节点及顺序，验证每个来源的锚点和返回入口。实跑全部 15 个入口及 3 个日课方案，共 17 种启动路径，均可操练、写入、保存并重开。验证主祷文与路德在单页显示引导、欧文「享受／呼求」分支、手动经文、独立主题赞美、预备心结束后再开始、提前结束、同日记录、日期与 Profile 筛选、收藏与离线草稿重开。
- JSON 与 Markdown 导出通过。JSON 在空白浏览器存储中恢复 17 条记录及收藏；重复备份跳过相同记录，同 ID 的不同内容各自保留，旧 Lewis 快照可打开，无效备份被拒绝。本地预览使用 `http://127.0.0.1:5179/`，测试笔记使用隔离浏览器资料。
- 下一步：在稳定 HTTPS 源上用安装后的 iOS PWA 实机验证首次启动、离线重开、持久性与备份恢复。本环境无可用 iOS 模拟器，390px 测试使用 Chrome。书籍伴读及经文数据的公开发布权限、目标地区许可审查仍待完成。第 06 章按本次提供的新版 Markdown 导入，未另做原著复核。

## Latest handoff — 2026-12-05 · Source summaries for Chapters 13–15

- Added `chapters/13.md`, `chapters/14.md`, and `chapters/15.md`, each following Summary / Deep Dive with source-paraphrase attribution and physical source-PDF page references. The summaries are somewhat fuller and use varied structures: Chapter 13 contrasts free forgiveness and its cost, Chapter 14 tabulates the three petition forms, and Chapter 15 combines a five-part framework, Psalm-prayer methods, and short/long daily plan comparisons.
- Chapter 15 reflects the source’s account of George Müller’s Scripture meditation and prayer ordering; it does not convert source questions into a new App profile. No sample prayers, unsupported quotations, or auxiliary questions were invented.
- Updated `chapters/README.md` with source titles and physical page ranges. Visually checked the title and final pages of each split PDF; page counts/ranges agree with the chapter index. No App code changed; production build was not run for this Markdown-only update.
- Next: user review of Chapters 13–15; only then decide whether any material should be integrated into the App Library or profiles. Public distribution still requires book/Bible rights review.

## Latest handoff — 2026-12-05 · Chapter 12 praise profiles

- Added three Chapter 12 practice profiles: `cranmer-collect` (five-part collect structure), `matthew-henry-scripture-prayer` (five open Bible-prayer themes with user-selected CUVS scripture), and `lewis-pleasure-to-praise` (from ordinary enjoyment to adoration). Their prompts paraphrase the source descriptions; no sample prayers or auxiliary questions were added. Profiles show source attribution and links back to Chapter 12.
- Integrated source-paraphrase pages for Chapters 11 and 12 in the Library. Chapter 11 remains without a new profile because the source explains seeking God’s face but does not prescribe a distinct sequence. Chapter 12 summarizes Lewis’s account of praise and links each of the three profiles to its relevant section.
- Updated `PROFILE_EXAMPLES.md`, `chapters/12.md`, and implementation notes to keep the editorial arrangement and historical source boundary clear.
- Verification: `npm run build` passed with Node 26 arm64. Desktop UI confirmed all three cards, Matthew Henry and Lewis method details, and navigation from Matthew Henry’s source link to Chapter 12; Lewis’s guide is labeled `祷告引导`. The app is left on the Lewis profile details at `http://127.0.0.1:5174/`. Mobile/iOS PWA checks remain outstanding.

## Latest handoff — 2026-12-05 · App chapters 9–10 and source notes 11–12

- Integrated Chapters 9 (*The Touchstones of Prayer*) and 10 (*As Conversation: Meditating on His Word*) in the Keller book directory and chapter reader. Chapter 9 uses a four-row comparison table for the ten touchstones; Chapter 10 presents Owen’s three movements as an ordered sequence. These are content layouts, not invented prayer prompts.
- Removed source-PDF page references from the App’s Chapter 7 and 8 attribution notes and added the English chapter titles. App chapter source notes for 9–10 name the book and chapter, with no PDF page numbers.
- Added source-grounded Chinese paraphrase drafts for Chapters 11 and 12 at `chapters/11.md` and `chapters/12.md`. Chapter 12 includes a table summarizing Cranmer’s collect structure; Chapter 11 stays in prose. Updated the chapter PDF index. The Markdown drafts retain physical PDF page pointers for editorial verification; these do not appear in the App.
- No sample prayers, invented scripture quotations, or auxiliary questions were added. Attribution distinguishes source paraphrase from original wording. Rights and licensing review remains necessary before distribution.
- `PATH="/Users/Mia/.local/opt/node-v26.13.1-darwin-arm64/bin:$PATH" npm run build` passed. Next: visually inspect Chapters 9–10 in the open desktop app, then obtain user feedback. Chapters 11–12 are not yet in the App; mobile and installed iOS PWA checks remain outstanding.

> Update this file at the end of each work session. Keep the latest status and next actions at the top; append dated notes when a milestone changes.

## Latest handoff — 2026-12-05 · App Library chapters 7–8

- Replaced the old short Chapter 7–8 placeholders in `src/chapter.ts` with source-aligned Chinese paraphrases following Chapter 6’s Summary / Deep Dive structure. Chapter 7 now covers Calvin’s four rules, the grace coda, access to the Father through Christ, and Torrey’s closing illustration; Chapter 8 traces each petition, the closing doxology, and communal prayer. Both pages identify the English source title and source PDF physical page range.
- Kept the existing Chapter 7 Calvin profile and Chapter 8 Lord’s Prayer profile links. No new steps, sample prayers, scripture quotations, or auxiliary questions were added. Updated `chapters/07.md` to include Chapter 7’s final illustration so it matches the app companion.
- `npm run build` passed with Node 26 arm64. The desktop app was opened through the book directory and both chapter pages were visually checked; Chapter 8 is left open at `http://127.0.0.1:5174/` for review. Chapters 9–10 remain Markdown only and are not in the app directory.
- Next: review the wording and depth of 07–08; revise based on feedback. Then decide whether to integrate 09–10. Mobile and installed iOS PWA checks remain outstanding.

## Latest handoff — 2026-12-05 · Home polish, record persistence, and chapters 7–10

- Removed Home’s “最近记录” panel and its `01 — 03` hero marker. Psalm 1:2 is displayed as three separate lines; quick start remains as the sole Home section. Strengthened method-card and guided-prayer prompt headings, including mobile sizing.
- Hardened editing persistence: title/note inputs now update the current session immediately; pending input is saved before the scripture picker rerenders the page; saves write a snapshot under the same session ID. In a separate local origin, created and saved a scripture-free Free Devotion, reopened it, selected Genesis 1:1, and saved; the Journal still showed exactly one record, now with the reference. The reported duplicate was not reproducible in the current build.
- Created [chapters/07.md](chapters/07.md) through [chapters/10.md](chapters/10.md) from the corresponding supplied chapter PDFs. Each file follows Chapter 6’s Summary / Deep Dive structure, includes source physical-page pointers, and separates source paraphrase from App practice associations. No prayer examples or auxiliary questions were added. PDF chapter title pages and page counts were visually checked; source titles and ranges are listed in `chapters/README.md`.
- Cleaned the mismatched Chapter 6 profile tables by removing the extra app-authored auxiliary-question cells, consistent with the existing content-integrity decision. `AGENTS.md` continues to require this handoff update after each work session.
- Verification: `npm run build` passed using Node 26 arm64. Desktop browser showed the updated home with no recent-records panel or hero index. The original app remains open at `http://127.0.0.1:5174/`. Narrow mobile and installed iOS PWA behavior remain unverified. The new chapter Markdown is in the resource folder but has not been integrated into the app’s Library pages.
- Next: verify the new heading and three-line verse at narrow mobile width; if desired, integrate the checked chapters 7–10 into the app Library. Resolve book/Bible licensing before public distribution.


## Latest handoff — 2026-12-05 · Home, resources and session layout

- Home hero now displays the supplied Psalm 1:2 wording with the reference; removed the “无需准备好答案” copy. Home quick-start label is “选择一种方法开始”; navigation label is “今日灵修”.
- Library keeps the current book card visually unchanged and makes it open a dedicated book page containing the chapter directory. The directory is no longer on the Library landing page; book and chapter data are structured per resource for future additions.
- Session scripture start/end selectors now each occupy a full row, with a wider book-name column. Session headers prominently show the method name; open prompts are labeled “祷告引导” and no longer get star markers. All reflection textareas use the full section width. Replaced “自由祷告 / 其他记录” with “更多灵修笔记”.
- Journal tab and page heading use “灵修记录” / “我的灵修记录”. The list keeps date/time at left, scripture as the primary title, and method/status below.
- Production build passed. Browser checked the Psalm home hero, resource card → chapter directory, and journal/session layout. App remains open on the unchanged book card.
- Next: check the new layouts at narrow mobile widths; iOS installed PWA behavior remains pending device availability.

## Latest handoff — 2026-12-05 · Navigation and practice journal

- Renamed the Home navigation item to `今日灵修` (four Chinese characters).
- Removed the redundant “查看方法详情” card label and diagonal resource arrows. Added `自由灵修` to the method catalog; its detail page states that CUV scripture selection is optional, and free sessions retain the existing local scripture picker.
- Reworked Journal records to show date/time at left, scripture reference as the main title, and method plus draft/saved status as the subtitle. When no scripture is selected, a user title is shown if present, otherwise `未选经文`.
- Browser checked the method catalog, Free Devotion detail, and Journal hierarchy. Production build passed. App is open on the method catalog.
- `AGENTS.md` now requires updating this handoff at the end of every task/session. Remaining: verify narrow mobile layout and iOS installed PWA behavior when available.

## Latest handoff — 2026-12-05 · Method cards and resource links

- Replaced the long method list with separate method cards and focused detail pages. Each card opens full editorial prompts and an action to start practice.
- Added direct links from each method card/detail to its supporting Chapter 6 or 7 resource section; Chapter 6 cross-links now open the related method detail.
- Verified the catalog, Luther detail page, and its Chapter 6 resource jump in the desktop browser. `npm run build` passed. The app remains open on the method catalog.

## Latest handoff — 2026-12-05 · CUV passage selection and content integrity

- Removed app-authored prayer examples and auxiliary questions from the three Chapter 6 profiles and their seed content. Remaining method prompts are labeled as editorially organized guidance, not source quotations.
- Added local CUVS scripture data and start/end selectors for book, chapter and verse. Chosen passage text appears as a quotation; Matthew 6:9–13 is the editable default for Lord’s Prayer expansion. Data provenance is in `public/bible/SOURCE.md`; target-territory rights review remains a release gate.
- Luther’s fourfold meditation and Lord’s Prayer expansion show all prompts on one page. Raised method card, source and scripture text sizes, including mobile rules. Service worker caches the Bible data.
- Bumped the three Chapter 6 profiles to version 4 so new sessions store the revised prompts. Production build passed with `npm run build`.

## Latest handoff — 2026-12-05 · Chapter 6 app sync

- Synchronized the Library’s Chapter 6 title and Summary/Deep Dive text with the checked `chapters/06.md` paraphrase; removed the unsupported “1535” detail from the app copy.
- Kept all three Chapter 6 methods available and linked: Luther fourfold meditation, Augustine’s open principles, and Lord’s Prayer expansion. Profile cards show source attribution and label prompts as editorially organized guidance, not historical quotations.
- Profile versions were subsequently updated; see latest handoff above. New sessions store the version and prompt snapshot; existing sessions retain their saved prompt snapshots.
- Build and automated tests were not run for this update.

## Latest handoff — 2026-12-05 · Chapters 7–8

## Latest handoff — 2026-12-05 · Chapter 6 content and profile update

- Updated the Chapter 6 resource to follow the expanded `chapters/06.md` structure: `内容提要` and `深入回顾`, with fuller Augustine and Luther chapter points and linked method entries. No reader-application section or editorial practice note is shown.
- Added `lords-prayer-expansion` as a fourth book-derived profile, categorized `单项祷告` and `主祷文展开`. It includes seven prompts and defaults to Matthew 6:9–13. Example prayers have since been removed; see latest handoff above.
- The Chapter 6 resource links its Augustine, Lord’s Prayer, and Luther methods directly to the method catalog. Method cards remain actionable through their `开始操练` buttons; new sessions copy the profile's scripture default and prompt snapshot so saved practice instances can be revisited and edited.
- Production build passed with the documented ARM64 Node 26 path. Desktop UI check confirmed the expanded chapter resource, method categories, new profile, prompts, and examples entry. Mobile and installed iOS PWA remain unverified.
- Next: verify the full guided-session and export/import flow on desktop and a narrow mobile viewport; compare content against an authorized book copy and resolve licensing before public release.

## Previous handoff — 2026-12-05 · Chapters 7–8

- Library now lists and opens chapters 6, 7 and 8. Chapters 7 (*Rules for Prayer*) and 8 (*The Prayer of Prayers*) are concise editorial companion notes, with their unverified-against-Keller status stated in the app.
- Added the open-ended `calvin-prayer-orientation` profile, linked from chapter 7 and supported by two clearly illustrative examples. It is not presented as a rigid Calvin or Keller sequence.
- Chapter 7 is cross-referenced to Calvin, *Institutes* III.20.4–16; the public book catalog confirms the chapter titles. Chapter 8 contains no scripture text.
- Updated `IMPLEMENTATION_NOTES.md` with source and licensing limitations. Keller's chapters still need comparison with an authorized copy before public release.
- Node 26 ARM64 was already installed at `~/.local/opt/node-v26.13.1-darwin-arm64`; it was missing from the Codex shell's `PATH`. Prepending that directory resolves `node` and `npm` to ARM64/npm 11.20.0. `npm run build` now passes.
- Desktop preview confirmed the chapter directory, Chapter 7 detail, source links, and the new Calvin profile. Narrow mobile and installed iOS PWA behavior remain unverified.
- `README.md` now documents the existing local Node path and PATH command. Next: test the responsive mobile layout when a viewport emulation path is available; iOS PWA still needs a physical device and HTTPS origin.

## Latest handoff — 昼夜思想

- The app is now 昼夜思想 / 我的灵修指引, with 今日、书库、方法、操练 navigation. Reading text and controls are larger on desktop and mobile.
- `src/chapter.ts` contains the expanded Chinese companion based on `chapters/06.md` (not verified quotations). Its method buttons focus the corresponding profile in 灵修方法 without creating a session. `src/reading.css` contains the reading scale and table styles. IndexedDB and backup schema are unchanged.
- TypeScript and static checks of both chapter targets passed. No automated test script is configured. Production build and visual checks remain pending: the available bundled arm64 Node runs TypeScript but macOS rejects Rollup’s native module due to differing signing teams. Next: use a standalone arm64 Node, build, and check both chapter links and reading sizes on desktop and phone.

## Previous status — 2026-12-05

The MVP implementation is in the workspace. It has **not yet been successfully built or visually tested**. The latest environment check still resolves `node` to `/usr/local/bin/node`, an x86_64 executable on an arm64 Mac. `node -p 'process.arch'` fails with `Bad CPU type in executable`. A request to `http://localhost:5173/` also failed because no Vite server was listening at the time of the check.

`node_modules/` and `package-lock.json` are present, but their presence does not prove that the app builds or that the current Node runtime can execute Vite.

## What is implemented

- Vite + TypeScript app scaffold with Chinese-first, responsive PWA navigation: Home, Library, Practices and Journal.
- Chapter 6 companion draft based on the supplied `chapters/06.md`, labeled as unverified and not presented as a quotation.
- Luther fourfold ordered practice, Augustine open-ended themes, and Free Devotion.
- Earlier seed examples were removed; see latest handoff for content-integrity decisions.
- Scripture passage ranges now resolve against locally bundled CUVS data; see latest handoff.
- IndexedDB session drafts and history, autosave, resume, profile prompt snapshots, focused prayer view, JSON backup/import preview, conflict copy retention, Markdown export and deletion controls.
- Service worker caches the built app shell/assets; personal notes stay in IndexedDB.
- Opening `index.html` directly by `file://` shows a startup explanation. Run through Vite instead.

## Important files

- `AGENTS.md` — project instructions.
- `DESIGN.md`, `PRODUCT_CONTEXT.md`, `chapters/06.md`, `PROFILE_EXAMPLES.md` — supplied product/content sources. They are at repository root; there is no `docs/` directory.
- `src/main.ts` — app flow, profile definitions, session persistence and import/export.
- `src/style.css` — responsive visual design.
- `public/sw.js`, `public/manifest.webmanifest` — PWA support.
- `IMPLEMENTATION_NOTES.md` — deviations, privacy boundary, content/licensing release gates and testing limits.
- `README.md` — local run instructions and Node troubleshooting.

## Next actions

1. Fix the shell runtime. Install/activate macOS Apple Silicon **arm64** Node from the [official Node.js download page](https://nodejs.org/en/download/). Open a new terminal and verify:

   ```sh
   type -a node npm
   file "$(command -v node)"
   node -p 'process.arch'  # must print arm64
   ```

   If the old `/usr/local/bin/node` still wins, adjust `PATH` so the arm64 installation appears first and run `hash -r`.

2. From the project root, run `npm install`, `npm run build`, and `npm run dev`; open Vite's `http://localhost:5173/` URL (not `file://`). Check browser console if the page does not render.
3. Verify the full flow: start Luther → add a scripture reference → use/skip steps → reload/resume → JSON export/import on another browser profile → Markdown export. Also check Augustine without scripture, Free Devotion without scripture, duplicate and conflicting imports, and invalid backup rejection.
4. Check desktop and narrow mobile layouts. For installed iOS PWA and offline behavior, use a stable HTTPS origin; this was not tested in the previous session.
5. Keep the content release gates in `IMPLEMENTATION_NOTES.md`: verify Chapter 6 and the full book TOC against authorized sources; review copyright and Bible translation licensing.

## Architecture/content notes

- Raw IndexedDB API is used behind small persistence functions rather than Dexie, to avoid adding a runtime dependency in the initially empty repo.
- Profile configuration is currently centralized in `src/main.ts`; there is no custom profile editor.
- Only Chapter 6's known title is shown. Other titles are withheld until the book's full TOC is verified.
- No backend, account, analytics, runtime AI or automatic sync. Browser storage can be cleared/evicted; backups are plaintext and may contain sensitive notes.

## Previous session handoff

The prior session implemented the MVP and documented unresolved content/licensing issues. A direct `file://` opening showed blank because browsers do not run Vite's TypeScript entry that way; a static startup hint was added. The user then reported `env: node: Bad CPU type in executable`; diagnostics confirmed the old Intel Node remains active. The current session did not manage to start Vite or complete a build.
