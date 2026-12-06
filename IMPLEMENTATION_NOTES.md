# 实施说明

## 灵修资源与灵修方法

- 灵修资源从 `chapters/CHAPTER_06.md` 至 `chapters/CHAPTER_15.md` 读取章节，保留小标题、列表和论述顺序。Summary 和 Deep Dive 在阅读界面显示为「章节概览」和「深入阅读」。相关方法链接出现在对应段落之后，来自方法页的访问可返回来源方法。
- `src/profiles.ts` 是当前 Profile 配置。来源链接定位到各章相关小节；编辑引导、来源和参考用法分别呈现。现行界面把操练内容与重点整理成可多选的「方法标签」，按任一所选标签匹配。
- 书斋稿与操练设计的关系见 `chapters/PROFILE_RECOMMENDATIONS.md`。Session 沿用 `chapters/PROFILE_DESIGN_AND_USAGE.md` 的独立启动规则。筛选采用本次确认的方法标签，以取代旧三维筛选。每段 Session 对应一个 Profile；凯勒每日灵修的三种方案各自启动一条 Session。
- 亨利沿用 `matthew-henry-scripture-prayer`，新版范围为主题赞美与感恩。Lewis 的方法现为其中的可选提示，旧 `lewis-pleasure-to-praise` 记录可按原快照打开。

## 本地数据

- IndexedDB 沿用原数据库、Session ID 和 schemaVersion 1 的备份格式。每条 Session 保存创建时间、Profile 版本、引导快照、经文和笔记；如有预设，同时保存其 ID 和名称。
- JSON 保留全部笔记、草稿、所选经文及收藏，可在「备份与恢复」中从本机导入。导入事务保留同 ID 的不同内容并跳过相同版本。Markdown 供阅读。导出文件为未加密的纯文本。
- 经文来自 `public/bible/cuvs.json`；数据来源见 `public/bible/SOURCE.md`。欧文三阶段默想也接受用户自行输入的经文。
- 服务工作线程缓存应用外壳、构建后的资源和本地经文数据。操练记录保存在 IndexedDB，应用没有后端、账户、分析服务或运行时 AI。浏览器管理本地存储，可能清除数据。

## 发布前核查

- 书籍伴读和经文数据仍需完成公开发布的权利与目标地区审查。`chapters/README.md` 提供所用章节 PDF 的位置及页码。
- 桌面 Chrome 与移动视口的验收结果见 `HANDOFF.md`。需在稳定 HTTPS 环境以安装后的 iOS PWA 复核首次打开、离线重开、笔记持久性和备份恢复。
