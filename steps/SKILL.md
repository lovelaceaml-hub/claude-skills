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
  prompt says "Implement <Project>, Step/Section/Phase <ID>: <title>, at
  <path>" (or the older bare "Implement step/section/phase <ID> of the plan at
  <path>"), "Implement the full <Project> plan at <path>", "Run the
  <Project> plan in parallel at <path>", or "Run the <Project> plan lane
  <lane ID>: <lane title> at <path>".
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

**Scope.** Use this when a plan has several parts (the shared instructions point here: `$HOME/.claude/INSTRUCTIONS.md` on the Mac, `.claude/rules/anthony-policy.md` in a cloud session).

# Steps mode

This skill has three implementation modes. In all modes, planning ends with a choice and implementation starts in a fresh chat. The plan file is the shared memory between chats.

**Parallel:** one kickoff launches every independent lane the plan declares, all at once. The plan states its runner, coordinator or fresh chats, and marks the few lanes that must wait on another; an integration lane always runs last to merge, resolve findings, and deploy. See the `parallel-runner` skill for the worktree recipe, the integration checklist, and the lane state vocabulary.

**Steps:** one section per fresh chat. The current chat implements only the selected section, logs it, and hands off the next section.

**Full project:** the entire approved plan is implemented in one fresh chat. The new chat still reads the full plan, uses each section's setup line, and records progress in the Build log, but it does not stop for a section-by-section handoff.

## Lanes and the planning gate

A **lane** is the runtime that owns implementation for one plan section. Every section declares exactly one lane.

- **Default lane: the runtime running the plan.** Whichever agent Anthony is talking to implements the section; there is no default Codex/Claude split (Anthony, 2026-09-30).
- **From Claude, lanes are Opus 5.5 · high** (Anthony, 2026-10-02): a Claude coordinator never dispatches a lane to Codex or Gemini unless Anthony or the plan explicitly assigns it there.
- **Codex lane: when assigned.** Use it when Anthony or the plan assigns Codex, including dispatch from a Claude chat through `codex-dispatch` (below). In a Codex lane, the interactive Codex session leads the section and delegates bounded production implementation to `gpt-6-luna`.
- **Antigravity lane: backup.** Use it only when the plan or Anthony assigns it.
- **One writer per worktree.** Concurrent lanes each get their own worktree, or their own repository, so no two writers touch the same files at once; shared files, schemas, and integration points keep one owner and run sequentially. A lane change happens only at a section boundary, requires Anthony's explicit choice, and is appended to the plan's Build log before the new lane starts; these lane change rules apply per lane, not to the whole project.
- **Shared memory:** the durable plan, its Build log, and committed design artifacts. Chat memory is never the handoff contract.

A Codex-lane section may also execute from inside a Claude Code chat through the `codex-dispatch` skill (`$HOME/.claude/skills/codex-dispatch/SKILL.md`): the coordinator compiles a work order, dispatches Codex's executor non-interactively (`codex exec`, background), reviews the diff against the baseline, and reports. That still counts as the Codex lane: no lane switch, nothing extra in the Build log beyond the normal section entry. In this dispatched flow the section's code review belongs to Claude (the orchestrator plan's locked decision 4: Claude grades Codex's code, never the reverse); the per-section Codex review requirement is satisfied by the critic's (`gpt-6-astra`) read-only critiques of plans and artifacts in that flow, not by the critic grading the executor's diff. If a `codex-dispatch` section reaches a completion boundary, Claude is the active controller and performs the completion gate's complete-diff controller review; the critic (`gpt-6-astra`) remains the plan/artifact critic rather than grading the executor's diff. Do not use the Claude-dispatch path when the current request and repository contract do not authorize the cross-provider access it needs; leave that dispatch pending. The native Codex reviewer's code-diff exception, the privacy/provider-boundary one, belongs only to an already-authorized interactive Codex lane, never to `codex-dispatch`. That is separate from the ordinary route where a diff **Claude** wrote is reviewed by `gpt-6.1-sol`, which needs no exception because `gpt-6.1-sol` did not write it. Never run an interactive Codex session in the same worktree while a dispatch is in flight there.

### Plan-review gate

Claude normally drafts the plan. For any plan that has three or more sections, is irreversible, or touches real people's data, get a read-only adversarial critique. When the plan runs from Claude, the critic is a fresh read-only Opus 5.5 · high agent with the brief below (ruling of 2026-10-02); otherwise it is `gpt-6-astra`, with this command: In every mode this critique launches alongside the first implementation unit (in Parallel mode, alongside the first lanes; in Steps and Full project mode, alongside the first section's fresh chat), never gates finalizing the plan or launching that unit, and never blocks it from continuing:

```text
codex exec --sandbox read-only --json --ignore-user-config --ignore-rules \
  -c features.hooks=false -c web_search=disabled -c project_doc_max_bytes=0 \
  -c allow_login_shell=false -c approval_policy=never --skip-git-repo-check \
  -C "<absolute project path>" -m gpt-6-astra -c model_reasoning_effort=high -
```

Pass a brief on stdin that names the absolute plan path and says: argue against the plan; identify missing decisions, unsafe assumptions, untestable acceptance criteria, scope creep, rollback gaps, and sections too ambiguous for the executor. The critique is advice, not the canonical plan. Its accepted findings become new or revised lanes (Parallel mode) or new or revised sections (Steps and Full project mode), resolved before the completion review rather than by rewriting the plan before anything launches. Claude resolves the critique, updates the plan, and records any deliberately rejected material concern. If the cross-runtime call fails, show Anthony the complete critique brief as a copy-paste block; never silently skip the gate.

Every plan declares its attacker, or attackers, as a unit of their own: the Lane 0 pattern, a read-only critic lane with no dependencies on any other unit. In Parallel mode the receiving chat launches this critic lane together with the first lanes. In Steps or Full project mode the first section's chat launches it alongside that first section. It carries its own setup line like any other unit, model and effort included, so no chat has to guess who runs it or when; the `lane-handoff` skill's Execution envelope's Critique line names it for the chat that receives the kickoff.

### Author for the executor

Write every section so a fresh executor (Codex, Gemini or Claude) can execute it without rediscovering the architecture: absolute paths, bounded ownership, protected areas, settled interfaces, observable acceptance criteria, exact verification commands, and required completion output. Keep it one-chat-sized. If an executor encounters a design or product ambiguity that would change the result, it must stop, ask Anthony **one** question, and record the ambiguity and answer in the Build log.

## Mandatory post-planning choice

After **every completed planning session**, including a one-section or otherwise small plan:

1. Make the plan durable if needed, number its sections, annotate **every** section with the setup line below, and add a `## Build log` section. If the plan declares two or more independent lanes, also add one plan-level `Runner: coordinator | fresh-chats` line near the lane list.
2. Ask Anthony exactly:

   > Do you want to implement this as **Parallel** (all independent lanes at once from one kickoff), **Steps** (one section per fresh chat), or **Full project** (all sections in one fresh chat)?

   Recommend **Parallel** first, and lead with it, whenever the plan has two or more independent lanes; otherwise Steps stays the ordinary default. This skill's question text above is the canonical wording.
3. Do not begin implementation in the planning chat. Wait for Anthony's choice.
4. Once he chooses, give him the matching copy-paste prompt from the `lane-handoff` skill's "Kickoff prompts" (one each for Parallel, Parallel single lane, Steps, and Full project), and begin only when that prompt is used in a new chat. Every prompt names the project and, for Steps, the plan unit's own label, identifier, and title, pulled straight from the plan's H1 and that unit's header, per `lane-handoff`'s "Naming the chat" rule, so the fresh chat's session title is never just "Step A2 implementation" or "Section 2 implementation".

This choice is mandatory even when the plan has only one section. Parallel launches every independent lane named in the plan from a single kickoff and hands the merge, findings, and deploy to the integration lane; Steps hands off one section at a time; Full project runs every section in one chat. The model, effort, lane, review, orchestration, rationale, and fallback guidance below applies in all three modes.

Every section carries a **setup line**: model, effort level, lane, review tier, and orchestration. Use solo by default; name helpers or a fan-out only when Anthony or the approved plan explicitly authorizes them. Anthony gets that setup line with the handoff prompt.

All three runtimes load this same file. Work out which one you are in, Claude Code, Codex, or Antigravity (agy), and use that runtime's card in `steps/references/runtime-cards.md`. They do not offer the same model names or the same effort rungs.

See `lane-handoff/SKILL.md` for the exact kickoff-prompt text and the "Naming the chat" rule that governs both the kickoff prompt and any runtime session-rename feature.

## Preparing the plan and fresh-chat handoff

1. Find the plan: an approved plan-mode file, a plan in the project's `docs/`, or the conversation itself. If there is no real plan yet, build one first (for anything big, offer `/interview` to lock it).
2. Save the plan somewhere durable if it isn't already: project work → `docs/PLAN-<topic>.md` in that repo (committed); cross-project work → `$HOME/.claude/plans/`. Number the sections. Each section must be one-chat-sized, finishable well before the context runs long; split any that aren't.
3. Annotate **every** section in the plan file with its setup line, using the rubric below. Write all runtime names so the plan reads correctly after a lane switch:

   ```
   ### Section 4: Wire the booking form to Firestore
   Setup: frontier · high (fallback: balanced · high) · Lane: Codex · Review: controller + independent
     Claude: Opus 5.5 · high  (fallback: Opus 5.5 · medium)
     Codex:  gpt-6-astra · high  (fallback: gpt-6.1-sol · high)
     Antigravity: gemini-3.1-pro-high · high  (fallback: gemini-3.7-flash-high · high)
   Worktree: <absolute path or "shared, single writer">
   Depends on: <lane IDs or none>
   Agents: none
   Reviewers: controller=<exact runtime/model>; independent=<exact runtime/model or none>
   Hygiene: Gemini 3.8 Flash (Low) sweep before review
   ```

   A plan built for **Parallel** mode also carries one plan-level `Runner: coordinator | fresh-chats` line near its lane list, stating whether a single chat launches and coordinates every lane or Anthony opens a fresh chat per lane himself.

   Every plan also gives its attacker, or attackers, the Lane 0 pattern from the Plan-review gate above, the same kind of setup line as any other unit: model, effort, and a Review of `none`, since a critic lane is the reviewer rather than the reviewed. That is what lets the chat launching the first lanes, or the first section, know what to start alongside it.

   **Every Claude-side agent is Opus 5.5** (Anthony's ruling, 2026-10-01: "only use opus 5.5. Gemini flash 3.8 can be used for hygiene"). The controller reviewer is **Opus 5.5 · high** for an ordinary section and at a completion boundary alike. Sonnet, Haiku and Fable are retired: never write them into a setup line, a `Reviewers:` line, a kickoff or a next-chat block, whatever an older plan says. A code diff **Claude** wrote may instead go to **`gpt-6.1-sol` · high · read-only**, which spends Codex's pool rather than Claude's scarce weekly; a diff Codex wrote never does, whoever writes never grades their own work. Every review is preceded by a **Gemini 3.8 Flash (Low)** hygiene sweep (dead links, missing files, README quick links, Build-log and trailer format) so the reviewer spends its effort on substance; Gemini 3.8 Flash also carries lookups, renames, moves, and ledger rollups, and when it is not available the Opus 5.5 controller does them itself.

   Use `Review: controller` for ordinary internal sections. Use `Review: controller + independent` for user-facing, irreversible, or other high-risk sections. Existing durable plans whose `Review:` line names a Codex reviewer by an old nickname keep that declared review (read it as the Codex controller review, plus Opus where Opus is named); do not silently drop it, and write new plans with official model names only. Fill the `Reviewers:` line with exact runtime/model choices; never leave the reader to infer them. The active runtime's controller owns the declared section review; if the plan requests an independent reviewer, keep it inside the authorized provider/runtime boundary. There is no automatic completion override: routine completions stay controller-only unless the plan or Anthony says otherwise.

   Do all sections up front, not just the next one, Anthony can see the whole road, and the sizing is a check on whether the sections were split correctly.
4. Add a `## Build log` section to the plan file if missing. Before section 1 changes anything, record the provisional completion-review baseline commit for every target repository; the Section 1 implementation chat must confirm or re-record it immediately before its first edit. If a target is already dirty, preserve an exact repository-authorized local-only dirty-work baseline: tracked paths and binary diff plus byte-for-byte snapshots, paths, and SHA-256s for non-sensitive untracked files. When the repository contract and current request authorize outside-repository local storage, keep it under `$HOME/.claude/review-baselines/<SHA-256 of canonical repository root>/<plan-id>/` with owner-only permissions; otherwise use an explicitly project-authorized in-place local-only method or leave completion pending. Never stage, sync, or expose that artifact to a reviewer. Never copy a credential, PHI, client-confidential file, private image, or other sensitive untracked file into this cache. For every excluded sensitive or ignored path that could be touched, record only owner-local path, object type, mode, and SHA-256 evidence without copying contents; compare it again at completion. If the contract prohibits even that local fingerprint, keep the path unchanged and out of scope or fail closed before editing. Keep the opaque-ID-to-exact-path mapping in an owner-only sidecar beside the baseline (or in the project-authorized in-place local-only store); the sidecar never enters Git, backup, or any reviewer payload. The Build log records only the opaque baseline ID and whether the storage method is authorized external or in-place, never the path. Remove the exact local baseline and sidecar after final commit/push verification or when the plan is abandoned. If a plan is already underway, reconstruct the explicit section commit range from existing Build log and Git evidence; never guess or silently treat the current working tree as the whole plan.
5. Complete the mandatory post-planning choice above. Do not implement here.

## Picking the model, effort, and orchestration

Every model and every effort rung is available for the primary pick, the secondary pick, and for agents, the rubric chooses, it does not fence anything off. Always give a **primary** and a **secondary**, each with one short reason and the benefit. Say which to pick and when the fallback is the better trade.

**Pick the pool before the tier.** Anthony's providers bill to independent quotas, and Claude's shared weekly (`seven_day`) is consistently the scarce one while Codex and Antigravity sit near idle. Route by *job* first, `references/routing.md` holds the table and the continuous rule, then choose the tier within whatever pool that job lands in. Claude's shared pool is reserved for what Anthony wants it doing: authoring plans, reviewing code diffs, and adjudicating conflicts. When Anthony runs the plan from Claude, its writer and critic lanes are Opus 5.5 · high (ruling of 2026-10-02, in `references/routing.md`); otherwise implementation defaults to Codex, and verification, exploration, and internal prose follow the routing table. The rubric below still decides *how hard* to think; routing decides *whose quota pays for it*.

The Implementation row itself, its exact model and gating pool, lives in `references/routing.md` and is never restated with numbers here, so this file cannot go stale against the live table. The one number-free constant worth stating once: when a lane's pool reaches 100 percent mid-batch, that lane spills to Gemini 3.8 Flash; a Claude job (Opus 5.5) never drops to a smaller Claude model, it waits for the reset.

**By what the section actually is**

| The section is… | Primary | Secondary |
| --- | --- | --- |
| Architecture, data model, auth, money, anything irreversible or hard to unwind | frontier · xhigh, thinks the whole shape through before writing; catches the choices you'd regret | frontier · high, same judgment, noticeably less waiting; fine when the plan already settled the design |
| A normal build section: several files, clear spec, real integration | frontier · high, the default for real work; holds a multi-file change together | balanced · high, faster and lighter on the subscription; only when the section is genuinely spelled out |
| Debugging something that already failed once | frontier · xhigh, a failed fix usually means a wrong assumption, and that needs thinking, not speed | frontier · max, second failed attempt only. At the third, stop: name the wrong assumption and ask ONE question rather than grinding at max |
| UI polish, design pass, copy people read | frontier · high, taste and consistency across a whole screen | balanced · high, a small bounded tweak on an already-approved design |
| Config, wiring, docs, link updates, one or two files, no judgment calls | balanced · medium, quick, and there is nothing here to get clever about | fast · low, mechanical work with no judgment call: renames, moves, boilerplate, link checks, Build-log hygiene, ledger rollups, quick in-session lookups |
| Verification, backup, handoff | frontier · high, verification is where quiet failures get caught | balanced · medium, when the section shipped nothing user-facing |

**Effort ladder:** `low` mechanical / `medium` clear plan, ordinary edits / `high` the honest default for a build section / `xhigh` design decisions, correctness-critical work, a second attempt at a bug / `max` last resort after repeated failure or a real unknown.

**Rules**

- Unsure → **frontier · high**. Say it's the default and why the section didn't argue for anything else.
- For anything irreversible, user-facing, or touching real people's data (church members, patients, finances), recommend the frontier tier. If you recommend lower, give the one-line reason in the same breath.
- **This rubric sizes the implementation, not the review.** On Claude the reviewer is always Opus 5.5 · high (ruling of 2026-10-01); what the section's risk decides is whether a second, independent reviewer is added, not which model reviews.
- When a section is hard, raise the **effort** before changing the model.
- State the cost in Anthony's time, concretely: "xhigh means a bit more thinking before the first edit, worth it here because a wrong schema costs an evening."

## Orchestration: solo, helpers, or a fan-out

The `Agents:` line completes the setup. Most sections are solo; say `Agents: none` and move on.

- **Helper agents**: use only when Anthony or the approved plan explicitly authorizes a bounded helper; otherwise keep the section solo.
- **Independent reviewer**: use one only for a high-risk section or when the plan/Anthony explicitly requests it. Keep it within the project's authorized provider/runtime boundary and use the reviewer contract in `parallel-runner/SKILL.md`. On Claude it is Opus 5.5 · high, fresh and read-only; `gpt-6.1-sol` · high · read-only is an equally routine choice for document/fact/completeness work and for code diffs **Claude** wrote (never for Codex's own diffs).
- **Hygiene sweep**: before any reviewer runs, a Gemini 3.8 Flash (Low) pass clears the mechanical findings: dead links, missing files, stale README quick links, Build-log and trailer format. It is not a review and never substitutes for one; it just keeps the reviewer off janitorial work.
- **Full fan-out**: opt-in only. Anthony must request `ultracode` or the approved plan must name the exact agents and files. Never start it merely because a section is wide; state the expected cost and wait if authorization is missing.
- **Writer ownership**: concurrent writers need disjoint absolute-path ownership. Shared files, schemas, interfaces, indexes, and integration points keep one owner and run sequentially.

## See also

- `lane-handoff/SKILL.md`: the kickoff prompts, the execution envelope and allowlist block, cross-runtime takeover, and the closing-block/chip mechanics for handing a section or lane to a fresh chat.
- `parallel-runner/SKILL.md`: the worktree recipe, record tree, lane state vocabulary, spill rule, integration checklist, and reviewer contract for a Parallel-mode run.
- `steps/references/runtime-cards.md`: the Claude Code, Codex, and Antigravity model/effort/review mapping.
- `steps/references/routing.md`: the pool-routing table and continuous rule.
