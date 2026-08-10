---
name: lv-zion-firebase-apps
description: How to safely work on the LV Zion church Firebase apps — worship-duty-app (lv-zion-duties), morning-prayer-app (lv-wm-prayer), exhibition-tours (lvz-tours-2026) — including the deploy-safety rules, the embedded song sub-app, Google Sheet sources of truth, and shared conventions. Use before editing or deploying any of these apps or touching their Firebase projects or Firestore data.
---

# LV Zion Firebase apps

Buildless vanilla-JS PWAs (no framework, no bundler) for LV Zion church (WMSCOG Las Vegas). All deploys use `npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest deploy …` from the app folder (see `anthony-mac-environment`).

## Which repo owns which Firebase project

| Repo | Firebase project | Live URL | Deploy scope |
|---|---|---|---|
| worship-duty-app | `lv-zion-duties` | lv-zion-duties.web.app | hosting + functions + rules (canonical owner) |
| morning-prayer-app | `lv-wm-prayer` | lv-wm-prayer.web.app | ⚠️ `--only hosting,firestore` ONLY |
| wm-groupme-prayer-post | `lv-wm-prayer` (functions only) | — | `--only functions` |
| exhibition-tours | `lvz-tours-2026` | lvz-tours-2026.web.app | hosting + rules |

**Critical safety rule:** the `lv-wm-prayer` Firebase project is shared. Its Cloud Functions (`wmGroupmePost`, `wmGroupmePostPreview`) belong to the `wm-groupme-prayer-post` repo. A full/default deploy from `morning-prayer-app` would DELETE those functions. Always scope deploys as in the table.

## The song sub-app inside worship-duty-app

New Song Selection lives inside worship-duty-app as a role-gated presider view ("Plan songs for your service" on My Duties). Rules:

- `song-app.js` is an ES module with `mount(rootEl, ctx)`, rendered into `#song-root`; its styles are scoped under `#song-root` in `song-app.css`.
- It uses `data-song-act` / `data-song-chg` attributes — NEVER `data-act`, which the host app's document-level delegation would swallow.
- `song-lib.js` (`applySung` / `serviceIdFor`) must stay byte-stable in behavior — the Signal ingest daemon at `~/tools/song-ingest` loads it directly; breaking it breaks the automatic "mark songs as sung" pipeline.
- The standalone `~/Projects/new-song-app` is retired (redirect only). Never develop it.
- Full merge write-up: `worship-duty-app/docs/MERGE-HANDOFF.md`.

## Sources of truth (one-way: Sheet → Firestore)

Other church members edit the Google Sheets; the apps only read. Never build a Firestore→Sheet write path.

- **Worship duty schedule**: "LV Zion Worship Duty Schedule" sheet → published CSV → Firestore `schedule` collection (synced by the `scheduledSheetSync` function every 2h). The song sub-app reads the same `schedule` collection for presider assignments.
- **Prayer gathering**: "2026 Schedule – Prayer Gathering" sheet, doc id `1LmcdF0o3D6EdG2cS2cee8hTRLIO5ujvDvD_cEQmhSZw`, read via published CSV; approved changes are Firestore overrides that auto-clear when the sheet catches up. Attendance auto-fills from a published flat CSV tab of the Zoom attendance master sheet (the URL is stored in `mpg_app/settings.attendanceCsvUrl`).
- Do NOT use the "2026 Service Schedule" sheet from the Service Presiding folder — confirmed wrong source.

## Shared conventions

- **Administrator/editor credentials:** use a unique server-validated credential for each app, stored only in the active provider secret store. Never copy its value or hash into this skill, project documentation, or source control; rotate legacy fixed credentials as separate verified production changes.
- **Name unification**: schedule names have variants ("B. Anthony" vs "B. Anthony L"); the shared map lives in Firestore doc `app/nameMap` (duty app seeds it, song code consumes via `canonName()`). Honorific prefixes B./S./D./E./M. = Brother/Sister/Deaconess/Elder/Missionary.
- **Member-list ordering** everywhere: Pastor → Elder → Missionary → Deacon → Brother/Sister, title initials before the name.
- **Design**: minimal/professional, NO cross or church imagery (WMSCOG doctrine), no emoji in the UI.
- **UX**: swipe left/right switches tabs; tapping the header/masthead goes home — required in all of Anthony's apps.
- **Hosting cache**: send `Cache-Control: no-cache` for `/`, `**/index.html`, and `**/*.js` — Firebase matches request PATHS, so `/` needs its own rule.
- Local serving: plain `python3 -m http.server` (ports: duty 8087, prayer 8082, tours 8083) via the Projects-root launch.json.
- Firestore rules for `lv-zion-duties` deploy from the worship-duty-app repo (canonical).
