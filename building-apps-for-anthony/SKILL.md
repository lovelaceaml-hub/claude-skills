---
name: building-apps-for-anthony
description: How to build, verify, and hand off any new app, feature, or automation for Anthony — his working style, church context, shared backends to reuse, architecture patterns proven in his projects, and required UX/doc conventions. Use when starting any new project or significant feature for Anthony.
---

# Building apps for Anthony

Complements `~/.claude/CLAUDE.md` (which mandates: private GitHub backup via gh, docs inside the project's `docs/`, USER-MANUAL/SETUP-GUIDE/CREATION-GUIDE). This skill adds everything learned beyond those rules. Check `anthony-projects-map` first — the thing being asked for may already exist or belong inside an existing app.

## Working with Anthony

- He is non-technical and has said so explicitly: **Claude owns all technical decisions**, all git/deploy/terminal work, and gives brief plain-English explanations. Ask him only church-domain or personal-preference questions.
- Hand him only click-level steps (e.g. "Load unpacked" in Chrome, a native Google confirm dialog, creating an account with a password, granting an OAuth screen) — spelled out one click at a time in the SETUP-GUIDE. Everything else, do yourself and verify end-to-end before reporting done.
- He sometimes edits code (or has a helper do it) mid-session to correct church rules — re-read files before editing and treat his edits as authoritative requirement changes.
- He prefers delegation for cost: when orchestrating agents, implementation goes to cheaper models (Opus for architecture-heavy work, Sonnet for contained features/docs); the top model plans and reviews.
- Verify before declaring done: drive the real app (preview tools/browser), not just tests. He can't debug it himself.

## Context most apps serve

LV Zion — World Mission Society Church of God, Las Vegas (WMSCOG/WATV) — and its Work Mission. Anthony coordinates prayer gatherings, worship duty scheduling, song selection, preaching sign-ups, and exhibitions. Design rule from doctrine: **no cross or church imagery, no emoji in UIs**; minimal and professional. Member lists order by title (Pastor → Elder → Missionary → Deacon → Br./Sis.) with initials before names. The `anthropic-skills:watv-voice` skill exists for written church content.

## Shared infrastructure to reuse (don't create new accounts/projects without reason)

- **GitHub** `lovelaceaml-hub` (private repos, gh CLI ready).
- **Firebase**: projects `lv-zion-duties`, `lv-wm-prayer`, `lvz-tours-2026` — see `lv-zion-firebase-apps` before touching them; new church apps have historically followed the same buildless vanilla-JS + Firestore pattern.
- **Supabase**: shared project "Preaching" (`hbhkvdbexlewjepwpzhz`) hosts bible-study-contact-tracker (+ a `budget.*` schema); the preaching app has its own (`cvuwdlmlukepwfffpgdu`).
- **Vercel**: team `lvzion` (Hobby/free), GitHub-integrated — push to `main` auto-deploys.
- **Google Sheets as source of truth**: members edit Sheets; apps read via publish-to-web CSV, one-way sync. Apps Script is deployed via clasp by Claude (see `anthony-mac-environment`).
- Mac-side: LaunchAgents + Keychain + heartbeats (`~/Automation/heartbeats.jsonl`) — see `anthony-mac-environment`.

## Architecture patterns proven here

- **Church PWAs**: buildless vanilla JS + Firebase Hosting/Firestore; Firestore rules scoped to the app collections; offline-safe baked seed data with live CSV/Firestore adoption gated by validation. Any administrator or editor credential must be unique per app, server-validated, stored only in the active provider secret store, and rotated separately from documentation changes. Never prescribe or copy a reusable fixed value in a skill.
- **Required mobile UX in every app**: swipe left/right to change tabs (thresholds: |dx| ≥ 60, |dx| > 1.5·|dy|, < 600 ms, no wrap); tapping the header goes home; installable PWA.
- **Chrome extensions**: MV3; skip a helper server whenever the browser alone can do the job (website-to-word) — add a local Python helper (LaunchAgent, loopback + shared token) only when native tooling is required (video-transcriber).
- **File watchers / importers**: copy to a staging folder first, settle-wait, lock file, dedupe keyed on stable ids in a small state file (waple-to-apple-music learned all of these the hard way).
- **Money** is integer cents, never floats.
- **Sensitive/local apps** (finances etc.): bind 127.0.0.1, reach via Tailscale/TLS proxy, never expose on untrusted networks.

## Handoff checklist for anything new

1. Repo initialized, pushed private to `lovelaceaml-hub`, plain-English commits at milestones.
2. `docs/` complete: USER-MANUAL, SETUP-GUIDE (click-by-click Mac steps), CREATION-GUIDE, plus HANDOFF/TROUBLESHOOTING when useful. Docs carry the project name context and live in that project's folder. **And the README's `## Quick links` block filled in — website, status, docs index — per CLAUDE.md §4, plus the project's line in `~/Projects/README.md`.**
3. Verified end-to-end against the real thing (live site, real sheet, real device where possible).
4. Anthony's remaining steps listed explicitly and small; record them in memory as "pending Anthony".
