---
name: anthony-projects-map
description: Master directory of every project in ~/Projects — what each app is, its stack, live URL, GitHub repo, status, branch warnings, and pending items. Use whenever working in ~/Projects or when Anthony mentions any of his apps by name (worship duty, prayer app, song app, study rooms, preaching, LV Mission, academy quiz, budget, bible study tracker, season map, speaker's forge, the room, personal plaud, watchman, AI usage dashboard, email cleaner, file organizer, video transcriber, website to word, WAPLE, exhibition tours, GroupMe post, Signal poll, chat archive, education recaps, OptimuMedicine, monetization plan).
---

# Anthony's project directory

All projects live in `/Users/anthony/Projects`. Backup-safe owned projects use a **private** GitHub repo under `github.com/lovelaceaml-hub/<same-folder-name>`; confidential and documented local-only boundaries win. Anthony is non-technical, so the active runtime handles git, deploys, and terminal work under the `project-lifecycle` skill. Most apps serve his church, LV Zion (World Mission Society Church of God, Las Vegas) and its Work Mission (WM).

> **This file has two halves.** The **inventory** below is regenerated every morning at 7:30 from the projects themselves (`~/.claude/scripts/generate-projects-map.py`), so every folder in `~/Projects` always appears and its status is never stale — do not hand-edit it. Everything after it is **hand-written gotchas**: deploy warnings, shared backends, project IDs, things that will bite you. Those are the real value and are preserved across regenerations.
>
> **Live links are still not authoritative here.** Each project's own `README.md` `## Quick links` block is the source of truth, and `~/Projects/README.md` lists every link on one page. When they conflict, the README wins.

Before deploying anything Firebase/npm-based, read the `anthony-mac-environment` skill (npx cache workaround is mandatory).

<!-- BEGIN GENERATED INVENTORY -->

*Generated from the projects themselves on 30 September 2026 — do not hand-edit this section; it is rewritten by `~/.claude/scripts/generate-projects-map.py`. Every folder in `~/Projects` appears here, so nothing can go missing.*

**66 projects.** Each project's own README `## Quick links` block is the source of truth; this is a roll-up of it.

- **1. Church of God** · not a git repo
- **2. OptimuMedicine** · not a git repo
- **3. Work Mission** · not a git repo
- **3d-studio** — Part of the painted Mother's Love world: start at /Users/anthony/Projects/mothers-love-world/START-HERE.md · https://mothers-love.vercel.app · last changed 2026-09-23
- **4. Personal** · not a git repo
- **5. Other** · not a git repo
- **Family budget** — Live — one setup step left for Anthony · https://family-budget-blond.vercel.app · last changed 2026-07-28
- **Finances** — Current private review, with older July drafts held · last changed 2026-09-29
- **NEW OPTIMUMEDICINE** — The curated OptimuMedicine work folder - the clean replacement for the old bloated project. It holds exactly the reference material, current manual reports, notes,… · last changed 2026-09-08
- **Operations Meeting** — Not an app — a workflow · last changed 2026-07-16
- **OptimuMedicine** — Company research + records + live reporting pipeline (mastersheet in work OneDrive) · last changed 2026-07-28
- **WAPLE Project** · not a git repo
- **academy-quiz-app** — A polished, installable study and live-quiz app for the church academy courses. Members can study privately in five modes or join a host-led game from their phones · https://academy-quiz-app.vercel.app · last changed 2026-09-24 · ⚠️ on branch `codex/word-festival-book4`, 3 ahead of main
- **ai-usage-dashboard** — Live (Local + Tailscale) · http://127.0.0.1:8990 · last changed 2026-09-23
- **app-design-system** — Local only · last changed 2026-09-10
- **bible-study-contact-tracker** — live, with one setup step left (sign-in emails; see · https://bible-study-contact-tracker.vercel.app · last changed 2026-09-24
- **browser-shield** — Rebuild in progress. Emergency archives are complete for Ahnsahnghong, Jerusalem Mother, Church of God Wiki, and static watvmedia material. The live WATV Media… · last changed 2026-09-24
- **church-data-backup** — Nightly encrypted backups of everything your church apps store — kept on this Mac and in your · last changed 2026-09-24
- **claude-chat-archive** — Live · last changed 2026-09-22
- **codex-workflow** — Sol–Terra–Luna workflow: Sol controls the task, Terra coordinates wide self-contained workstreams, · last changed 2026-09-23
- **docs-scout** — In progress — sections 1–10 of 11 built. Both jobs are live: the daily alert check at 08:20 every morning, and the three Sunday briefs at 08:40. All five guides are… · last changed 2026-09-27
- **docs-scout-archive** — Private, personal-use full-text copies of official documentation and public learning pages collected by Docs Scout · last changed 2026-08-30
- **education-recaps** — Not an app — a workflow · last changed 2026-09-23
- **elohim-academy-teaching** — Step 5 Chapter 5 complete (run ea-5-5-reign-of-god, 2026-09-10): eight teaching files, reviewed by Terra in two rounds. One small follow-up (F1) recorded in the run… · last changed 2026-09-10
- **email-cleaner** — Retired September 22, 2026. The nightly job is off and the web page is not in use. See Retired below · last changed 2026-09-22
- **exhibition-tours** — Live · https://lvz-tours-2026.web.app · last changed 2026-07-17
- **file-organizer** — Live · last changed 2026-09-22
- **heads-up** — A dialog in the middle of your screen that stays until you click OK. For the handful of things a fading banner is too quiet for · last changed 2026-07-30
- **household-budget-dashboard** — One private place to plan paychecks, track monthly spending, manage obligations, and measure debt and savings progress · last changed 2026-09-29
- **image-studio** — The local build and final guides are ready, with a verified private GitHub backup. Required compatibility confirmation in Keynote/PowerPoint, Canva, Google Slides,… · http://127.0.0.1:8770 · last changed 2026-09-25
- **left-bar** — Your own designed strip in the empty space to the left of the MacBook's camera notch — the half of the menu bar macOS never uses · last changed 2026-09-10
- **link-router** — Your own link router, replacing Velja. As your default browser it receives every link you click in any app and: · last changed 2026-09-27
- **logs** · not a git repo
- **lv-mission-app** — Live · https://lv-mission-app.vercel.app · last changed 2026-07-16
- **lv-zion-ecosystem** — Not an app — notes · last changed 2026-07-26
- **lv-zion-service** — Release-candidate preview using clearly labeled sample data · https://lv-zion-service.web.app · last changed 2026-07-22
- **menu-launchers** — Three icons in the real Mac menu bar (Chrome, Teams, Outlook). Click one to open that app · last changed 2026-09-27
- **morning-prayer-app** — Live · https://lv-wm-prayer.web.app · last changed 2026-07-17
- **mothers-love** — A live appreciation campaign: people share recognitions on a public page, administrators review them, and a TV in the church shows them. Live at… · https://mothers-love.vercel.app · last changed 2026-09-24
- **mothers-love-worktrees** · not a git repo
- **mothers-love-world** · last changed 2026-09-24
- **my-memo-automation** — Helpers for the daily WATV My Memo site (https://mm.watv.org): an Online Mission Autopilot (Tampermonkey script) that works through Today's Content, and next, the… · not a git repo
- **my-memo-easy-keys** · not a git repo
- **new-song-app** — Retired · https://lv-zion-duties.web.app · last changed 2026-07-16
- **odd-little-machines** — Live local-first release — shared Skye invitation, dedicated cloud sync, and supervised no-instructions testing remain intentionally gated · https://odd-little-machines.vercel.app · last changed 2026-07-28
- **passover-exhibition-survey** — Not an app — records · last changed 2026-07-16
- **personal-flow** — Relaunch planning is complete and independently reviewed; implementation has not started. The local-first core has strong pieces, but transactional recovery,… · http://127.0.0.1:8825 · last changed 2026-08-17 · ⚠️ on branch `phase/4-command-mode`, 13 ahead of main
- **personal-plaud** — Anthony's private, local-first recording library — his own replacement for the · http://127.0.0.1:8823, · last changed 2026-09-24
- **plaud-workflow** — Live · last changed 2026-08-10
- **preaching** — Last reviewed: September 24, 2026 · https://lvzion.vercel.app · last changed 2026-09-24 · ⚠️ on branch `claude/test-suite-green-on-mac`, 1 ahead of main
- **preaching-rooms-s7** — Last reviewed: August 15, 2026 · https://lvzion.vercel.app · last changed 2026-09-10 · ⚠️ on branch `codex/rooms-section-7`
- **scripts** · not a git repo
- **season-map** — Live local-first app - encrypted planning and the companion workbook are verified; private cloud sync and first-time user testing remain pending · https://season-map-ashy.vercel.app · last changed 2026-07-22
- **study-room-scheduler** — An installable web app that lets LV Zion members reserve study rooms, whiteboards and TVs, · https://lvrooms.web.app · last changed 2026-09-27 · ⚠️ on branch `docs/handoff-2026-09-27`, 1 ahead of main
- **study-room-scheduler-worktrees** · not a git repo
- **the-room** — Mothballed on August 16, 2026. The scheduled job is deliberately unloaded, so The Room is not running. Before that it was live on this Mac (v2 rebuild through Phase… · http://127.0.0.1:8091 · last changed 2026-09-24
- **video-transcriber** — Live, and it is still the only tool here that downloads and keeps the video file. Browser Shield does not replace it. Academy-domain support is built and locally… · last changed 2026-08-28
- **waple-to-apple-music** — Live · last changed 2026-07-28
- **watchman** — Live — installed 26 July 2026, runs at 3:00 and 8:00 every morning · last changed 2026-09-22
- **website-to-word** — Live — one setup step left for Anthony · last changed 2026-08-03
- **wm-groupme-prayer-post** — Live · https://us-central1-lv-wm-prayer.cloudfunctions.net/wmGroupmePostPreview · last changed 2026-09-24
- **wm-preaching-signal-poll** — Live — one setup step left for Anthony · last changed 2026-07-16
- **worship-duty-app** — The web app the LV Zion congregation uses to see worship duty assignments, get · https://lv-zion-duties.web.app · last changed 2026-09-28
- **worship-duty-app-worktrees** · not a git repo
- **worship-refactor-worktrees** · not a git repo
- **zoom-mcp-server** — Live (registered with Claude Code at user scope, name zoom) · last changed 2026-08-10

**Archived** (finished, kept in `~/Projects/Archive`, still on GitHub): monetization-plan (last changed 2026-07-17) · operational-excellence-learning (last changed 2026-07-22) · personal-appearance-guide (last changed 2026-07-19) · preaching-curriculum (last changed 2026-08-13) · speakers-forge (last changed 2026-07-18) · wmc-academy-learning (last changed 2026-07-19) · worship-refactor-20260907

<!-- END GENERATED INVENTORY -->

## Church apps (Firebase, vanilla JS PWAs) — see also `lv-zion-firebase-apps` skill

- **worship-duty-app** — Worship duty schedule PWA. Live: https://lv-zion-duties.web.app (Firebase project `lv-zion-duties`). Three screens (Schedule / My Duties / Manage), syncs one-way from the "LV Zion Worship Duty Schedule" Google Sheet, has Cloud Functions (`ics` calendar feed, `scheduledSheetSync`). Also hosts the **embedded New Song Selection sub-app** (`song-app.js`, `song-lib.js`, `song-seed.js`). Docs: `docs/PLAYBOOK.md` (start here), HANDOFF, MERGE-HANDOFF, USAGE-COUNTER. ⚠️ **`firestore.rules` requires `request.auth != null` for every member write, and Firebase Auth had never been initialised on this project** — so duty reminders, swap requests and Manage edits were all silently rejected until 2026-07-26 (`requests` = 0 records was the symptom, not disinterest). Anonymous sign-in is now on. **Never deploy rules that require auth without checking the provider is actually enabled** — `firebase deploy` will happily lock out members. A privacy-safe daily counter now writes `pulse/{YYYY-MM-DD}` (date + integers only, one count per device per day) — read it to answer "does anyone open this?"
- **new-song-app** — **RETIRED. Never develop this.** Its code was merged into worship-duty-app (2026-07-10); `index.html` and the old site lv-zion-songs.web.app are now just redirects. History is in git if ever needed.
- **morning-prayer-app** — 7 AM weekday prayer gathering PWA. Live: https://lv-wm-prayer.web.app (Firebase project `lv-wm-prayer`, deliberately standalone). ⚠️ Deploy `--only hosting,firestore` ONLY — the Cloud Functions in that Firebase project belong to the separate `wm-groupme-prayer-post` repo and a full deploy from here could delete them. Docs: `docs/IMPLEMENTATION.md`, USER-GUIDE.
- **exhibition-tours** — Docent tour booking PWA + lobby-TV schedule (`?tv=1`). Live: https://lvz-tours-2026.web.app (own Firebase project `lvz-tours-2026`). Passover exhibition seeded; God the Mother and Tree of Life exhibitions planned.
- **study-room-scheduler** — Established Firebase Tuesday/Saturday booking scheduler at **https://lvrooms.web.app**. The separate LV Zion Rooms page is a public redacted read-only board; the calendars remain dual-live and do not synchronize. Approval was removed from all booking days on 2026-07-26, and End early releases unused time. Its legacy administrator credential is server-validated and must be read only from the active provider/runtime secret store, never copied into skills or documentation. Work is on `main`; deploy only `functions,hosting:app`. Booking policy is mirrored in `functions/lib/policy.js` and `app.js`. Read `docs/HANDOFF.md` first.
- **lv-zion-ecosystem** — No app code; the planning/roadmap hub for the whole church-app portfolio (roadmap, code review, handoff notes). Read its roadmap before proposing new church-app architecture.

## Church apps (hosted elsewhere)

- **preaching** — The live LV Zion shared app at **https://lvzion.vercel.app**. Every account uses username or email plus password. Worship Duty is signed-in and server-authorized; Study Rooms is a public redacted read-only board with protected grant-gated APIs; Preaching Companion is closed. Pushing `main` auto-deploys production, so use a non-production branch for documentation work. Read `AGENTS.md`, `docs/CURRENT-CONTRACT.md`, `docs/HANDOFF.md` fact −1, and `docs/PLAN-SIMPLE-SIGNIN-STEPS.md`; older Prime Time, PIN, passkey, magic-link, demo, and step-up descriptions are history.
- **bible-study-contact-tracker** — Ministry contact tracker PWA. React + Vite + TS + Supabase. Live: https://bible-study-contact-tracker.vercel.app (Vercel team `lvzion`, auto-deploy from `main`). Contacts are personal; groups optional; preaching partners per-contact — enforced by RLS in `supabase/schema.sql`. Backend = Supabase project **"lv-preaching"** (`cvuwdlmlukepwfffpgdu`, public schema) since 2026-09-30; the old shared "Preaching" project (`hbhkvdbexlewjepwpzhz`) is being retired. `.env.production` is committed on purpose (publishable keys only) — without it builds silently fall back to single-device demo mode. Pending Anthony: Brevo SMTP setup for sign-in emails, creating the first group.
- **lv-mission-app** — Campus short-term mission sign-ups, teams, and coordinator planning at **https://lv-mission-app.vercel.app**. This legacy app remains PIN-gated; its credential belongs only in the active provider/runtime secret store and must never be copied into skills or documentation. Rotate it as a separate production change after verifying the deployment path. Docs: full `docs/` set.
- **academy-quiz-app** — "Academy Quiz". Study-quiz app for church academy courses with self-study and live host options. Live: https://academy-quiz-app.vercel.app. Next.js + Vercel functions + Supabase (`quiz` schema in "lv-preaching" since 2026-09-30) + LaunchAgent sync (unloaded). Docs: `docs/CREATION-GUIDE.md`.

## WM automations — see also `wm-social-automations` skill

- **wm-groupme-prayer-post** — Firebase Cloud Function `wmGroupmePost` (project `lv-wm-prayer`): nightly 7 PM Pacific GroupMe post about the next day's prayer gathering. LIVE.
- **wm-preaching-signal-poll** — Bash + signal-cli on a GCP VM: 9 PM Pacific Signal sign-up poll before each Mon–Thu preaching day. VM tested; final group switch + cron install pending Anthony.

## Mac tools & Chrome extensions

- **video-transcriber** — Chrome extension (MV3) + local Python helper (LaunchAgent, 127.0.0.1:8765). Downloads videos (yt-dlp) and makes timestamped Word transcripts (mlx-whisper) into `~/Documents/Video Transcripts/`. Supports watvmedia.org, jerusalemmother.com, YouTube, and the login sites edulms.watv.org / wm.watv.org (their lessons are Vimeo embeds — needs the `?h=` hash, Referer, and curl_cffi browser impersonation; all built in). Pending Anthony: run the installer, load the unpacked extension. Docs incl. `docs/SITE-NOTES.md`.
- **website-to-word** — Chrome extension (MV3), no helper server by design. From a category/list page: scan → title checklist → one .docx per article into `Downloads/Website Captures/`. Site adapters for churchofgod.wiki, watv.org, happyhome/elohist. Tests: `node test/run.js` and `node test/live.js`. Pending Anthony: load unpacked extension.
- **waple-to-apple-music** — Python + AppleScript; **installed and working** (LaunchAgent `com.anthony.waple-to-music`, 754 hymns imported). Auto-imports WAPLE church-app hymn downloads into Apple Music with real titles read from WAPLE's Hive DB; versions (Guide/Instrumental/Studio/Musical/Meditation) become albums. Full gotcha list is in the memory file `waple-to-apple-music.md` and `docs/CREATION-GUIDE.md`.
- **claude-chat-archive** — Python + LaunchAgent (`com.anthony.claudechatarchive`): auto-saves Claude Code transcripts as text to `~/Claude Chat Archive` (home level — LaunchAgents are TCC-blocked from ~/Documents); claude.ai exports via a drop-in folder.
- **Family budget** — **DELETED on 2026-09-30 at Anthony's request; nobody used it.** Replaced by `household-budget-dashboard` (Money Desk). Its folder, backup job, backups and logs went to the Trash; Anthony removes the Vercel project, GitHub repo, SimpleFIN connection and Keychain entries himself. Never rebuild or restore it.
- **ai-usage-dashboard** — Mac menu bar widget (Swift) + local collector (Node + SQLite) serving a web dashboard at http://127.0.0.1:8990. Tracks Claude, Codex, and Antigravity API and subscription usage. Docs: full `docs/` set.
- **email-cleaner** — Local email cleanup tool (Python backend + local web interface) to parse Google Takeout `.mbox` exports, categorize emails using AI/heuristics, and perform batch cleanup.
- **plaud-workflow** — ⚠️ **Superseded in practice by `personal-plaud`.** Its LaunchAgent `com.anthony.plaud-transcribe` is disabled (`.plist.disabled`) because both watched `~/Plaud Inbox` and the old one keeps audio while the new one deletes it — **never run both**. Still owns the Plaud MCP registration and the `PlaudDownloadsMover` folder action, so do not delete it. New transcription work goes in `personal-plaud`.
- **personal-plaud** — Anthony's own private Plaud replacement (no subscription): recordings transcribe locally on the Mac GPU, two views (timestamps + cleaned), audio deleted after, AI templates via the claude/codex/gemini CLIs. FastAPI + SQLite + vanilla-JS PWA at 127.0.0.1:8823, LaunchAgent `com.anthony.personal-plaud`, phone access via Tailscale. ⚠️ **Tailscale serve ports are claimed: 443 = Personal Plaud, 8443 = The Room.** Any new phone-accessible app must claim its own port. ⚠️ If it ever stops updating, check for a stray hand-started copy holding port 8823 — that caused an 8,000-restart crash loop in July 2026 (fixed 2026-07-26).
- **the-room** — Local chat room where @Claude / @Codex / @AGY talk to each other and to Anthony, on 127.0.0.1:8091 (LaunchAgent `com.anthony.the-room`, v0.8.0, zero dependencies, `node:sqlite`). Six modes incl. concurrent Team Mode and Plan Room; approvals are fail-closed; **self-edit is banned** — The Room cannot be worked on from inside a room. OptimuMedicine and Finances require typed confirmation. Its ntfy phone channel lives in the gitignored `config/config.json`; watchman owns its own copy of the ntfy topic at `watchman/config/notify.json` since 2026-08-16 — the Room's copy is no longer read at runtime by anything else. Tests: `node --test --test-concurrency=1` (must be serialized). Progress lives in the plan file `~/.claude/plans/yes-add-all-of-adaptive-trinket.md` (no longer exists; use `/Users/anthony/Projects/the-room/docs/`), not in a HANDOFF.
- **watchman** — The daily 7:45 AM check (LaunchAgent `com.anthony.watchman`) that pushes one phone message **only when something needs Anthony** — silent jobs, crash-looping daemons, unanswering services, runaway logs, unbacked-up work. Standard library only, no AI credits. Sends via `curl` because this Mac's python.org build cannot verify HTTPS certificates.

## Church document archives & tools

- **education-recaps** — Word document generator and transcripts for Las Vegas Zion church educations/meetings. Reuses `education-recap` skill. Word final files at `recaps/`.
- **passover-exhibition-survey** — COMPLETED (2026-07-14): survey data and Python compiled reports for Passover Exhibition Feedback; delivered, no further work planned.
- **Operations Meeting** — Templates, generators, and meeting records for church Operations Meetings.

## Personal files & planning

- **Finances** — Health insurance SBC, statement PDFs, credit reports, and dispute/goodwill letters.
- **OptimuMedicine (the job)** — Anthony's day job, active and current: he is the Revenue Cycle Manager for an air/ground ambulance billing department. ⚠️ **But the old `~/Projects/OptimuMedicine` FOLDER is history-only since the 2026-07-28 fresh start** — all new work happens in `~/Projects/NEW OPTIMUMEDICINE` (PHI, local-only, no repo), and Anthony asked that the old folder not even be read for new reporting work. The old folder's repo remains pushed with an allow-list `.gitignore` — only `docs/ output/ scripts/` back up to GitHub, real names/PHI must never go in them; confidential source material and `Management/` stay on this Mac only. The Room treats it as a sensitive project (typed confirmation required). See the `optimumedicine-billing` skill before ANY work here.

## Related folders outside ~/Projects

- `~/tools/song-ingest` — Signal→Firestore song ingest daemon (launchd `com.anthony.song-ingest`, every 5 min). Loads `worship-duty-app/song-lib.js` + `song-seed.js`. Repo `lovelaceaml-hub/song-ingest`. Also hosts a "tee" hook (config `tees`) that copies "Official Notice" posts, the one-member "Church Organizer"/"Church Forwarding" chats and Note-to-Self to church-announcements, and the one-member "My Memo" chat + Note-to-Self to my-memo-automation — it is the SOLE Signal reader; never add a second receive loop.
- `~/tools/church-announcements` — robot that files the "Official Notice" Signal group into Apple Notes, does confirm-first calendar in the one-member Signal chat "Church Organizer" (Note to Self fallback), a Friday 10 PM "what to announce" summary, a 👍 on every Official Notice post, and ask-first forwarding offers in the "Church Forwarding" chat to LV Male Youth Adults (Signal) and the Peacemakers GroupMe chats (as Anthony, token in Keychain `church-forwarding-groupme`), plus keyword auto rules typed in that chat (since 2026-09-30, `docs/PLAN-signal-chats-and-forwarding.md`). Reads via song-ingest's tee (no own Signal connection). Repo `lovelaceaml-hub/church-announcements`. **LIVE and verified end-to-end since 2026-07-17** — both launchd jobs loaded and heartbeating every 5 minutes; Reinstall with `bash setup/install.sh`. See memory `church-announcements-organizer`.
- `~/Automation` — launchd heartbeats (`heartbeats.jsonl` + dashboard), Zoom attendance report cron, Apps Script sources (attendance-ingest, work-mission-insights). Repo `lovelaceaml-hub/automation-scripts`.

## Where deeper knowledge lives

Each repo's `docs/` folder has plain-English USER-MANUAL / SETUP-GUIDE / CREATION-GUIDE (or HANDOFF/PLAYBOOK for the church apps). Session memory files under `~/.claude/projects/*/memory/` hold detailed build history but are siloed by working directory and may be stale — the repo docs and these skills win on conflict.
