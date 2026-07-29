---
name: codex-handoff
description: Hand a project off to Codex so it can pick up, work, update, and complete it. Writes a complete docs/CODEX-HANDOFF.md (state, remaining work, commands, every file/link/skill to reference, boundaries), then runs a Codex review loop — Codex reads the project, asks clarification questions, Claude answers them completely and folds the answers into the doc — until Codex confirms the handoff. Use when Anthony says "hand this off to Codex", "prepare a Codex handoff", "let Codex take this over / finish this", "create a handoff doc for Codex", or asks for Codex to continue a project Claude has been working.
---

# Codex Handoff

Hand one project from Claude to Codex with nothing lost. The deliverable is a single committed document, `docs/CODEX-HANDOFF.md`, that Codex has **reviewed and confirmed** it can work from. The handoff is not complete until Codex says so.

Scope: one named, Anthony-owned project per handoff. This skill does not start the Codex work itself — it ends by giving Anthony the copy-paste prompt that does.

## Step 1 — Ground in the real project

Never write the handoff from memory or conversation alone. Read, in this order:

1. The project's `docs/` folder — `HANDOFF.md` (session-start briefing, if any), `PROGRESS.md`, plan files, manuals.
2. `README.md`, the deploy/hosting config, and `git log` (recent ~20 commits) for actual current state.
3. Any skill that covers this project (`anthony-projects-map`, plus project-specific skills like `lv-zion-firebase-apps`, `optimumedicine-billing`, `the-room`) and any approved plan in `~/.claude/plans/`.
4. `git status` — uncommitted work must be described in the handoff or committed first, never silently lost.

If the remaining work is not written down anywhere, establish it with Anthony **before** writing the doc — a handoff whose "remaining work" section is guessed will fail the Codex review anyway.

## Step 2 — Write `docs/CODEX-HANDOFF.md`

Create (or update) `docs/CODEX-HANDOFF.md` in the project. It is a manual for a competent agent with zero context. Required sections, in order:

```markdown
# <Project> — Codex handoff
Date: <date> · Prepared by Claude · Status: DRAFT (becomes CONFIRMED in Step 3)

## What this project is
Plain-language purpose, who uses it, the live URL if deployed.

## Current state
- What works now, split into VERIFIED (how it was verified) vs ASSUMED.
- What is half-done or in progress, and exactly where it stops.

## Remaining work
Numbered list of the work Codex is being handed. Each item has a plain
acceptance criterion ("done when …"). This section is the contract.

## How to work it
- Dev/run commands, ports, test commands, deploy commands — exact, copy-paste.
- Branch rules (which branch to work on, what never to push).
- Quirks and footguns: the "don't undo this" list, known traps, past fixes
  that must not be reverted, environment workarounds.

## Everything to reference
| Path or link | What it is / why it matters |
|---|---|
| <full file/dir paths> | source of truth for X, edit for Y, read-only, … |
Include: key source files and directories, docs, related skills (by name and
path), approved plan files, the GitHub repo, live app URL, dashboards/consoles,
external docs. State where credentials live (Keychain item name, Vercel/Firebase
env) — NEVER the values.

## Boundaries
- Confidentiality rules that apply (PHI, allow-list .gitignore, local-only).
- What Codex must not do without Anthony (deploys? schema changes? messages?).
- What is out of scope for this handoff.

## Open questions
Anything unresolved, each marked "for Anthony" or "for first work session".

## Handoff review log
Filled in by the review loop below. Rounds, questions raised, where each
answer landed in this doc, and the final confirmation line with date.
```

Rules for the doc:

- It gets committed, so **no secrets, tokens, passwords, or PHI** — pointers to Keychain/provider config only. Confidential/local-only project boundaries win over everything in this skill.
- Full absolute paths for anything outside the repo (skills, plans, other projects); repo-relative paths for files inside it.
- If the project already keeps a `docs/HANDOFF.md` briefing, leave it alone and link to it from "Everything to reference" — this file is separate on purpose.
- Answers discovered later must be folded **into the doc**, not left in chat. The doc is the memory Codex actually receives.

## Step 3 — Codex review loop (mandatory)

Codex reviews the handoff before Anthony is told it's ready. Maximum 3 rounds.

**Run Codex** read-only against the project, prompt on stdin, and wait on the real PID:

```bash
printf '%s' "$PROMPT" | codex exec --sandbox read-only -C <project dir> -c model=gpt-5.6-sol -c model_reasoning_effort=high -
```

Round-1 briefing (adapt, keep the adversarial framing — Sol is the proven skeptic):

> You are Codex. You are about to take over this project and complete it. Read `docs/CODEX-HANDOFF.md`, then verify it against the actual repository. Argue AGAINST readiness: list every question you could not answer from the doc plus the repo, every referenced file or link that is missing or wrong, every ambiguity in the remaining work or its acceptance criteria, and anything you would need before your first working session. Number your questions. Only if you find nothing blocking, reply with the single line: HANDOFF CONFIRMED.

Then loop:

1. For every question Codex raises, find the **complete** answer by reading the actual files — no guessing, no "probably". If a referenced path is wrong, fix the reference.
2. Fold each answer into the right section of `CODEX-HANDOFF.md`, and record the question → section mapping in the Handoff review log.
3. Re-run Codex with: the doc changed, here is what was addressed per question, re-verify and either raise what remains or reply HANDOFF CONFIRMED.

Exit conditions:

- **HANDOFF CONFIRMED** → record the confirmation line, date, and round count in the review log; set the doc's Status to CONFIRMED.
- **A question only Anthony can answer** (a preference, an authorization, a fact not on disk) → put it in Open questions, ask Anthony, and do not declare the handoff complete until it's answered and re-confirmed.
- **3 rounds without confirmation** → stop, keep Status DRAFT, and report to Anthony exactly what Codex still considers blocking. Never grind past 3 rounds and never declare confirmation Codex didn't give.

If `codex exec` itself fails (login expired, model unavailable), report the exact error and fix cause-first — a skipped review is not a passed review.

## Step 4 — Wrap up

1. Commit `docs/CODEX-HANDOFF.md` (and any doc/link updates) and push, following `finish-and-verify` — allow-list gitignores and local-only/confidential boundaries apply as always.
2. Tell Anthony, leading with the result: handoff confirmed (or not, and why), the doc path, and how many review rounds it took.
3. Give him the launch prompt in a code block, plus the recommended Codex model/effort using the `steps` rubric (default for real build work: `gpt-5.6-sol · high`):

```text
Read docs/CODEX-HANDOFF.md and its Handoff review log, then continue the remaining work in order. Log progress back into that file.
```

## Picking up a handoff (Codex side)

This skill is shared with Codex. If you are Codex starting from a `CODEX-HANDOFF.md`:

1. Read the entire doc **including the Handoff review log** before touching anything — the log holds answers to questions you will otherwise re-ask.
2. Boundaries section is binding; when it says ask Anthony, ask Anthony.
3. Work the Remaining work list in order against its acceptance criteria.
4. Log what you complete, discover, or change back into `CODEX-HANDOFF.md` (current state + a dated note in the review log) so the doc stays the single source of truth for the next session, whichever agent runs it.
