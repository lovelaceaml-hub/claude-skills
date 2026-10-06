---
name: lv-zion-firebase-apps
description: Cross-repository safety rules for the LV Zion church Firebase apps, including shared-project deploy boundaries, the embedded song sub-app, Sheet data (read-only except the worship duty app's write-back), credentials, and shared conventions. Use before editing or deploying these apps or touching their Firebase projects or Firestore data; read each repository for current portfolio facts.
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

# LV Zion Firebase apps

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

Cross-repository safeguards for the LV Zion church Firebase apps. Current live URLs, project roster, ports, sheet names/IDs, and exact deploy commands belong in each repository's README, `AGENTS.md`, and handoff/setup docs; read those before acting. Use `anthony-mac-environment` for the current Firebase CLI invocation.

## Cross-repository deployment safeguards

- `worship-duty-app` is the canonical owner of its Firestore rules and functions. A normal publish may be narrower; deploy rules or functions only when the repository's current contract says they intentionally changed and were reviewed.
- `morning-prayer-app` and `wm-groupme-prayer-post` share the `lv-wm-prayer` Firebase project. The prayer app must use its documented hosting/Firestore-only scope; the GroupMe repository alone owns that project's functions.
- `exhibition-tours` owns its separate hosting and rules. Use its current repository command rather than copying a scope from this skill.

**Critical safety rule:** the `lv-wm-prayer` Firebase project is shared. Its Cloud Functions (`wmGroupmePost`, `wmGroupmePostPreview`, `wmScheduleSync`) belong to the `wm-groupme-prayer-post` repo. A full/default deploy from `morning-prayer-app` would DELETE those functions. Always use the prayer repository's documented narrow deploy scope.

## The song sub-app inside worship-duty-app

New Song Selection lives inside worship-duty-app as a role-gated presider view ("Plan songs for your service" on My Duties). Rules:

- `song-app.js` is an ES module with `mount(rootEl, ctx)`, rendered into `#song-root`; its styles are scoped under `#song-root` in `song-app.css`.
- It uses `data-song-act` / `data-song-chg` attributes, NEVER `data-act`, which the host app's document-level delegation would swallow.
- `song-lib.js` (`applySung` / `serviceIdFor`) must stay byte-stable in behavior, the Signal ingest daemon at `$HOME/tools/song-ingest` loads it directly; breaking it breaks the automatic "mark songs as sung" pipeline.
- The standalone new-song-app (now `$PROJECTS_ROOT/Archive/new-song-app`, GitHub copy archived) is retired (redirect only). Never develop it.
- Full merge write-up: `worship-duty-app/docs/MERGE-HANDOFF.md`.

## Sources of truth (Sheet → Firestore, with one exception)

Other church members edit the Google Sheets, and the apps read them. The only app that writes to a Sheet is the worship duty app, as described below. Do not add a write path for any other app or Sheet without Anthony's say-so.

- **Worship duty:** the Sheet's "Entry" grid tabs (one per year, e.g. "2026 Entry": one row per service, one column per duty) are the master. Anthony decided on 2026-09-30 that the app's server also writes duty changes and new services into those tabs; this is built with the month planner. The app never edits "Raw Data", because the Sheet's own script regenerates it. Read the repository README for the current import and write-back details. The embedded song flow consumes the same validated schedule data.
- **Prayer gathering:** read `$PROJECTS_ROOT/morning-prayer-app/docs/IMPLEMENTATION.md` for the current schedule and attendance sources and settings. Approved Firestore overrides clear when the documented sheet catches up.
- **Duty Sheet account:** the live "Worship Duty Schedule" Sheet is shared as Editor with the service account `lv-zion-worship@lv-zion-duties.iam.gserviceaccount.com` (the agents' own login: an agent created it on 2026-07-30, it is not Anthony's). Every Sheet read or write for the worship duty app uses this account. Never ask Anthony to share the Sheet with another account.
- Use only the source named in the current project docs. Never substitute a similarly named service schedule or copy a sheet ID from this skill.

## Shared conventions

- **Administrator/editor credentials:** use a unique server-validated credential for each app, stored only in the active provider secret store. Never copy its value or hash into this skill, project documentation, or source control; rotate legacy fixed credentials as separate verified production changes.
- **Name unification**: schedule names have variants ("B. Anthony" vs "B. Anthony L"); the shared map lives in Firestore doc `app/nameMap` (duty app seeds it, song code consumes via `canonName()`). Honorific prefixes B./S./D./E./M. = Brother/Sister/Deaconess/Elder/Missionary.
- **Member-list ordering** everywhere: Pastor → Elder → Missionary → Deacon → Brother/Sister, title initials before the name.
- **Design**: minimal/professional, NO cross or church imagery (WMSCOG doctrine), no emoji in the UI.
- **UX**: swipe left/right switches tabs; tapping the header/masthead goes home, required in all of Anthony's apps.
- **Hosting cache**: send `Cache-Control: no-cache` for `/`, `**/index.html`, and `**/*.js`, Firebase matches request PATHS, so `/` needs its own rule.
- Local serving ports and commands live in each repository's current docs and the Projects-root launch configuration.
- Firestore rules for `lv-zion-duties` deploy from the worship-duty-app repo (canonical).
