# Personal Devotional App — MVP

> 2026-12-08 更新：原 MVP 的纯本地、无账号范围已由 `PRODUCT_CONTEXT.md` 中的可选 Google 登录与 Firestore 同步决定取代。下文保留为原始设计记录。

## Product
A Chinese-first, scripture-centered, practice-oriented personal devotional PWA. Home plus three independent modules: 书斋 Library, 属灵操练 Practices, 灵修笔记 Journal.

- Home: start a session, continue draft, browse methods and resume reading; recent notes should not expose sensitive text by default.
- Library: books, letters, articles, sermons and original practice notes. Preserve original part/chapter order and argument. Summary and Deep Dive may vary in depth. MVP: Keller's *Prayer: Experiencing Awe and Intimacy with God*, original table of contents, only chapter 6 populated; other chapters visibly unavailable, not empty pages. Verify TOC before release.
- Practices: reusable PracticeProfile definitions, with overview, sources, flow, template, guidance and 2–3 examples per published method. MVP: Luther, Augustine and free practice. Official methods link to existing library entries or original design notes; many-to-many links, no mandatory one-to-one mapping.
- Journal: select profile or scripture first, or start free practice. Scripture optional depending on method. Render prompts from configuration; notes optional, skip/revisit steps, enter focused prayer whenever desired. Pure meditation need not end with a separate prayer step. Autosave drafts, resume, edit and browse history. Examples are read-only seed content, never prefill personal answers without explicit action.

## Technical direction
Vite + TypeScript, responsive PWA; framework choice may follow existing repo. Static Markdown/JSON for resources and official profiles. Use IndexedDB via Dexie behind a repository interface. No backend, account, cloud database, analytics or runtime AI. Service worker caches app shell and static content; safe update flow must preserve drafts. Stable deployment origin is important.

Bible: bundle a complete appropriately licensed Chinese translation as static data, split by book; parse reference input and offer book/chapter/verse picker, multiple passages and manual text. Cache for offline access. Do not distribute unverified translation data; if license unresolved, implement against clearly labeled test fixtures and manual input until approved. Keep translation ID and reference with saved sessions.

Models: Resource (original hierarchy), PracticeProfile (id, version, sources, scripture requirement, flow layout, steps, prompts), PracticeExample (profileId, passages, illustrative answers), DevotionalSession (UUID, timestamps, profile snapshot, scripture references/text, notes keyed by stable prompt IDs, status), settings. Profiles support ordered or open layouts, optional prompts and free text. Source links should target stable resource/section IDs. Preserve historical template snapshots.

## Local data and backup
Autosave with visible saved/error state. Request persistent storage when appropriate; denial is not fatal. IndexedDB is browser-managed, not guaranteed permanent. JSON export includes schema version, sessions, settings and any supported personal records. Import validates before writing, previews changes, deduplicates identical IDs/content and preserves conflicting versions; never silently overwrite. Use transactional import. Markdown export is human-readable, not restore format. Warn that exports are plaintext and may contain sensitive content. Backup reminder in app; allow deletion with confirmation. No automatic sync in MVP; repository boundary should permit a future optional sync provider without implementing one now.

## UX
Warm ivory #F8F6F0, forest green #29483C, muted gold #AD925D; accessible contrast, quiet editorial typography, generous whitespace. Mobile bottom navigation, desktop side navigation. Focused prayer view displays scripture, prompts and user's own notes without form clutter. No timers required, scores, streaks or completion pressure. Chinese primary language, English terms when helpful.

## Acceptance
A user can read chapter 6, open either profile, select scripture, practice without answering every prompt, save/resume offline, reload without losing notes, export JSON and restore on another device, and export readable Markdown. Test free practice without scripture, open vs ordered profiles, duplicate/conflicting imports, invalid backup, storage failures, and app updates. Verify no personal data leaves device. Test mobile layout and document actual iOS persistence/install behavior rather than promising durability.

Out of scope: remaining chapters, custom profile editor (model should permit future support), worship library, reading plans, account, automatic sync, runtime AI. Content and Bible license review remain release gates.
