# Product context / final decisions

## 2026-12-08 可选账号与云端资料的新决定

用户要求增加可选 Google 登录。访客继续只在设备本地保存个人资料；登录用户的笔记、祷告事项和收藏同时留在设备与 GCP Firestore，同一账号在其他设备登录后读取同一份云端资料。用户明确接受运营方凭项目权限可读取云端个人资料，不再维持原先“运营方无法读取笔记”的保证。首次登录的访客资料不自动上传，由用户主动导入。旧版 MVP 的“无账号、无云端数据库”及下文相应隐私表述已被此决定取代。

The project began as a companion to Timothy Keller's *Prayer*, then expanded into a personal devotional companion. The MVP app Library remains Chapter 6-centered. The user separately requested source-checked companion Markdown for Chapters 7–10; those working documents do not imply app integration or publication.

- Practice-driven product, source-driven Library. Keep a book recognizable as that book: original structure, titles, order and argument. Selective coverage is fine; do not reorganize the book around our profiles. Ideally explain both theory and practical teaching where the source supports them. A resource need not produce a profile.
- Library is knowledge; Profile is reusable guidance; Session is an instance; Journal is personal history. Links are bidirectional and many-to-many. A published profile must have a traceable library source or original design note, not necessarily a new entry. Future personal profiles may simply record their rationale and optional sources locally.
- The user requested source-checked Chinese companion Markdown for Chapters 7–10, following Chapter 6. This extends the original Chapter 6-only preparation scope for source files; it does not itself mean those chapters are integrated into or published from the app Library.
- Reading, meditation and prayer are intertwined but independently usable. Profiles can be comprehensive, prayer-only (e.g. future ACTS), meditation-only (e.g. future Müller research), open-ended or custom. Worship may eventually be a step, not a separate MVP subsystem.
- Learning a method intentionally helps develop habits; the method serves prayer, not vice versa. No mandatory answers, rigid completion, spiritual scores or claims that a method guarantees an experience of God. Writing is optional and not a substitute for prayer. Examples illustrate possibilities, not correct answers.
- Luther is a structured practice; Augustine offers principles rather than a prescribed sequence. Do not force both into the same questionnaire. A profile can have optional prompts and a focused view for actual prayer.
- Privacy is essential for honest reflection. No account required; no operator-accessible journal. Local browser storage is not a user-managed file, so backup and restore are first-class. Manual transfer is not automatic sync. Future personal-cloud or encrypted sync may be explored separately; neither is approved for MVP.
- AI assists authoring and review of static materials, not personal spiritual direction or runtime note processing. Clearly distinguish source teaching, editorial explanation and original application. No fabricated quotes or pages; verify sources and copyright before public release.
