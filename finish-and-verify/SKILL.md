---
name: finish-and-verify
description: Finish project or artifact work with proportional testing, real-user validation, diff inspection, independent review for important changes, documentation and link updates, private GitHub backup, and an evidence-based handoff. Use when Anthony says finish, verify, test everything, review the work, make sure it works, complete the project, prepare a handoff, back it up, or when file-changing owned-project work is ready to conclude.
---

# Finish And Verify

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

## Inspect and review

1. Review the complete diff or changed artifact for accidental scope, secrets, stale links, incomplete states, and regressions.
2. For important work—especially authentication, money, personal data, production schema, shared infrastructure, broad refactors, public output, or irreversible migrations—use a fresh independent reviewer. This skill explicitly authorizes bounded review delegation when the environment supports subagents.
3. Give the reviewer the request, acceptance criteria, changed artifacts, and verification evidence. Do not give the reviewer the intended verdict.
4. Assign a distinct rubric: requirements, regression risk, security, usability/accessibility, documentation, or false-completion evidence.
5. Resolve each high-impact finding, explain rejected findings, and rerun affected checks.

Skip independent agents for tiny reversible edits when direct verification is stronger and faster.

## Project retro + survey (project completion only)

Triggers only for Anthony-owned projects where file-changing work was authorized — never for read-only reviews or external repos. Runs only when a PROJECT or the full plan completes (last section done, or Anthony says it's finished) — never per-section.

When completion is known at finish time, run the retro and survey BEFORE the final backup push in "Complete project records" below, so both land in the same commit. If survey answers arrive after that push, give them their own small commit/push — the handoff must say plainly whether the retro/survey made it into the pushed backup or followed in a separate one.

Assemble a ~1-page retro in the project's `docs/`, built ONLY from existing files (Build log, ledger rows, completion reports, decisions logs) — no new investigation. Cover: what shipped vs. planned, deviations, failure lessons worth a house rule, and setup-line accuracy. For a failure lesson, PROPOSE the house rule to Anthony; route it through `instruction-maintenance` only after he says yes — never add it unilaterally.

Then run a 2-minute survey: 3–5 clickable/numbered questions to Anthony — was the result what you wanted; what was annoying; keep or change the workflow; anything to remember. The survey never blocks completion: if Anthony declines or doesn't answer, record "survey declined/pending" in the retro file and close.

## Complete project records

When files changed in an Anthony-owned project:

- Inspect `USER-MANUAL.md`, `SETUP-GUIDE.md`, `CREATION-GUIDE.md`, and project-specific guides; update every affected guide and confirm unchanged guides remain accurate.
- Update the README quick links, live URL, and status.
- Update `/Users/anthony/Projects/README.md` when the backup-safe project summary, link, or status changed. Omit or redact confidential/local-only metadata unless its documented classification approves inclusion.
- Confirm sensitive or generated files are excluded before staging.
- Stage only explicit files or hunks. Inspect the staged diff against the recorded dirty-work baseline; never use blanket staging when unrelated work exists.
- Create a clear plain-English commit when the project permits local version control. For backup-safe work, push it to the existing authorized remote. For deliberately local-only work, never add or use a remote. For confidential work, use only a specifically documented and approved backup destination; otherwise verify the local commit and report the missing backup as an exact limitation.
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

Do not say “done” if an acceptance criterion, required check, documentation update, or backup is incomplete without an explicit blocker.
