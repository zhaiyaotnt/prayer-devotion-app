# Codex project instructions

Read `DESIGN.md`, `PRODUCT_CONTEXT.md`, `chapters/CHAPTER_06.md` and `PROFILE_EXAMPLES.md` before implementing. The design and context are the current product decisions; the chapter and profiles are seed content, not verified quotations.

Build a working vertical slice first: Library → Luther profile → choose scripture → guided session → save locally → export/import. Then add Augustine and free practice. Inspect the existing repository before choosing implementation details; avoid unnecessary dependencies and premature abstractions. Keep content configurable and personal data local. Never send notes to servers, analytics or AI. Do not invent scripture text, source quotations or licensing claims. Document unresolved content/licensing issues and test on mobile and desktop, including iOS installed PWA when available.

## Content integrity

- Do not write invented prayers, sample responses, source quotations, or auxiliary questions into the app or chapter profiles. Keep only source-grounded content; label any app-authored guidance as editorial prompts, not historical quotations.
- Scripture text must come from the bundled, source-documented translation data or be supplied by the user. Preserve the translation wording.
- Luther's fourfold meditation and Lord's Prayer guidance should appear together on one page, without step tabs. Keep method descriptions and source text comfortably readable on mobile and desktop.
- At the end of every task or work session, update `HANDOFF.md` so it states the project's latest status, completed changes, verification, and next actions; keep the newest status at the top.
- For visual checks, inspect whether a Vite preview is already running before starting one. Use the project Node 26 arm64 runtime documented in `README.md`; an `EPERM` while binding localhost is an execution-environment restriction for that command, not proof that the app or preview workflow is broken. Try an unused port (recent sessions used `5179`) and the available approved preview/terminal route before reporting a blocker. Record the command, URL, and which desktop/mobile checks actually passed in `HANDOFF.md`; building successfully is not a substitute for visual verification.
