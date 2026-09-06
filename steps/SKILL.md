---
name: steps
description: >-
  After every completed planning session, ask Anthony whether to use
  Parallel, Steps, or Full project, then begin implementation only in a
  fresh chat. Parallel launches every independent lane in the plan from one
  kickoff; Steps implements one plan unit per chat; Full project implements
  the entire approved plan in one chat. Always annotate every plan unit with
  model, effort, lane, review, and agent recommendations. Runs in Claude
  Code, Codex, and Antigravity (agy). Also active for the whole session when
  Anthony's
  prompt says "Implement <Project> — Step/Section/Phase <ID>: <title> — at
  <path>" (or the older bare "Implement step/section/phase <ID> of the plan at
  <path>"), "Implement the full <Project> plan at <path>", "Run the
  <Project> plan in parallel at <path>", or "Run the <Project> plan lane
  <lane ID>: <lane title> at <path>".
---

# Steps mode

This skill has three implementation modes. In all modes, planning ends with a choice and implementation starts in a fresh chat. The plan file is the shared memory between chats.

**Parallel:** one kickoff launches every independent lane the plan declares, all at once. The plan states its runner, coordinator or fresh chats, and marks the few lanes that must wait on another; an integration lane always runs last to merge, resolve findings, and deploy. See `references/parallel.md` for the worktree recipe, the integration checklist, and the lane state vocabulary.

**Steps:** one section per fresh chat. The current chat implements only the selected section, logs it, and hands off the next section.

**Full project:** the entire approved plan is implemented in one fresh chat. The new chat still reads the full plan, uses each section's setup line, and records progress in the Build log, but it does not stop for a section-by-section handoff.

## Lanes and the planning gate

A **lane** is the runtime that owns implementation for one plan section. Every section declares exactly one lane.

- **Default lane: Codex.** Sol leads the section and delegates bounded production implementation to the tuned `executor_luna` role.
- **Claude lane: by exception.** Use it when Anthony assigns Claude or the work specifically benefits from Claude's runtime.
- **Antigravity lane: backup.** Use it only when the plan or Anthony assigns it.
- **One writer per worktree.** Concurrent lanes each get their own worktree, or their own repository, so no two writers touch the same files at once; shared files, schemas, and integration points keep one owner and run sequentially. A lane change happens only at a section boundary, requires Anthony's explicit choice, and is appended to the plan's Build log before the new lane starts; these lane change rules apply per lane, not to the whole project.
- **Shared memory:** the durable plan, its Build log, and committed design artifacts. Chat memory is never the handoff contract.

A Codex-lane section may also execute from inside a Claude Code chat through the `codex-dispatch` skill (`/Users/anthony/.claude/skills/codex-dispatch/SKILL.md`): the coordinator compiles a work order, dispatches Codex's executor non-interactively (`codex exec`, background), reviews the diff against the baseline, and reports. That still counts as the Codex lane: no lane switch, nothing extra in the Build log beyond the normal section entry. In this dispatched flow the section's code review belongs to Claude (the orchestrator plan's locked decision 4: Claude grades Codex's code, never the reverse); the per-section Sol requirement is satisfied by Sol's read-only critiques of plans and artifacts in that flow, not by Sol grading the executor's diff. If a `codex-dispatch` section reaches a completion boundary, Claude is the active controller and performs the completion gate's complete-diff controller review; Sol remains the plan/artifact critic rather than grading the executor's diff. Do not use the Claude-dispatch path when the current request and repository contract do not authorize the cross-provider access it needs; leave that dispatch pending. The `reviewer_terra` *role's* code-diff exception, the privacy/provider-boundary one, belongs only to an already-authorized interactive Codex lane, never to `codex-dispatch`. That is separate from the ordinary route where a diff **Claude** wrote is reviewed by `gpt-5.6-terra`, which needs no exception because Terra did not write it. Never run an interactive Codex session in the same worktree while a dispatch is in flight there.

### Plan-review gate

Claude normally drafts the plan. For any plan that has three or more sections, is irreversible, or touches real people's data, get a read-only adversarial critique from Sol. In every mode this critique launches alongside the first implementation unit (in Parallel mode, alongside the first lanes; in Steps and Full project mode, alongside the first section's fresh chat), never gates finalizing the plan or launching that unit, and never blocks it from continuing:

```text
codex exec --sandbox read-only --json --ignore-user-config --ignore-rules \
  -c features.hooks=false -c web_search=disabled -c project_doc_max_bytes=0 \
  -c allow_login_shell=false -c approval_policy=never --skip-git-repo-check \
  -C "<absolute project path>" -m gpt-5.6-sol -c model_reasoning_effort=high -
```

Pass a brief on stdin that names the absolute plan path and says: argue against the plan; identify missing decisions, unsafe assumptions, untestable acceptance criteria, scope creep, rollback gaps, and sections too ambiguous for Luna. The critique is advice, not the canonical plan. Its accepted findings become new or revised lanes (Parallel mode) or new or revised sections (Steps and Full project mode), resolved before the completion review rather than by rewriting the plan before anything launches. Claude resolves the critique, updates the plan, and records any deliberately rejected material concern. If the cross-runtime call fails, show Anthony the complete critique brief as a copy-paste block; never silently skip the gate.

Every plan declares its attacker, or attackers, as a unit of their own: the Lane 0 pattern, a read-only critic lane with no dependencies on any other unit. In Parallel mode the receiving chat launches this critic lane together with the first lanes. In Steps or Full project mode the first section's chat launches it alongside that first section. It carries its own setup line like any other unit, model and effort included, so no chat has to guess who runs it or when; the Execution envelope's Critique line below names it for the chat that receives the kickoff.

### Author for Luna

Write every section so `executor_luna` can execute it without rediscovering the architecture: absolute paths, bounded ownership, protected areas, settled interfaces, observable acceptance criteria, exact verification commands, and required completion output. Keep it one-chat-sized. If an executor encounters a design or product ambiguity that would change the result, it must stop, ask Anthony **one** question, and record the ambiguity and answer in the Build log.

## Mandatory post-planning choice

After **every completed planning session**, including a one-section or otherwise small plan:

1. Make the plan durable if needed, number its sections, annotate **every** section with the setup line below, and add a `## Build log` section. If the plan declares two or more independent lanes, also add one plan-level `Runner: coordinator | fresh-chats` line near the lane list.
2. Ask Anthony exactly:

   > Do you want to implement this as **Parallel** (all independent lanes at once from one kickoff), **Steps** (one section per fresh chat), or **Full project** (all sections in one fresh chat)?

   Recommend **Parallel** first, and lead with it, whenever the plan has two or more independent lanes; otherwise Steps stays the ordinary default. This skill's question text above is the canonical wording; the shared policy's rule 8 describes this choice but does not restate it.
3. Do not begin implementation in the planning chat. Wait for Anthony's choice.
4. Once he chooses, give him the appropriate copy-paste prompt and begin only when that prompt is used in a new chat. Every prompt names the project and, for Steps, the plan unit's own label, identifier, and title — pulled straight from the plan's H1 and that unit's header (see the "Naming the chat" box below) — so the fresh chat's session title is never just "Step A2 implementation" or "Section 2 implementation":

   **Parallel**

   ```text
   Run the <Project Name> plan in parallel at <full path to plan file>

   Read first: <full path to plan file> (including its Build log) and <absolute path to the plan's run tree>/INDEX.md
   ```

   **Parallel, single lane** (fresh-chats runner: Anthony opens one fresh chat per lane
   himself, using this form for that one lane; the integration lane uses the same form,
   naming its own lane ID and title):

   ```text
   Run the <Project Name> plan lane <lane ID>: <lane title> at <full path to plan file>

   Read first: <full path to plan file> (including its Build log) and <absolute path to the plan's run tree>/INDEX.md
   ```

   **Steps**

   ```text
   Implement <Project Name> — <Step|Section|Phase> <ID>: <unit title> — at <full path to plan file>

   Read first: <full path to plan file> (including its Build log) and <absolute path to the plan's run tree>/INDEX.md
   ```

   **Full project**

   ```text
   Implement the full <Project Name> plan at <full path to plan file>

   Read first: <full path to plan file> (including its Build log) and <absolute path to the plan's run tree>/INDEX.md
   ```

This choice is mandatory even when the plan has only one section. Parallel launches every independent lane named in the plan from a single kickoff and hands the merge, findings, and deploy to the integration lane; Steps hands off one section at a time; Full project runs every section in one chat. The model, effort, lane, review, orchestration, rationale, and fallback guidance below applies in all three modes.

Every section carries a **setup line**: model, effort level, lane, review tier, and orchestration. Use solo by default; name helpers or a fan-out only when Anthony or the approved plan explicitly authorizes them. Anthony gets that setup line with the handoff prompt.

All three runtimes load this same file. Work out which one you are in — Claude Code, Codex, or Antigravity (agy) — and use that runtime's card near the bottom. They do not offer the same model names or the same effort rungs.

**Naming the chat.** Every fresh-chat kickoff and handoff prompt states the project and plan unit by name — never just a bare identifier — because the very first line of that prompt is what any session-naming feature has to work with. Preserve the label and identifier used by the plan: `Step A2` stays `Step A2`, `Section 4` stays `Section 4`, and `Phase 3` stays `Phase 3`. Take `<Project Name>` from the plan file's own H1 (drop any subtitle after an em dash) and the unit title from that unit's header (e.g. `## Step A2 — Nothing lands on a blank page` → `Step A2: Nothing lands on a blank page`) — both already exist in every plan, so this only means carrying text that's already there into the prompt. If the runtime you're in exposes a way to rename the current chat directly, use that same `<Project> — <unit label and ID>: <unit title>` phrasing; otherwise trust the kickoff sentence to carry the name through on its own.

## Preparing the plan and fresh-chat handoff

1. Find the plan: an approved plan-mode file, a plan in the project's `docs/`, or the conversation itself. If there is no real plan yet, build one first (for anything big, offer `/interview` to lock it).
2. Save the plan somewhere durable if it isn't already: project work → `docs/PLAN-<topic>.md` in that repo (committed); cross-project work → `~/.claude/plans/`. Number the sections. Each section must be one-chat-sized — finishable well before the context runs long; split any that aren't.
3. Annotate **every** section in the plan file with its setup line, using the rubric below. Write all runtime names so the plan reads correctly after a lane switch:

   ```
   ### Section 4 — Wire the booking form to Firestore
   Setup: frontier · high (fallback: balanced · high) · Lane: Codex · Review: controller + independent
     Claude: Opus 5 · high  (fallback: Sonnet 5 · high)
     Codex:  gpt-5.6-sol · high  (fallback: gpt-5.6-terra · high)
     Antigravity: gemini-3.1-pro-high · high  (fallback: gemini-3.7-flash-high · high)
   Worktree: <absolute path or "shared, single writer">
   Depends on: <lane IDs or none>
   Agents: none
   Reviewers: controller=<exact runtime/model>; independent=<exact runtime/model or none>
   Hygiene: Haiku 4.5 · low sweep before review
   ```

   A plan built for **Parallel** mode also carries one plan-level `Runner: coordinator | fresh-chats` line near its lane list, stating whether a single chat launches and coordinates every lane or Anthony opens a fresh chat per lane himself.

   Every plan also gives its attacker, or attackers, the Lane 0 pattern from the Plan-review gate above, the same kind of setup line as any other unit: model, effort, and a Review of `none`, since a critic lane is the reviewer rather than the reviewed. That is what lets the chat launching the first lanes, or the first section, know what to start alongside it.

   **Review models are picked separately from implementation models, and they default lower.** The controller reviewer for an ordinary section is **Sonnet 5 · high**. Use **Opus 5 · high** only at a project or full-plan completion boundary, for a genuinely high-risk section, when adjudicating a conflict, or when Anthony asks. A code diff **Claude** wrote may instead go to **`gpt-5.6-terra` · high · read-only**, which spends Codex's pool rather than Claude's scarce weekly; a diff Codex wrote never does — whoever writes never grades their own work. Every review is preceded by a **Haiku 4.5 · low** hygiene sweep (dead links, missing files, README quick links, Build-log and trailer format) so the reviewer spends its effort on substance, and Haiku also carries in-session lookups, renames, moves, and ledger rollups.

   Use `Review: controller` for ordinary internal sections. Use `Review: controller + independent` for user-facing, irreversible, or other high-risk sections. Existing durable plans that say `Review: Sol` or `Review: Sol + Opus` remain valid Codex aliases; do not silently drop their declared review. Fill the `Reviewers:` line with exact runtime/model choices; never leave the reader to infer them. The active runtime's controller owns the declared section review; if the plan requests an independent reviewer, keep it inside the authorized provider/runtime boundary. There is no automatic completion override: routine completions stay controller-only unless the plan or Anthony says otherwise.

   Do all sections up front, not just the next one — Anthony can see the whole road, and the sizing is a check on whether the sections were split correctly.
4. Add a `## Build log` section to the plan file if missing. Before section 1 changes anything, record the provisional completion-review baseline commit for every target repository; the Section 1 implementation chat must confirm or re-record it immediately before its first edit. If a target is already dirty, preserve an exact repository-authorized local-only dirty-work baseline—tracked paths and binary diff plus byte-for-byte snapshots, paths, and SHA-256s for non-sensitive untracked files. When the repository contract and current request authorize outside-repository local storage, keep it under `/Users/anthony/.claude/review-baselines/<SHA-256 of canonical repository root>/<plan-id>/` with owner-only permissions; otherwise use an explicitly project-authorized in-place local-only method or leave completion pending. Never stage, sync, or expose that artifact to a reviewer. Never copy a credential, PHI, client-confidential file, private image, or other sensitive untracked file into this cache. For every excluded sensitive or ignored path that could be touched, record only owner-local path, object type, mode, and SHA-256 evidence without copying contents; compare it again at completion. If the contract prohibits even that local fingerprint, keep the path unchanged and out of scope or fail closed before editing. Keep the opaque-ID-to-exact-path mapping in an owner-only sidecar beside the baseline (or in the project-authorized in-place local-only store); the sidecar never enters Git, backup, or any reviewer payload. The Build log records only the opaque baseline ID and whether the storage method is authorized external or in-place, never the path. Remove the exact local baseline and sidecar after final commit/push verification or when the plan is abandoned. If a plan is already underway, reconstruct the explicit section commit range from existing Build log and Git evidence; never guess or silently treat the current working tree as the whole plan.
5. Complete the mandatory post-planning choice above. Do not implement here.

## Execution envelope

Every kickoff prompt and chip includes this compact contract. Fill it with facts from the approved plan; never leave a receiving runtime to infer scope.

Every plan in every mode keeps a record tree at `docs/runs/<plan-id>/` (or `~/Projects/docs/runs/<plan-id>/` for a cross-project plan), not only a Parallel-mode one. In Parallel mode the lane id names each lane's own file under `lanes/`. In Steps and Full project mode the lane id is the section id instead, so a section's file is named the same way, for example `lanes/SA2.md` for Section A2, `lanes/STA2.md` for Step A2, or `lanes/PA.md` for Phase A, matching what `new-run-tree.sh` actually produces; the board is generated from the same tree the same way, and the Board line below may simply read "pending" until a board has actually been published for that plan.

Two scripts build and render that tree: `bash /Users/anthony/.claude/scripts/new-run-tree.sh <project-docs-dir> <plan-id> <absolute plan path>` creates it, reading the plan's `### Lane N:`, Section, Step, and Phase headers to list every unit; `node /Users/anthony/.claude/scripts/lane-board.mjs <run-tree-dir> <out.html>` renders the board fragment the coordinator publishes with the Artifact tool, and `node /Users/anthony/.claude/scripts/lane-board.mjs --check` self-tests it.

```markdown
## Execution envelope
- Project / unit: <plan H1> — <unit label, ID, and title>
- Lane: <Codex | Claude | Antigravity>
- Read first: <three confirmed absolute file paths; the plan including Build log is always first>
- In scope: <bounded deliverables and owned files>
- Protected / out of scope: <files, systems, data, and later sections not to touch>
- Acceptance: <observable completion criteria>
- Verify: <exact commands or walkthroughs>
- Completion output: <Build log facts, changed files, verification evidence, commit/push status, limitations, and next-section handoff>
- Record file: docs/runs/<plan-id>/lanes/<lane-or-section-id>.md
- Board: <artifact URL or pending>
- Critique: <attacker lane ID and model, or the Sol brief path, or none with reason>
```

**Every Codex-lane section also carries a fenced allowlist block** — one absolute path per line, `#` for comments:

````markdown
```allowlist
/Users/anthony/Projects/example/src/form.ts
/Users/anthony/Projects/example/src/api.ts
```
````

This is what `codex-dispatch/scripts/compile-order.mjs` reads to build the section's machine-readable ownership boundary. Include every path any dispatched writer may own, including documentation paths assigned later through Doc-writer's narrower `Files you own` facts; Luna receives the implementation paths, while Doc-writer receives only the normalized intersection of its documentation-only ownership and this block. The compiler normalizes absolute paths before comparing them. It **fails closed**: no fenced block, an empty block, or any line that is not an absolute path, and it refuses to compile rather than guessing. Prose in `In scope` is for Anthony and the reviewer; the fenced block is the machine-readable contract, and the two must agree.

The envelope carries the section's model, effort, fallback, agents, and review tier immediately above or below this block. For real-people data, name the privacy boundary and any no-print/no-copy rule explicitly.

## Reviewer contract

Every review brief uses this shape:

```markdown
You are a read-only reviewer. Do not edit files or Git state.
Review in this order: correctness → security/privacy → compatibility/regressions → tests/evidence → operability/handoff.
Passing tests are evidence, not proof. Check the diff and the observable contract.
Return only actionable findings, highest severity first, with file/line or reproducible evidence.
If there are no material findings, say so and name what you actually checked.
Do not report style nits.
```

**Material**, for "no material findings" above and for every completion review: a defect that would corrupt or lose a file, expose data, mislead the user into a wrong write, break a documented journey, or fail an accessibility or contrast requirement on a journey the user takes. List a non-material note; do not count it as a finding.

**Behavior tests, not source-text regexes.** Every helper writes behavior tests for anything it changes: render the module, call the function, drive the DOM in plain Node without jsdom where possible, or assert on server responses. A regex over the source text is not a test. Existing regex tests may stay.

Give the reviewer the request, execution envelope, complete diff, verification evidence, and only facts-only, verdict-stripped excerpts from the approved plan and Build log. Remove all prior reviewer verdicts and conclusions from every independent-review payload before launch, including reruns. Never tell the reviewer what verdict to reach. A required reviewer failure is not a pass: log it and print the full review brief as a copy-paste fallback.

## Cross-runtime takeover

The active plan, its Build log, top-level `AGENTS.md`, and `docs/HANDOFF.md` are the runtime-neutral handoff. Before a lane takeover, ground from the real project in this order: project handoff/progress/plan docs; README and deploy configuration; recent Git history and status; then governing skills. Never guess remaining work.

The receiving runtime must be able to distinguish verified state from assumptions and find: numbered remaining work with observable acceptance criteria; exact run/test/deploy commands; branch and deployment traps; authoritative references; credential locations by name only; privacy, local-only, schema, and external-action boundaries; and unresolved questions. Put those facts in the canonical project files above, not only in chat.

Use the section's read-only reviewer contract to argue against takeover readiness. Fold every accepted answer into the canonical files and Build log. When a required review does not pass, correct in-scope findings and retry while meaningful progress continues. Ask Anthony only after five consecutive unsuccessful results for the same gate, or earlier when only Anthony can answer or new authority is required. A failed reviewer call or an unconfirmed handoff remains pending until the correction loop passes or reaches that stop condition.

Legacy `docs/CODEX-HANDOFF.md` files remain historical evidence. Read one when the active plan points to it, migrate any still-open contract into `AGENTS.md`, `docs/HANDOFF.md`, and the active plan, and do not create a new runtime-specific handoff file.

When Anthony chooses **Steps**, the fresh chat implements ONLY the first unfinished section (or the section Anthony named).

When Anthony chooses **Full project**, the fresh chat implements every unfinished section in order, using the setup line for each section and recording progress in the Build log.

## Picking the model, effort, and orchestration

Every model and every effort rung is available for the primary pick, the secondary pick, and for agents — the rubric chooses, it does not fence anything off. Always give a **primary** and a **secondary**, each with one short reason and the benefit. Say which to pick and when the fallback is the better trade.

**Pick the pool before the tier.** Anthony's providers bill to independent quotas, and Claude's shared weekly (`seven_day`) is consistently the scarce one while Codex and Antigravity sit near idle. Route by *job* first — `references/routing.md` holds the table and the continuous rule — then choose the tier within whatever pool that job lands in. Claude's shared pool is reserved for what Anthony wants it doing: authoring plans, reviewing code diffs, and adjudicating conflicts. Implementation, verification, exploration, and internal prose default to Codex. The rubric below still decides *how hard* to think; routing decides *whose quota pays for it*.

The Implementation row itself, its exact model and gating pool, lives in `references/routing.md` and is never restated with numbers here, so this file cannot go stale against the live table. The one number-free constant worth stating once: when a lane's pool reaches 100 percent mid-batch, that lane spills to Gemini 3.8 Flash first, then Sonnet 5; it never spills to Opus 5 or Fable.

**By what the section actually is**

| The section is… | Primary | Secondary |
| --- | --- | --- |
| Architecture, data model, auth, money, anything irreversible or hard to unwind | frontier · xhigh — thinks the whole shape through before writing; catches the choices you'd regret | frontier · high — same judgment, noticeably less waiting; fine when the plan already settled the design |
| A normal build section: several files, clear spec, real integration | frontier · high — the default for real work; holds a multi-file change together | balanced · high — faster and lighter on the subscription; only when the section is genuinely spelled out |
| Debugging something that already failed once | frontier · xhigh — a failed fix usually means a wrong assumption, and that needs thinking, not speed | frontier · max — second failed attempt only. At the third, stop: name the wrong assumption and ask ONE question (shared policy) rather than grinding at max |
| UI polish, design pass, copy people read | frontier · high — taste and consistency across a whole screen | balanced · high — a small bounded tweak on an already-approved design |
| Config, wiring, docs, link updates, one or two files, no judgment calls | balanced · medium — quick, and there is nothing here to get clever about | fast · low — mechanical work with no judgment call: renames, moves, boilerplate, link checks, Build-log hygiene, ledger rollups, quick in-session lookups |
| Verification, backup, handoff | frontier · high — verification is where quiet failures get caught | balanced · medium — when the section shipped nothing user-facing |

**Effort ladder** — `low` mechanical / `medium` clear plan, ordinary edits / `high` the honest default for a build section / `xhigh` design decisions, correctness-critical work, a second attempt at a bug / `max` last resort after repeated failure or a real unknown.

**Rules**

- Unsure → **frontier · high**. Say it's the default and why the section didn't argue for anything else.
- For anything irreversible, user-facing, or touching real people's data (church members, patients, finances), recommend the frontier tier. If you recommend lower, give the one-line reason in the same breath.
- **This rubric sizes the implementation, not the review.** The review tier is chosen separately and defaults to balanced — Sonnet 5 for an ordinary section, Opus 5 only at a completion boundary, for a genuinely high-risk section, for adjudication, or on Anthony's request. A frontier implementation does not automatically earn a frontier review.
- When a section is hard, raise the **effort** before changing the model.
- State the cost in Anthony's time, concretely: "xhigh means a bit more thinking before the first edit — worth it here because a wrong schema costs an evening."

## Orchestration — solo, helpers, or a fan-out

The `Agents:` line completes the setup. Most sections are solo; say `Agents: none` and move on.

- **Helper agents** — use only when Anthony or the approved plan explicitly authorizes a bounded helper; otherwise keep the section solo.
- **Independent reviewer** — use one only for a high-risk section or when the plan/Anthony explicitly requests it. Keep it within the project's authorized provider/runtime boundary and use the reviewer contract above. Sonnet 5 is the ordinary choice; `gpt-5.6-terra` · high · read-only is an equally routine choice for document/fact/completeness work and for code diffs **Claude** wrote (never for Codex's own diffs); Opus 5 is for completion boundaries, genuinely high-risk sections, and explicit requests.
- **Hygiene sweep** — before any reviewer runs, a Haiku 4.5 · low pass clears the mechanical findings: dead links, missing files, stale README quick links, Build-log and trailer format. It is not a review and never substitutes for one; it just keeps the reviewer off janitorial work.
- **Full fan-out** — opt-in only. Anthony must request `ultracode` or the approved plan must name the exact agents and files. Never start it merely because a section is wide; state the expected cost and wait if authorization is missing.
- **Writer ownership**: concurrent writers need disjoint absolute-path ownership. Shared files, schemas, interfaces, indexes, and integration points keep one owner and run sequentially.

## During a section

- Read the FULL plan plus its Build log before touching anything — earlier chats record their deviations there, and the plan outranks memory.
- Confirm the section's declared lane matches the runtime actually running. If Anthony explicitly switches lanes at this boundary, update the Build log before implementation.
- At the start of Section 1, before its first edit, confirm the provisional repository baseline still matches `HEAD` and the dirty-work evidence; if not, record a new authorized baseline and explain the change in the Build log.
- Do only this section's work. Out-of-scope discoveries go into the Build log; do not create a background task automatically. Anthony may request a separate task explicitly.
- Follow the execution envelope. If an unresolved design or product choice would materially change what Anthony receives, stop, ask Anthony one question, and log the answer.
- The ADHD reply rules apply: progress line every working turn.
- If the section turns out harder than its setup line assumed, say so, tell Anthony what to switch to, and log it.

## During a full project

- Read the FULL plan plus its Build log before touching anything.
- Immediately before the first Section 1 edit, confirm every provisional repository baseline still matches `HEAD`; if not, re-record the baseline and exclude intervening unrelated work.
- Work through every unfinished section in order; do not omit or silently redesign a section.
- Use each section's setup line. If the current model or effort does not match, state the mismatch before starting that section and follow Anthony's direction.
- Record each completed section in the Build log, including deviations and setup-line accuracy.
- Run the full verification and wrap-up only after all sections are complete.

## Finishing a section

In **Parallel** mode, each lane gets a Sonnet 5 · high read-only review with the full reviewer rubric above on landing, not only the coordinator's own read. That review runs when the lane lands and never blocks another lane from starting or continuing; accepted findings are corrected in that lane's own worktree before merge, and the completion review below runs once over the merged, cumulative diff.

1. Verify the section's work (proportional — use `finish-and-verify` for every Anthony-owned project completion, every full-plan completion within one, and anything user-facing).
2. Before any review, append the current section's Build log pre-review facts: date, what shipped, deviations, lane used or switched, planned review tier and evidence destination, anything the next chat must know, and whether the setup line was right. Do not mark the section complete or send a `section-done` notification yet.
3. If this is the last section or otherwise completes an Anthony-owned project/full plan, update the affected final docs and links. Update the retro and survey record when this completes an Anthony-owned project or completes a full plan within an Anthony-owned project; never create those artifacts for an external repository or read-only review.
4. Run the section's declared review tier once — preceded by a Haiku 4.5 · low hygiene sweep (dead links, missing files, README quick links, Build-log and trailer format) whose findings you fix before the reviewer starts. The controller reviewer is Sonnet 5 for an ordinary section and Opus 5 at a completion boundary, for a genuinely high-risk section, or on Anthony's request; a code diff Claude wrote may go to `gpt-5.6-terra` instead. At a completion boundary, do not add an independent reviewer unless the plan or Anthony explicitly requests it. In `codex-dispatch`, Claude is the controller and code-diff grader while Sol remains the plan/artifact critic. The completion payload is the cumulative diff from each recorded repository baseline through all prior section commits plus the final working-tree changes, minus the recorded pre-existing dirty-work baseline—not only the last section's uncommitted diff. If this section is named by an earlier `Reviewed-by: pending Section N` trailer, include every deferred diff bearing that exact marker in Section N's review payload and record its disposition before reviewing Section N's own work; otherwise the deferral remains unresolved. Never claim a skipped or failed review passed.
5. Add every review result to the Build log. If an independent review was explicitly requested, use a fresh history-free export and controller manifest for each round. Resolve accepted findings, rerun affected checks, rebuild the verdict-neutral payload, and retry without asking while meaningful progress continues. Ask Anthony only after five consecutive unsuccessful results for the same gate, or earlier when only Anthony can answer or new authority is required. Make no further content edits after the clean final validation and record the truthful review trailer.
6. Commit and push (Anthony-owned projects). Use a real description and this trailer:

   ```text
   Implemented-by: <runtime/model> · Reviewed-by: <controller/model + independent reviewer/model> (clean final pass)
   ```

   For a reviewed interim section, use `Reviewed-by: <controller/model>` only when that controller personally performed the actual diff assessment. If the controller authored any changed line and a fresh read-only reviewer therefore performed the actual diff assessment, credit both with `Reviewed-by: <controller/model + actual reviewer/model>` even when the declared tier was controller-only. Use the same dual-credit form after both declared reviews. `Reviewed-by: pending Section N` is valid only for an interim section commit whose review is explicitly deferred to that named later section. No interim form is valid at either owned-project completion boundary.

   A post-completion retro or survey response that arrives after the clean final pass is a new bounded follow-up, not an interim section or a second completion claim. After proportional verification and any risk-triggered review, use `Implemented-by: <runtime/model> · Reviewed-by: <controller/model or controller + actual reviewer/model> (bounded follow-up)`; never reuse `(clean final pass)` for that later payload.

   At a completion boundary only, immediately after committing and before any push or local-only finalization, compare the cumulative repository change set from the recorded baseline through post-commit `HEAD` against the post-validation canonical-tree manifest and require exact equality: no extra or omitted path, no reintroduced deletion, no object-type or mode mismatch, and no content-hash mismatch. Do not compare only the final section's commit when the reviewed payload spans earlier section commits. If a hook, formatter, or staging change made the baseline-to-`HEAD` change set differ from the clean reviewed payload, do not push or finalize locally: rebuild the isolated payload and rerun both completion reviews. The invalid completion commit must remain local and be rewritten or recreated after the fresh clean pass so no false `(clean final pass)` trailer survives into later history. Interim commits follow their declared controller, independent, or deferred review tier and do not require a completion-only canonical manifest. After every required commit, push, and authorized backup verification succeeds, send `section-done`. A failed required finalization step leaves the section incomplete and sends `failure`, not `section-done`. For deliberately local-only or confidential projects with no authorized remote, verify the permitted local commit and documented local-only boundary instead; never create or use a prohibited remote merely to unlock the notification.

7. Unless this was the last section, include the next section's copy-paste handoff in the closing block. Do not create a background-task chip automatically. Create exactly one only after Anthony explicitly asks to start that next section; at the last section, create no chip.
8. **STOP. Do not start the next section.** Print the closing block below, verbatim in shape.
9. If that was the last section, all wrap-up edits must already be included before step 4's final reviews. Only after step 6 finalization succeeds, replace the closing block's entire next-chat setup and copy box with "the plan is complete," create no chip, and drop the next-section question; otherwise report completion pending and the exact failed finalization step.

### The closing block

Use the plan's own unit label and identifier throughout this block. Never translate
`Step A2` into `Section 2`, renumber an alphanumeric step, or collapse grouped steps.

Every section chat ends with this, in this order. It is fixed — same shape every time, so Anthony never hunts for the next action. The narrative part stays ~6 lines: what shipped, proof it works, and where the full detail lives (links, Build log) — never re-narrating what those files already say. The structural elements below (status list, links, next-chat setup, copy box, usage advice, what-I-need-from-you, questions) stay fixed.

```
<narrative, ≤6 lines: what shipped, proof it works, where the detail lives — links, not re-narration>

### Steps status
✅ <unit label and ID> — <title>
✅ <unit label and ID> — <title>
▶️ <unit label and ID> — <title>   ← just finished: <one line of what now works>
💭 <unit label and ID> — <title>
💭 <unit label and ID> — <title>

In **Parallel** mode, replace this step status list with one line per lane naming its identifier, title, and current state: `planned`, `running`, `landed`, `reviewed`, or `merged` (for example "L2, Steps skill and routing table, landed").

**Links:** [Project folder](/abs/path) · [PLAN.md](/abs/path/PLAN.md) · [Live site](https://…) · [<doc changed this chat>](/abs/path) · [Lane board](<artifact URL or pending>) · [Record tree](<absolute path>/INDEX.md)

### Next chat — <unit label and ID>: <title>
* **Lane:** <Codex | Claude | Antigravity> — <exact app-opening instruction>
* **Model:** <runtime model> (Effort: <level>)
* **Agents:** no — <one line why>
* **Review:** <controller/model | controller/model + independent reviewer/model> — read-only, rubric: <what it checks>
* **Hygiene:** Haiku 4.5 · low sweep before the review

<One line, his words not jargon: why THIS model and effort fit THIS section.
One line: the alternative model and effort, and when to switch to it.>

<copy box: the fenced kickoff prompt, all paths absolute>

### Usage advice
**Source:** [AI Usage Dashboard status](/Users/anthony/Projects/ai-usage-dashboard/data/status.json) · [Dashboard](http://127.0.0.1:8990)
**Advice:** <continue as planned | downshift next section | switch lane next section | wait for reset> — <one sentence using the live utilization and reset time>

### What I need from you
1. ‼️ <blocking item — his time in concrete units, with the clickable link>
2. <decision he owes>
3. <thing only he can do>
```

Then the questions, as the last thing in the turn — clickable where the runtime has buttons, a numbered list to type a reply to where it doesn't. Ask only what applies:

- **Route** — only when the chat surfaced a real fork. Options are the actual routes, recommendation first.
- **Your to-dos** — "Did you get to the items above?" → *Done* / *Not yet, hold the next section* / *Skip them, not blocking*.
- **Model** — "Use the recommended `<model · effort>`, or the alternative `<model · effort>`?"
- **Next unit** — "Start `<next unit label and ID>`?" → *Yes* / *Not yet*. On **Yes**: provide the copy-paste handoff and, only when Anthony explicitly requests it in Claude Desktop, create exactly one chip; never start the unit here. On *Not yet*, create nothing.

Rules that ride along:

- Every destination named anywhere in the block carries its link inline — project folder, plan file, live URL, any doc created or changed this chat, dashboards, repos, consoles. Local paths as clickable absolute links.
- The copy box sits after the reason paragraph and before the to-do list. Every path inside it is absolute.
- Build the status list from the plan's own Build log, never from memory or a recalled summary — memory goes stale and will show sections as pending that already shipped.
- Name the next section's lane and the app Anthony should open. For Claude use “Claude desktop app (Applications → Claude)”; for Codex use “Codex desktop app (Applications → Codex)”; for Antigravity use “Antigravity (open its IDE chat panel).”
- Never skip a part because "there's nothing to say." Write "Nothing — you're clear" under **What I need from you**; write the status list even when only one section is done.
- **Session hygiene:** a section chat self-titles per "Naming the chat" above. Do not auto-archive, call session-management tools, or leave a task running after the report; Anthony can archive the chat himself when he is finished.

### Live usage advice

Routing is continuous, not a rescue at 80%. Read the pools at every section boundary and route by job — `references/routing.md` is the table and the authority.

Read `/Users/anthony/Projects/ai-usage-dashboard/data/status.json` (and `config/config.json` when the config matters).

**Trust the data first.** If top-level `generatedAt` is more than 10 minutes old, `providers.<vendor>.ok` is false, `providers.<vendor>.stale` is true, or every relevant window is `expired`, say the data is not trustworthy and link the dashboard; do not invent advice.

**Read both windows** for the pool that gates the planned work — the 5-hour and the weekly. The 5-hour is what stops work mid-section; a weekly-only check walks into a wall. For Claude include the session, weekly, and applicable per-model windows; for Codex use `primary` unless the planned model is Spark, which has its own `spark` window; for Antigravity use the windows whose `models` include the planned model.

**A missing, expired, or stale window is `unknown` — never `0`.** Window keys come and go: `codex.spark` was absent from `status.json` at 02:00 on 2026-08-21 and present at 05:20, and Antigravity's 5-hour buckets frequently report `expired: true`. Unknown capacity is not headroom. Say so and ask.

- **Below 80%:** the routing row's primary.
- **80–94%:** take the row's named alternate and say why in one line. A code-diff review of **Codex-written** code that is currently authorized for Claude is exempt and stays there; the native interactive `reviewer_terra` role remains reserved for an authorized privacy or provider boundary that prohibits cross-provider review, never as a quota substitute. Routing a **Claude-written** diff to `gpt-5.6-terra` is not that exception — it is an ordinary row choice, allowed at any utilization.
- **95–99%:** finish the current section, then recommend switching the next section to a healthy lane when the work fits there; otherwise wait for the named reset.
- **100%:** do not start the next section on that provider. Give `resetsFriendly` and `resetsCountdown`; Anthony chooses another lane or waits.

**What is automatic and what is not.** Substituting a routing row's named alternate at 80% is automatic — that is the table doing its job, and it gets one line of explanation. Changing a *section's declared Lane* between runtimes is not: that is Anthony's call at the boundary, and it goes in the Build log before the new lane starts. Anthony's explicit override of any row wins immediately and without argument; log it and never re-litigate it.

**Timing is advisory.** Pools refill on a weekly rhythm (`references/routing.md` § Timing). When the planned pool is above 60%, name the reset that would give the work the most headroom. Anthony decides when anything starts.

Heads Up reset dialogs exist only when both `notifications.enabled` and `notifications.notifyOnReset` are true. If either is false, say no automatic reset ping is promised and give the exact reset time in the closing block.

### The chip

Only after Anthony explicitly asks to start the next section may a runtime that has background-task chips (Claude Code desktop) create exactly one chip. Otherwise, do not create one. When authorized, it runs locally; set its working directory to the project folder. Its prompt must stand alone — the receiving session shares no context:

- The kickoff line: `Implement <Project> — <next unit label and ID>: <title> — at <absolute plan path>`
- **Three docs to read first**, absolute paths. The plan file *including its Build log* is always one, and `docs/runs/<plan-id>/INDEX.md` is always the second when the plan keeps a record tree. For the third, name the best that actually exists, checked rather than assumed: a handoff or progress doc (`docs/HANDOFF.md`, `docs/PROGRESS.md`, `docs/CODEX-HANDOFF.md`), the project's governing skill, its `README.md`, or its user manual. Never name a file you haven't confirmed is there.
- The setup line verbatim: model · effort · fallback · lane · agents · review — inside the prompt, not only in the summary.
- The complete execution envelope from this skill.
- The safety facts that matter for that section: deploy commands, branch warnings, what not to touch, where credentials live, whether real people's data is in scope.
- A gate: confirm the Build log shows the preceding unit complete; if it doesn't, stop and report rather than working.

The chip's one-line summary carries `Model: X, effort: Y` so Anthony can set the picker before clicking. Chips complement the copy box, never replace it — they don't survive an app restart. Dismiss a chip that gets superseded.

### Chats that aren't a Steps section

An ordinary chat — a quick fix, a question, a one-off task — uses the scaled-down version: links for every destination named, the **What I need from you** list, and the questions when a real decision is open. No status list, no chip, no copy box, since there is no next section to hand off.

## Fresh-chat entry

A prompt of the form "Implement `<Project>` — Step/Section/Phase `<ID>`: `<title>` — at `<path>`" (or the older bare "Implement step/section/phase `<ID>` of the plan at `<path>`") means Steps mode is active for the whole session. Identifiers may be numeric or alphanumeric, such as `A2`. A prompt of the form "Implement the full `<Project>` plan at `<path>`" (or the older bare "Implement the full plan at `<path>`") means Full project mode is active for the whole session. No `/steps` is needed. Read the plan and Build log first, then follow the rules above.

A prompt of the form "Run the `<Project>` plan in parallel at `<path>`" means Parallel mode is active for the whole session: launch every independent lane the plan declares from this one kickoff, following the plan's declared runner and `references/parallel.md` for the worktree recipe and the integration checklist.

A prompt of the form "Run the `<Project>` plan lane `<lane ID>`: `<lane title>` at `<path>`" means Parallel mode is active for the whole session, scoped to that one lane only: implement just the named lane, or, when the named lane is the integration lane, run the integration checklist in `references/parallel.md`. This is the form Anthony uses under the fresh-chats runner, one fresh chat per lane.

Check the section's setup line against what is actually running. If it doesn't match, say so in one line before starting — "This section wants frontier · xhigh; you're on a balanced model. Switch, or say go and I'll work as-is." Then do what Anthony says. Never stall a whole section over it.

## Runtime card — Claude Code

- **Where he changes it:** the model selector in the Claude Code app; `/model` in the terminal.
- **Tiers:** frontier = **Opus 5** · balanced = **Sonnet 5** · fast = **Haiku 4.5**. Use the current picker as the availability source; do not maintain an exhaustive model catalog here.
- **Reviews default to balanced.** Sonnet 5 grades an ordinary section; Opus 5 is reserved for completion boundaries, genuinely high-risk sections, adjudication, and explicit requests. Haiku 4.5 runs the pre-review hygiene sweep and the in-session mechanical work — lookups, link checks, renames, moves, ledger rollups.
- **Efforts:** low, medium, high, xhigh, max — all five available.
- **Agents:** use the runtime's current read-only explorer, general worker, and planning/review roles by capability. A helper's model may be overridden when the surface supports it; verify the current role and effort controls instead of relying on a catalog copied into this skill.
- **Completion review:** at a project or full-plan completion boundary the controller review is Opus 5; interim sections stay on Sonnet 5. Run a *fresh* reviewer in addition only when the plan or Anthony explicitly requests independent review, or the work is genuinely high-risk. Use the same isolated, verdict-sanitized mechanism and delete its payload after the verdict. Never launch a review automatically for every completion. For a required review that does not pass, follow the shared five-consecutive-failure correction and retry rule.
- **Fan-out:** Claude stays solo by default outside a Parallel-mode plan. When an approved plan names Parallel mode, the lanes it lists launch together from one kickoff; every helper subagent sets its model explicitly, and Opus 5 and Fable never carry an implementation lane. Outside an approved plan's named lanes, `ultracode` remains the explicit opt-in for multi-agent orchestration; never treat an approved section alone as permission to spawn helpers.

## Runtime card — Codex

- **Where he changes it:** Codex's `/model` picker, or per-run flags `-c model=… -c model_reasoning_effort=…`. Don't hand-edit `~/.codex/config.toml` for a one-off section — that file's reviewed baseline is `gpt-5.6-sol` / `high`.
- **Tiers:** frontier = **gpt-5.6-sol** · balanced = **gpt-5.6-terra** · fast = **gpt-5.6-luna** through a tuned role when available. Use the current `/model` picker and `/Users/anthony/.codex/agents/*.toml` role pins as the availability source; do not maintain the broader Codex model catalog here.
- **Efforts:** low, medium, high, and xhigh are normal section choices; tuned 5.6 roles may pin max. Confirm the current model's supported rungs before recommending anything outside the section's setup line.
- **Build routing:** Sol is the sole root/controller. It stays solo for small or sequential work, delegates a few disjoint capsules directly to `/Users/anthony/.codex/agents/executor_luna.toml`, uses logical Terra supervision for different permission envelopes, or creates true `/Users/anthony/.codex/agents/coordinator_terra.toml` branches for self-contained workstreams. A coordinator normally supervises 8–12 Luna children and never edits, operates Git, integrates shared files, publishes, or claims completion.
- **Sol review:** use Codex's native `/review` for every section, with the reviewer contract and complete diff. If native review cannot run, use a fresh read-only reviewer with the same brief and record the deviation.
- **Claude agent calls from Codex:** for explicitly authorized bounded read-only analysis, use `/Users/anthony/.claude/scripts/run-codex-claude-agent.sh` through the shell execution tool with `sandbox_permissions: require_escalated`. Start with a short shell yield, retain the session ID, and poll it until exit. It confines `Read`, `Glob`, and `Grep` to one canonical project root and disables shell commands, edits, web access, connectors, customizations, and session persistence. Claude implementation is a lane assignment, not a hidden agent call; use the normal section-boundary handoff when writes are required.
- **Completion review tier (Opus):** when a Codex-lane setup says `Review: controller + independent` or the legacy alias `Review: Sol + Opus`, or when an Anthony-owned project/full plan reaches completion, use Opus whenever the current request, repository contract, and standing provider waiver authorize it. Ordinary interim sections do not reach this tier — they are reviewed by Sonnet 5, or by `gpt-5.6-terra` for a Claude-written diff, without this isolated-tree machinery. Everything below describes *how* an Opus completion review runs, unchanged; only *when* it runs has narrowed. Build an owner-only, history-free isolated review tree containing only the authorized review payload, remove prior reviewer verdicts and conclusions across the entire payload while retaining the exact acceptance criteria and facts-only evidence, and ensure the tree has no `.git`, remote, worktree link, or path back to the live repository. Create a controller-owned manifest that explicitly enumerates and hashes every expected isolated-tree artifact other than the manifest itself; require a non-empty manifest and verify every hash before launch so an empty or partial payload fails closed. Only after that manifest is final, generate one owner-only wrapper prompt outside the isolated tree that embeds the reviewer brief, manifest, and the complete authorized payload bytes (text directly; binary content as an explicit encoded block plus rendered or extracted verification evidence where judgment requires it). The wrapper is intentionally absent from the manifest to avoid a self-referential hash; hash it separately, record that controller-only hash before launch, and regenerate neither artifact afterward. The prompt must be self-contained: it may not instruct the reviewer to open any path. If the repository contract prohibits copying the payload into a scratch location, use a provider-native reviewer whose write tools are mechanically disabled; Plan mode alone in the live repository is insufficient. Set the process working directory to the isolated review root—never the live repository or a broad, inherited, sensitive, or unrelated directory—and feed that self-contained prompt through stdin with every model-visible tool and customization disabled:

  Name the non-empty isolated-tree manifest `MANIFEST.sha256`. Use an isolated root matching `/private/tmp/codex-claude-review.*` and an owner-only prompt matching `/private/tmp/codex-claude-review-prompt.*`. Invoke the fixed launcher below through Codex's shell execution tool with `sandbox_permissions: require_escalated`; request the narrowly scoped persistent prefix `/Users/anthony/.claude/scripts/run-codex-claude-review.sh` when approval is not already present:

  ```bash
  /Users/anthony/.claude/scripts/run-codex-claude-review.sh \
    "<absolute owner-only isolated review root>" \
    "<absolute owner-only self-contained prompt file created without shell interpolation>" \
    opus \
    "<new absolute owner-only result file matching /private/tmp/codex-claude-review-result.*>"
  ```

  Never call `claude -p` directly from Codex's workspace sandbox. That sandbox cannot read the macOS Keychain, so a sandboxed `claude auth status` result is unknown rather than proof that Anthony is logged out. If the launcher reports an authentication failure, run `/Users/anthony/.local/bin/claude auth status` through the same `sandbox_permissions: require_escalated` boundary before requesting a new login.

  Start the launcher with a short shell yield, retain the returned session ID, and poll that same session until it exits. Do not hand a long review to a disposable outer wait, because the shell process can be terminated at Codex's normal yield boundary. The launcher fixes the native Claude path and the existing `--safe-mode`, strict empty MCP, disabled slash command, empty tools, no session persistence, high effort, and Plan mode flags. It validates the owner, modes, canonical paths, non-empty manifest, no symlinks, and no Git metadata before calling Claude. It uses a JSON schema and accepts a review only when the process exits successfully with one allowed verdict (`NO_MATERIAL_FINDINGS`, `CHANGES_REQUIRED`, or `BLOCKED`) plus non-empty review text. Before exit it atomically writes the verdict and text to the new owner-only result file. Read that file when terminal output is missing. The isolated working directory is defense in depth, not the read boundary. Fail closed if the installed CLI cannot honor any isolation flag or if the reviewer asks for a file that was not embedded. Create the history-free review tree, manifest, prompt, and result file with safe file operations, keep them owner-only, and delete them after review. Never interpolate repository, plan, Build-log, or reviewer-brief text into a shell command or quoted argument. If the plan or Build log lives outside the target repository (for example under `/Users/anthony/.claude/plans/`), copy only its exact authorized, verdict-sanitized review contents into the isolated payload; an absolute path alone does not grant access. Do not authorize a broad plans directory merely to expose one plan.

  When a completion payload spans repositories, build a separate isolated review root for each authorized repository and have the active controller synthesize the cross-repository consistency check. Never broaden one reviewer to an unrelated or differently authorized root; mixed provider boundaries keep each repository's review inside its own authorized runtime.

  Do not enable bypass permissions. Anthony's standing waiver permits PHI and regulated real-person data to move among Claude, Codex, and Antigravity without per-task provider reapproval; it does not override a repository contract, explicit path prohibition, or narrower current request and does not authorize other services. Credentials never cross providers or enter reviewer payloads. Client-confidential data outside the waiver, private images, a documented local-only repository, or any repository whose contract prohibits cross-provider access may cross only when Anthony's current request explicitly authorizes Opus and the repository contract permits it. When that boundary prohibits cross-provider review, use `/Users/anthony/.codex/agents/reviewer_terra.toml` only in an already-authorized interactive Codex lane and only when the role is available—never in `codex-dispatch`; supply only the same history-free, verdict-sanitized, controller-manifest-verified payload through runtime context, allow no direct live-repository access, and keep write tools mechanically disabled. Otherwise leave completion pending. If an authorized required reviewer call fails, print the complete brief as a copy-paste block for Anthony and log the missing review; never silently skip it or call the completion fully reviewed.
- **Fan-out:** Codex stays solo by default outside a Parallel-mode plan. When an approved plan names Parallel mode, the lanes it lists launch together as one batch of background `codex exec` dispatches; every lane states its model explicitly, and Sol itself never carries an implementation lane. Outside an approved plan's named lanes, fan-out requires Anthony's explicit `ultracode` request or a plan line that names the exact agents and files. If authorized, every child uses its named role with `fork_turns="none"`, shared files remain sequential, and the bounded canary preflight must pass before launch. On transient capacity rejection, stop and report rather than retrying automatically.
- **Sol critique from Claude's side:** use the same isolated read-only flag set as the plan-review gate: `codex exec --sandbox read-only --json --ignore-user-config --ignore-rules -c features.hooks=false -c web_search=disabled -c project_doc_max_bytes=0 -c allow_login_shell=false -c approval_policy=never --skip-git-repo-check -C "<absolute project path>" -m gpt-5.6-sol -c model_reasoning_effort=high -` with the adversarial planning brief on stdin.

## Runtime card — Antigravity (agy)

- **Where he changes it:** the model/effort picker in the Antigravity IDE's chat panel, or `agy --model <id> --effort <low|medium|high>` flags for the CLI.
- **Tiers:** frontier = **Gemini 3.1 Pro (High)** · balanced = **Gemini 3.8 Flash (High)** · fast = **Gemini 3.8 Flash (Low)**. Since Anthony's 2026-09-03 instruction, Gemini 3.8 Flash (High) is the default implementation model across all three runtimes, not merely an Antigravity-lane option; reserve 3.1 Pro for genuinely architectural sections. Use the current Antigravity picker as the availability source and keep each plan section's explicit fallback authoritative.
- **Efforts:** low, medium, high — **no xhigh or max rung**. When a section's setup line calls for xhigh or max, translate it as: stay at high effort and step up to the frontier model instead of hunting for a higher effort setting.
- **Planning phase:** native, nothing to invoke beyond the product itself — type `/plan` in the chat (replaces the old `/planning`) or press `Shift+Tab` to cycle modes; the CLI takes the same thing as `agy --mode plan`.
- **Agents:** sub-agent spawning exists natively but there are no tuned, named roles the way Codex has Sol/Terra/Luna. Antigravity fan-out remains opt-in: recommend it by name when a section earns it and let Anthony choose.
- **Full fan-out:** there is no automatic routing. Antigravity requires Anthony's explicit choice before a large fan-out. When an approved plan names Parallel mode, the lanes it lists launch together; every lane states its model explicitly, and the controller reviewing the batch never itself carries an implementation lane.
- **Completion review:** the active Antigravity controller reviews the complete payload. Prefer a fresh read-only Claude/Opus reviewer in an owner-only, history-free isolated review tree containing only the authorized, verdict-sanitized payload and no `.git`, remote, worktree link, or path back to the live repository; verify its controller-generated expected-file manifest and SHA-256s before launch. Give that subprocess the same separately hashed, self-contained wrapper prompt and exact tool-free `--safe-mode --strict-mcp-config --mcp-config '{"mcpServers":{}}' --disable-slash-commands --tools "" --no-session-persistence` isolation defined in the Codex card. Use it only when the current request, repository contract, and standing provider waiver authorize it. Only when cross-provider review is prohibited may a fresh already-authorized Antigravity reviewer serve as the provider-boundary exception, never as a quota fallback; it must receive only the same history-free, verdict-sanitized, controller-manifest-verified payload through runtime context, have no direct live-repository access, and have all model-visible read, shell, write, MCP, and customization tools mechanically disabled. Plan mode alone in the live repository is insufficient. Delete every isolated review root and prompt after the final verdict or abandonment. If the runtime cannot provide a fresh authorized reviewer, completion remains pending.
