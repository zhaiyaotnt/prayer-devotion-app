# 每日灵修资料来源与许可记录

## 每日默想基督生平

- 作者与原书：J. R. Miller, *Come Ye Apart: Daily Morning Readings in the Life of Christ*，初版 1887。Grace Gems 数字页标为 *Daily Bible Readings in the Life of Christ*, J. R. Miller, 1890。
- 主要转录来源：[Grace Gems 完整文本](https://gracegems.org/Miller/daily_bible_readings.htm)，书目入口为 [J. R. Miller 作品列表](https://gracegems.org/Miller/BOOKS.htm)。Grace Gems [版权政策](https://gracegems.org/19/literature.htm)称站内几乎全部资料属公版，并鼓励以各种方式使用。
- 索引校对：Grace Gems 网页有两组重复日期。根据 Internet Archive 的 1909 扫描文本层（馆藏 ID `bwb_S0-ADX-303`，原书第 94、95 页及第 253、272 页）将 “The First Disciples” 归于 3 月 25 日，将 “The Beggar’s Escort” 归于 9 月 21 日。网页缺少 1 月 31 日、4 月 4 日和 6 月 3 日，依同一馆藏扫描文本层补入相应条目。
- 正文版本：366 篇正文以 Grace Gems 现代化网页转录为主；以上三篇缺文取自 1909 扫描本 OCR 文本层。OCR 中可直接辨认的断字、首字母遗漏和少量明显识别错误已作规范化；该三篇尚未逐页对照扫描图像，故保留 OCR 转录来源说明。
- 许可依据：原著属于公版作品，Grace Gems 政策也明确鼓励再利用。数字转录中的现代化措辞来自该站文本，不宣称是对 1887 初版的逐字校勘本。
- 提取方式：`scripts/import-daily-devotionals.py` 读取 Grace Gems 保存的 Windows-1252 HTML，按日期标题提取标题、经文引文、引用和正文段落；日期差异及补录条目记录在 `scripts/miller-scan-supplement.json`。正文打包到 `public/data/miller_come_ye_apart_text.json`，简化索引在 `src/miller_come_ye_apart_index.json`。

## 每日亮光

- 原书：Bagster 家族编纂，*Daily Light on the Daily Path*，按每日早晚主题编排经文，不含灵修评论。
- 采用数据：CrossWire SWORD `Daily` 模块 1.0（2002-01-01），模块信息页称书名为 Jonathan Bagster’s *Daily Light on the Daily Path*。模块配置明确标注 `DistributionLicense=Public Domain`、`Public Domain -- Copy Freely`，原始 `TextSource` 为 bf.org。
- 来源链接：[CrossWire 模块说明与许可](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Daily)，[CrossWire 模块下载目录](https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Daily.zip)。CCEL 页面仅用来核对早晚编排和无评论的书籍描述，未复制 CCEL 文件。
- 提取方式：从 SWORD 模块 `daily.idx`/`daily.dat` 的 366 个日期记录读取 `<scripRef passage>` 属性，按原来的组序及引用顺序解析为书卷、章、节；将连续节合并为范围，非连续经文仍依原顺序分开。保留原始 passage 字符串作为 `sourceReference`。数据打包在 `public/data/daily_light_index.json`，启动时由应用从本地静态文件加载。
- 中文经文：页面和 Session 使用项目已记录的简体和合本数据（[来源记录](public/bible/SOURCE.md)），不把 SWORD 模块内的英文 KJV 经文文本复制到应用。

## 离线与运行时

两份资料均随应用静态打包并列入 Service Worker 缓存清单；加载时只读取同一应用路径下的 JSON，不新增服务端或外部运行时 API。
