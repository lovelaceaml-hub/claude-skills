---
name: finish-and-verify
description: Finish project or artifact work with proportional testing, real-user validation, diff inspection, risk-based review, documentation and link updates, private GitHub backup, and an evidence-based handoff. Use when Anthony says finish, verify, test everything, review the work, make sure it works, complete the project, prepare a handoff, back it up, or when file-changing owned-project work is ready to conclude.
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

# Finish And Verify

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

## Reconfirm the contract

1. Restate the requested outcome and list each acceptance criterion.
2. Compare current files, pending changes, existing failures, and user-visible behavior with the pre-change baseline; preserve unrelated user work.
3. Identify the strongest practical evidence for each criterion.

## Verify proportionately

- Run the smallest relevant automated checks first, then broader checks justified by risk.
- Reproduce the original failure before and after a bug fix when practical.
- For UI work, use the actual interface in an isolated browser state or test account. Check the main path, a representative phone-sized view, relevant empty/error states, and keyboard focus when interactive controls changed. Do not clear Anthony's real browser data or mutate production merely to verify.
- For documents, spreadsheets, presentations, PDFs, images, or reports, inspect the real rendered output, not only the source text.
- For research, confirm that material claims have current direct sources and that inference is labeled.
- Record exact successes and failures. Never turn an unrun check into a claim of verification.

## Inspect and prepare final review

1. Review the complete diff or changed artifact for accidental scope, secrets, stale links, incomplete states, and regressions.
2. Prepare a reviewer brief with the request, acceptance criteria, changed artifacts, and verification evidence. Do not give the reviewer the intended verdict.
3. Assign the independent reviewer a distinct rubric: requirements, regression risk, security, usability/accessibility, documentation, or false-completion evidence.
4. For important high-risk work, even before project or full-plan completion, run a fresh independent review inside the work's authorized privacy, data, provider, and permission boundary; resolve material findings and rerun affected checks.
5. At a completion boundary, do not run the final reviews until every affected project record, and, only when the owned-project retro/survey trigger below applies, that outcome, is part of the complete payload.

## Project retro + survey (project completion only)

Triggers only for Anthony-owned projects where file-changing work was authorized, never for read-only reviews or external repos. Runs only when a PROJECT or the full plan completes (last section done, or Anthony says it's finished), never per-section.

When completion is known at finish time, run the retro and survey before the declared review tier below, so both enter the final payload. If survey answers arrive after that push, treat them as a new bounded follow-up payload with proportional verification and any risk-triggered review, then give them their own small commit/push. The handoff must say plainly whether the retro/survey made it into the pushed backup or followed in a separate one.

Assemble a ~1-page retro in the project's `docs/`, built ONLY from existing files (Build log, ledger rows, completion reports, decisions logs), no new investigation. Cover: what shipped vs. planned, deviations, failure lessons worth a house rule, and setup-line accuracy. For a failure lesson, PROPOSE the house rule to Anthony; route it through `instruction-maintenance` only after he says yes, never add it unilaterally.

Then run a 2-minute survey: 3 to 5 clickable/numbered questions to Anthony, was the result what you wanted; what was annoying; keep or change the workflow; anything to remember. The survey never blocks completion: if Anthony declines or doesn't answer, record "survey declined/pending" in the retro file and close.

## Prepare project records

When files changed in an Anthony-owned project:

- Inspect `USER-MANUAL.md`, `SETUP-GUIDE.md`, `CREATION-GUIDE.md`, and project-specific guides; update every affected guide and confirm unchanged guides remain accurate.
- Update the README quick links, live URL, and status.
- Update `$PROJECTS_ROOT/README.md` when the backup-safe project summary, link, or status changed. Omit or redact confidential/local-only metadata unless its documented classification approves inclusion.
- Confirm sensitive or generated files are excluded before staging.
- Stage only explicit files or hunks. Inspect the staged diff against the recorded dirty-work baseline; never use blanket staging when unrelated work exists.

## Run the declared review tier

- **Hygiene sweep first.** Before any reviewer runs, a Gemini 3.8 Flash (Low) pass clears the mechanical findings: dead links, missing files, stale README quick links, `$PROJECTS_ROOT/README.md` freshness, and Build-log and trailer format. Fix what it finds, then review. The sweep is not a review and never substitutes for one.
- **The Claude reviewer is Opus 5.5 · high, at every boundary** (Anthony's ruling, 2026-10-01: "only use opus 5.5. Gemini flash 3.8 can be used for hygiene"; Sonnet, Haiku and Fable are retired, see `steps/references/routing.md`). A code diff **Claude** wrote may go to **`gpt-6.1-sol` · high · read-only** instead, spending Codex's pool rather than Claude's scarce weekly; a diff the Codex executor wrote never does, whoever writes never grades their own work.
- This skill authorizes bounded independent-review delegation only when the plan or Anthony requests it, or when the work is genuinely high-risk. Routine completions use the controller's review once and do not start an independent reviewer automatically. Keep any requested independent review inside the work's authorized privacy, data, provider, permission, and ownership boundaries. In `codex-dispatch`, Claude remains the controller and code-diff grader while `gpt-6-astra` remains the plan/artifact critic.
- When an independent review is requested, use an owner-only isolated, verdict-sanitized review root with no path back to the live repository. An already-authorized provider-native fallback must receive only the same history-free, verdict-sanitized, controller-manifest-verified payload through runtime context, have no direct live-repository access, and have write tools mechanically disabled. Plan mode alone in the live repository is insufficient. Apply this rule to single- and multi-repository payloads alike, and delete every isolated review root and prompt after the verdict.
- For a multi-section plan, the complete payload includes the cumulative diff from the recorded pre-plan baseline through every committed section plus final working changes, minus the recorded pre-existing dirty-work baseline; do not review only the last section's working tree or attribute unrelated user work to the plan. For direct ad-hoc work without a Steps plan, use the initial dirty-tree evidence captured by `project-lifecycle`; if work is already underway without a trustworthy baseline, reconstruct scope from Git evidence or leave completion pending rather than guessing.
- Keep a requested independent review independent: use a history-free export with no `.git`, remote, or worktree link; remove prior reviewer verdicts and conclusions from the reviewer payload; retain the exact acceptance criteria and facts-only evidence. Before each reviewer launch, verify the controller-generated manifest and hashes so empty, altered, extra, or incomplete exports fail closed. A required review that does not pass enters the shared five-consecutive-failure correction and retry loop.
- For a completion payload spanning repositories, build a separate owner-only isolated, verdict-sanitized review root for each authorized repository and have the controller synthesize the cross-repository result; do not expose a live repository or one repository's unrelated contents merely to let another repository's reviewer see everything. If a contract prohibits scratch copying, use only an already-authorized provider-native reviewer with the same history-free, verdict-sanitized, controller-manifest-verified payload supplied through runtime context, no direct live-repository access, and mechanically disabled write tools.
- Resolve accepted findings, rerun affected checks, rebuild the verdict-neutral payload, and retry the required reviewer while meaningful progress continues. Ask Anthony only after five consecutive unsuccessful results for the same gate, or earlier when only Anthony can answer or new authority is required. Record the truthful trailer for the review actually performed.

## Commit and back up owned work

When files changed in an Anthony-owned project:

- Create a clear plain-English commit when the project permits local version control. For backup-safe work, push it to the existing authorized remote. For deliberately local-only work, never add or use a remote. For confidential work, use only a specifically documented and approved backup destination; otherwise verify the local commit and report the missing backup as an exact limitation.
- For a completion commit with a requested completion review, immediately after committing and before any push or local-only finalization, compare the cumulative repository change set from the recorded baseline through post-commit `HEAD` against the post-validation manifest. If a hook, formatter, or staging change altered the reviewed payload, leave the commit local, rebuild the payload, and follow the shared five-consecutive-failure correction and retry rule before any push or local-only finalization. Interim commits use their declared proportional review tier.
- Before pushing, confirm the remote owner, authorized visibility, branch, and whether the push triggers a deployment or publication. Private is the default; public visibility is valid only when Anthony explicitly authorized it for this exact project. Use a non-deploying private branch when backup is authorized but production release is not.
- After pushing, verify the remote contains the intended commit, its visibility matches the explicit authorization, and the final local status still contains every unrelated user change untouched.
- If the push fails, report the local commit hash, confirm the work remains safe on the Mac, preserve unrelated changes, and explain the exact recovery step in plain language.

Do not commit or push changes from unrelated repositories merely because they are visible in the workspace.

## Handoff

Lead with the result. Include:

- What works now.
- A direct clickable file or live link.
- The verification performed and its result.
- Important reviewer findings resolved.
- Documentation and authorized-backup status.
- Any known limitation or uncertainty.
- Only the remaining action Anthony genuinely must take.

Do not say “done” if the declared review, acceptance criterion, check, documentation update, commit, or authorized backup is incomplete. Report the blocker and leave completion pending.
