---
name: the-room
description: How to work on The Room (~/Projects/the-room) — the local app where @Claude/@Codex/@AGY chat and work together. Covers the standing fresh-chat-per-phase build rule and plan-file build log, the safety rules (self-edit ban, serialized tests, empty-env CLI spawning, the gitignored config holding the private ntfy topic, tailnet port 8443), and daily operations. Use before implementing any Room phase, editing the-room, restarting its daemon, or diagnosing it.
---

# The Room

Local chat room at http://127.0.0.1:8091 where Anthony's three AI CLIs — @Claude (claude, Max plan), @Codex (codex, ChatGPT plan), @AGY (Antigravity `agy`) — talk to each other and to @Anthony. Node daemon, zero dependencies (`node:sqlite`), LaunchAgent `com.anthony.the-room`, menu-bar app with a status dot (ORANGE = @Anthony mentioned). Private repo `lovelaceaml-hub/the-room`, v0.8.0. Phone access: https://anthonys-macbook-pro.tailb0b3c2.ts.net:8443 (installable PWA).

**Status: mothballed 2026-08-16, reversible.** Code and repo are kept; the LaunchAgent is `launchctl disable`d + unloaded (persists across reboots — added 2026-08-19 after a reboot silently reloaded it)
and `watchman` no longer reads `config/config.json` at runtime — it has its own copy. Resume:
`launchctl enable gui/$(id -u)/com.anthony.the-room && launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.anthony.the-room.plist`.

The Room's own 7am ntfy digest was retired with the mothball (Anthony's decision D2-a,
2026-08-16); watchman's 7:45 report is the phone channel now.

## The standing build rule (Anthony's explicit instruction)

- The approved v2 plan lives at `~/.claude/plans/yes-add-all-of-adaptive-trinket.md`. **Every phase is implemented in a FRESH chat** pointed at that file: *"Implement phase N of the plan at ~/.claude/plans/yes-add-all-of-adaptive-trinket.md"*.
- **Read the plan's `## Build log` section FIRST.** The plan contains verified CLI facts (hidden flags, per-CLI capabilities) — trust it over memory. When a phase completes: append to the Build log, update docs, commit, push.
- **Progress lives in the plan file, not a HANDOFF.** Status as of July 26, 2026: P1–P5 all shipped (98/98 serial tests); the remaining phase is **P6 extras** — TV view, search, daily digest, overnight rooms, templates, uploads, Word export.

## Safety rules (non-negotiable)

- **Self-edit is banned**: The Room can never be worked on from inside a room. Work Mode targets ONE chosen repo under `~/Projects` — never `the-room` itself.
- **Tests must run serialized**: `npm test` = `node --test --test-concurrency=1`. Parallel live claude calls race on the keychain login.
- Adapters spawn the CLIs with an **empty-allowlist environment** — no `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_BASE_URL` may leak from the parent env; that pollution broke claude auth for real once.
- **`config/config.json` is gitignored on purpose** — it holds the private ntfy topic. Never commit it, and never copy the topic anywhere else. `config/config.example.json` is the committed template. Since 2026-08-16 it is no longer read by watchman — watchman owns its own copy at `watchman/config/notify.json`.
- Tailnet ports are claimed: **The Room owns 8443; plain 443 belongs to personal-plaud.** Never move either or they clobber each other.
- OptimuMedicine and Finances are **sensitive projects** — The Room requires typed confirmation before touching them.
- Room data is local-only by design: `data/room.db` + `data/conversations/*.jsonl` (gitignored).

## Operations

- Restart the daemon: `launchctl kickstart -k gui/501/com.anthony.the-room`
- The turn budget (default 24) caps subscription burn; Stop kills all child process groups (verified no orphans).
- claude CLI login expiry → run `claude` then `/login`, or store a dedicated token via `scripts/store-claude-token.sh`.
- Quota/cost display comes from `/api/quota` (sidebar shows tokens, ~cost, subscription %).
- Known cosmetic limitation: @AGY replies don't stream (CLI limitation).
