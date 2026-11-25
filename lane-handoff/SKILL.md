---
name: lane-handoff
description: >-
  Compose the kickoff prompt and execution envelope for one lane or section,
  and take over a lane from another runtime. Use when a plan unit is being
  handed to a fresh chat, another runtime, or a subagent.
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

# Lane handoff

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

Once a plan is locked, ask Anthony one question: run it **Parallel** (every
independent lane at once), **Steps** (one plan unit per fresh chat) or **Full
project** (the whole plan in one chat). This skill then builds the kickoff
prompt, the execution envelope that bounds what the receiving chat may touch,
and the rules for taking a lane over from another runtime. Each plan unit
carries a setup line (model, effort, lane, review) selected under Anthony’s shared model rules. `parallel-runner/SKILL.md` holds the
worktree recipe and integration checklist a Parallel-mode kickoff points at.
(The `steps`, `codex-dispatch` and `finish-and-verify` skills this file once
leaned on were deleted on 2026-10-16; everything needed is now in this file
and `parallel-runner`.)

## Kickoff prompts

Once Anthony has chosen Parallel, Steps or Full project,
give him the matching copy-paste prompt below and begin only when that
prompt is used in a new chat. Every prompt names the project and, for Steps,
the plan unit's own label, identifier, and title, pulled straight from the
plan's H1 and that unit's header (see "Naming the chat" below), so the
fresh chat's session title is never just "Step A2 implementation" or
"Section 2 implementation":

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
Implement <Project Name>, <Step|Section|Phase> <ID>: <unit title>, at <full path to plan file>

Read first: <full path to plan file> (including its Build log) and <absolute path to the plan's run tree>/INDEX.md
```

**Full project**

```text
Implement the full <Project Name> plan at <full path to plan file>

Read first: <full path to plan file> (including its Build log) and <absolute path to the plan's run tree>/INDEX.md
```

**Naming the chat.** Every fresh-chat kickoff and handoff prompt states the
project and plan unit by name, never just a bare identifier, because the
very first line of that prompt is what any session-naming feature has to
work with. Preserve the label and identifier used by the plan: `Step A2`
stays `Step A2`, `Section 4` stays `Section 4`, and `Phase 3` stays
`Phase 3`. Take `<Project Name>` from the plan file's own H1 (drop any
subtitle after a colon or dash) and the unit title from that unit's header
(e.g. `## Step A2: Nothing lands on a blank page` becomes `Step A2: Nothing
lands on a blank page`), both already exist in every plan, so this only
means carrying text that's already there into the prompt. If the runtime
you're in exposes a way to rename the current chat directly, use that same
`<Project>, <unit label and ID>: <unit title>` phrasing; otherwise trust the
kickoff sentence to carry the name through on its own.

## Execution envelope

Every kickoff prompt and chip includes this compact contract. Fill it with
facts from the approved plan; never leave a receiving runtime to infer
scope.

Every plan in every mode keeps a record tree at `docs/runs/<plan-id>/` (or
`$PROJECTS_ROOT/docs/runs/<plan-id>/` for a cross-project plan), not only a
Parallel-mode one. In Parallel mode the lane id names each lane's own file
under `lanes/`. In Steps and Full project mode the lane id is the section id
instead, so a section's file is named the same way, for example
`lanes/SA2.md` for Section A2, `lanes/STA2.md` for Step A2, or `lanes/PA.md`
for Phase A, matching what `new-run-tree.sh` actually produces; the board is
generated from the same tree the same way, and the Board line below may
simply read "pending" until a board has actually been published for that
plan.

Two scripts build and render that tree: `bash $HOME/.claude/scripts/new-run-tree.sh <project-docs-dir> <plan-id> <absolute plan path>` creates it, reading the plan's `### Lane N:`, Section, Step, and Phase headers to list every unit; `node $HOME/.claude/scripts/lane-board.mjs <run-tree-dir> <out.html>` renders the board fragment the coordinator publishes with the Artifact tool, and `node $HOME/.claude/scripts/lane-board.mjs --check` self-tests it.

```markdown
## Execution envelope
- Project / unit: <plan H1>, <unit label, ID, and title>
- Lane: <Codex | Claude | Antigravity>
- Read first: <three confirmed absolute file paths; the plan including Build log is always first>
- In scope: <bounded deliverables and owned files>
- Protected / out of scope: <files, systems, data, and later sections not to touch>
- Acceptance: <observable completion criteria>
- Verify: <exact commands or walkthroughs>
- Completion output: <Build log facts, changed files, verification evidence, commit/push status, limitations, and next-section handoff>
- Record file: docs/runs/<plan-id>/lanes/<lane-or-section-id>.md
- Board: <artifact URL or pending>
- Critique: <attacker lane ID and model, or the `gpt-6-astra` brief path, or none with reason>
```

**Every Codex-lane section also carries a fenced allowlist block**, one
absolute path per line, `#` for comments:

````markdown
```allowlist
$PROJECTS_ROOT/example/src/form.ts
$PROJECTS_ROOT/example/src/api.ts
```
````

This is the section's ownership boundary: the coordinator checks every
dispatched writer's diff against it before accepting the work. Include every path any
dispatched writer may own, including documentation paths assigned later
through Doc-writer's narrower `Files you own` facts; the executor receives the
implementation paths, while Doc-writer receives only the normalized
intersection of its documentation-only ownership and this block. The
compiler normalizes absolute paths before comparing them. It **fails
closed**: no fenced block, an empty block, or any line that is not an
absolute path, and it refuses to compile rather than guessing. Prose in
`In scope` is for Anthony and the reviewer; the fenced block is the
machine-readable contract, and the two must agree.

The envelope carries the section's model, effort, fallback, agents, and
review tier immediately above or below this block. For real-people data,
name the privacy boundary and any no-print/no-copy rule explicitly.

## Cross-runtime takeover

The active plan, its Build log, top-level `AGENTS.md`, and `docs/HANDOFF.md`
are the runtime-neutral handoff. Before a lane takeover, ground from the
real project in this order: project handoff/progress/plan docs; README and
deploy configuration; recent Git history and status; then governing skills.
Never guess remaining work.

The receiving runtime must be able to distinguish verified state from
assumptions and find: numbered remaining work with observable acceptance
criteria; exact run/test/deploy commands; branch and deployment traps;
authoritative references; credential locations by name only; privacy,
local-only, schema, and external-action boundaries; and unresolved
questions. Put those facts in the canonical project files above, not only
in chat.

Use the reviewer contract in `parallel-runner/SKILL.md` to argue against
takeover readiness. Fold every accepted answer into the canonical files and
Build log. When a required review does not pass, correct in-scope findings
and retry while meaningful progress continues. Ask Anthony only after five
consecutive unsuccessful results for the same gate, or earlier when only
Anthony can answer or new authority is required. A failed reviewer call or
an unconfirmed handoff remains pending until the correction loop passes or
reaches that stop condition.

Legacy `docs/CODEX-HANDOFF.md` files remain historical evidence. Read one
when the active plan points to it, migrate any still-open contract into
`AGENTS.md`, `docs/HANDOFF.md`, and the active plan, and do not create a new
runtime-specific handoff file. Codex's own copy of this skill's earlier
handoff note lives at `CODEX-HANDOFF.md` in this directory.

When Anthony chooses **Steps**, the fresh chat implements ONLY the first
unfinished section (or the section Anthony named).

When Anthony chooses **Full project**, the fresh chat implements every
unfinished section in order, using the setup line for each section and
recording progress in the Build log.

## During a section

- Read the FULL plan plus its Build log before touching anything, earlier chats record their deviations there, and the plan outranks memory.
- Confirm the section's declared lane matches the runtime actually running. If Anthony explicitly switches lanes at this boundary, update the Build log before implementation.
- At the start of Section 1, before its first edit, confirm the provisional repository baseline still matches `HEAD` and the dirty-work evidence; if not, record a new authorized baseline and explain the change in the Build log.
- Do only this section's work. Out-of-scope discoveries go into the Build log; do not create a background task automatically. Anthony may request a separate task explicitly.
- Follow the execution envelope. If an unresolved design or product choice would materially change what Anthony receives, stop, ask Anthony one question, and log the answer.
- Anthony's reply rules in the shared instructions (`$HOME/.claude/INSTRUCTIONS.md` on the Mac, `.claude/rules/anthony-policy.md` in a cloud session) apply; give a one-line progress update every working turn.
- If the section turns out harder than its setup line assumed, say so, tell Anthony what to switch to, and log it.

## During a full project

- Read the FULL plan plus its Build log before touching anything.
- Immediately before the first Section 1 edit, confirm every provisional repository baseline still matches `HEAD`; if not, re-record the baseline and exclude intervening unrelated work.
- Work through every unfinished section in order; do not omit or silently redesign a section.
- Use each section's setup line. If the current model or effort does not match, state the mismatch before starting that section and follow Anthony's direction.
- Record each completed section in the Build log, including deviations and setup-line accuracy.
- Run the full verification and wrap-up only after all sections are complete.

## Finishing a section

In **Parallel** mode, each lane gets a read-only review using an allowed model, with
the full reviewer rubric in `parallel-runner/SKILL.md` on landing, not only
the coordinator's own read. That review runs when the lane lands and never
blocks another lane from starting or continuing; accepted findings are
corrected in that lane's own worktree before merge, and the completion
review below runs once over the merged, cumulative diff.

1. Verify the section's work, in proportion to its risk: run the tests and checks the project names, try the result the way a user would when it is user-facing, read the whole diff, and update the docs and links it affects.
2. Before any review, append the current section's Build log pre-review facts: date, what shipped, deviations, lane used or switched, planned review tier and evidence destination, anything the next chat must know, and whether the setup line was right. Do not mark the section complete or send a `section-done` notification yet.
3. If this is the last section or otherwise completes an Anthony-owned project/full plan, update the affected final docs and links. Update the retro and survey record when this completes an Anthony-owned project or completes a full plan within an Anthony-owned project; never create those artifacts for an external repository or read-only review.
4. Run the section's declared review tier once, preceded by a quick hygiene sweep (dead links, missing files, README quick links, Build-log and trailer format) whose findings you fix before the reviewer starts. Use the reviewer the plan declares when the shared model rules allow it. For code changes follow the shared Copilot review rule. At a completion boundary, do not add an independent reviewer unless the plan or Anthony explicitly requests it. Keep the controller and reviewer roles defined in the plan, and use senior reviewer models that require explicit approval only when Anthony has named them. The completion payload is the cumulative diff from each recorded repository baseline through all prior section commits plus the final working-tree changes, minus the recorded pre-existing dirty-work baseline, not only the last section's uncommitted diff. If this section is named by an earlier `Reviewed-by: pending Section N` trailer, include every deferred diff bearing that exact marker in Section N's review payload and record its disposition before reviewing Section N's own work; otherwise the deferral remains unresolved. Never claim a skipped or failed review passed.
5. Add every review result to the Build log. If an independent review was explicitly requested, use a fresh history-free export and controller manifest for each round. Resolve accepted findings, rerun affected checks, rebuild the verdict-neutral payload, and retry without asking while meaningful progress continues. Ask Anthony only after five consecutive unsuccessful results for the same gate, or earlier when only Anthony can answer or new authority is required. Make no further content edits after the clean final validation and record the truthful review trailer.
6. Commit and push (Anthony-owned projects). Use a real description and this trailer:

   ```text
   Implemented-by: <runtime/model> · Reviewed-by: <controller/model + independent reviewer/model> (clean final pass)
   ```

   For a reviewed interim section, use `Reviewed-by: <controller/model>` only when that controller personally performed the actual diff assessment. If the controller authored any changed line and a fresh read-only reviewer therefore performed the actual diff assessment, credit both with `Reviewed-by: <controller/model + actual reviewer/model>` even when the declared tier was controller-only. Use the same dual-credit form after both declared reviews. `Reviewed-by: pending Section N` is valid only for an interim section commit whose review is explicitly deferred to that named later section. No interim form is valid at either owned-project completion boundary.

   A post-completion retro or survey response that arrives after the clean final pass is a new bounded follow-up, not an interim section or a second completion claim. After proportional verification and any risk-triggered review, use `Implemented-by: <runtime/model> · Reviewed-by: <controller/model or controller + actual reviewer/model> (bounded follow-up)`; never reuse `(clean final pass)` for that later payload.

   At a completion boundary only, immediately after committing and before any push or local-only finalization, compare the cumulative repository change set from the recorded baseline through post-commit `HEAD` against the post-validation canonical-tree manifest and require exact equality: no extra or omitted path, no reintroduced deletion, no object-type or mode mismatch, and no content-hash mismatch. Do not compare only the final section's commit when the reviewed payload spans earlier section commits. If a hook, formatter, or staging change made the baseline-to-`HEAD` change set differ from the clean reviewed payload, do not push or finalize locally: rebuild the isolated payload and rerun both completion reviews. The invalid completion commit must remain local and be rewritten or recreated after the fresh clean pass so no false `(clean final pass)` trailer survives into later history. Interim commits follow their declared controller, independent, or deferred review tier and do not require a completion-only canonical manifest. After every required commit, push, and authorized backup verification succeeds, send `section-done`. A failed required finalization step leaves the section incomplete and sends `failure`, not `section-done`. For deliberately local-only or confidential projects with no authorized remote, verify the permitted local commit and documented local-only boundary instead; never create or use a prohibited remote merely to unlock the notification.

7. Unless this was the last section, include the next section's copy-paste handoff in the closing block. Then start that next section's chat yourself per "Starting the next chat" below (one chat per handoff, at most five automatic handoffs in a row); at the last section, start nothing.
8. **STOP. Do not start the next section.** Print the closing block below, verbatim in shape.
9. If that was the last section, all wrap-up edits must already be included before step 4's final reviews. Only after step 6 finalization succeeds, replace the closing block's entire next-chat setup and copy box with "the plan is complete," create no chip, and drop the next-section question; otherwise report completion pending and the exact failed finalization step.

### The closing block

Use the plan's own unit label and identifier throughout this block. Never
translate `Step A2` into `Section 2`, renumber an alphanumeric step, or
collapse grouped steps.

Every section chat ends with this, in this order. It is fixed, same shape
every time, so Anthony never hunts for the next action. The narrative part
stays ~6 lines: what shipped, proof it works, and where the full detail
lives (links, Build log), never re-narrating what those files already say.
The structural elements below (status list, links, next-chat setup, copy
box, usage advice, what-I-need-from-you, questions) stay fixed.

```
<narrative, ≤6 lines: what shipped, proof it works, where the detail lives, links, not re-narration>

### Steps status
✅ <unit label and ID>, <title>
✅ <unit label and ID>, <title>
▶️ <unit label and ID>, <title>   ← just finished: <one line of what now works>
💭 <unit label and ID>, <title>
💭 <unit label and ID>, <title>

In **Parallel** mode, replace this step status list with one line per lane naming its identifier, title, and current state: `planned`, `running`, `landed`, `reviewed`, or `merged` (for example "L2, Steps skill and routing table, landed").

**Links:** [Project folder](/abs/path) · [PLAN.md](/abs/path/PLAN.md) · [Live site](https://…) · [<doc changed this chat>](/abs/path) · [Lane board](<artifact URL or pending>) · [Record tree](<absolute path>/INDEX.md)

### Next chat, <unit label and ID>: <title>
* **Lane:** <Codex | Claude | Antigravity>, <exact app-opening instruction>
* **Model:** <runtime model> (Effort: <level>)
* **Agents:** no, <one line why>
* **Review:** <controller/model | controller/model + independent reviewer/model>, read-only, rubric: <what it checks>
* **Hygiene:** Gemini 4 Hydrogen medium sweep before the review

<One line, his words not jargon: why THIS model and effort fit THIS section.
One line: the alternative model and effort, and when to switch to it.>

<copy box: the fenced kickoff prompt, all paths absolute>

### Usage advice
**Source:** [AI Usage Dashboard status]($PROJECTS_ROOT/ai-usage-dashboard/data/status.json) · [Dashboard](http://127.0.0.1:8990)
**Advice:** <continue as planned | downshift next section | switch lane next section | wait for reset>, <one sentence using the live utilization and reset time>

### What I need from you
1. ‼️ <blocking item, his time in concrete units, with the clickable link>
2. <decision he owes>
3. <thing only he can do>
```

Then the questions, as the last thing in the turn, clickable where the
runtime has buttons, a numbered list to type a reply to where it doesn't.
Ask only what applies:

- **Route**, only when the chat surfaced a real fork. Options are the actual routes, recommendation first.
- **Your to-dos**, "Did you get to the items above?" → *Done* / *Not yet, hold the next section* / *Skip them, not blocking*.
- **Model**, "Use the recommended `<model · effort>`, or the alternative `<model · effort>`?"
- **Next unit**, "Start `<next unit label and ID>`?" → *Yes* / *Not yet*. On **Yes**: provide the copy-paste handoff and start the next chat per "Starting the next chat"; never start the unit in this chat. On *Not yet*, start nothing.

Rules that ride along:

- Every destination named anywhere in the block carries its link inline, project folder, plan file, live URL, any doc created or changed this chat, dashboards, repos, consoles. Local paths as clickable absolute links.
- The copy box sits after the reason paragraph and before the to-do list. Every path inside it is absolute.
- Build the status list from the plan's own Build log, never from memory or a recalled summary, memory goes stale and will show sections as pending that already shipped.
- Name the next section's lane and the app Anthony should open. For Claude use "Claude desktop app (Applications → Claude)"; for Codex use "Codex desktop app (Applications → Codex)"; for Antigravity use "Antigravity (open its IDE chat panel)."
- Never skip a part because "there's nothing to say." Write "Nothing, you're clear" under **What I need from you**; write the status list even when only one section is done.
- **Session hygiene:** a section chat self-titles per "Naming the chat" above. Do not auto-archive, call session-management tools, or leave a task running after the report; Anthony can archive the chat himself when he is finished.

### Live usage advice

Routing is continuous, not a rescue at 80%. Read the pools at every section
boundary. The primary for a section is the lane and model its setup line
declares when allowed by Anthony’s shared rules. For eligible overflow follow the shared routing order and any narrower authorization in the plan.

Read `$PROJECTS_ROOT/ai-usage-dashboard/data/status.json` (and `config/config.json` when the config matters).

**Trust the data first.** If top-level `generatedAt` is more than 10 minutes
old, `providers.<vendor>.ok` is false, `providers.<vendor>.stale` is true, or
every relevant window is `expired`, say the data is not trustworthy and link
the dashboard; do not invent advice.

**Read both windows** for the pool that gates the planned work, the 5-hour
and the weekly. The 5-hour is what stops work mid-section; a weekly-only
check walks into a wall. For Claude include the session, weekly, and
applicable per-model windows; for Codex use `primary` (GPT-5.3 Codex Spark is
not used: refused on this account, 2026-09-17); for Antigravity use the
windows whose `models` include the planned model.

**A missing, expired, or stale window is `unknown`, never `0`.** Window keys
come and go: `codex.spark` was absent from `status.json` at 02:00 on
2026-08-21 and present at 05:20, and Antigravity's 5-hour buckets frequently
report `expired: true`. Unknown capacity is not headroom. Say so and ask.

- **Below 80%:** the routing row's primary.
- **80-94%:** use the current shared overflow route for eligible work and say why in one line. A code-diff review of **Codex-written** code that is currently authorized for Claude is exempt and stays there; a native interactive Codex reviewer remains reserved for an authorized privacy or provider boundary that prohibits cross-provider review, never as a quota substitute. Routing a **Claude-written** diff to `gpt-6.2-sol` is not that exception, it is an ordinary row choice, allowed at any utilization.
- **95-99%:** finish the current section, then recommend switching the next section to a healthy lane when the work fits there; otherwise wait for the named reset.
- **100%:** do not start the next section on that provider. Give `resetsFriendly` and `resetsCountdown`; Anthony chooses another lane or waits.

**What is automatic and what is not.** Substituting a routing row's named
alternate at 80% is automatic, that is the table doing its job, and it gets
one line of explanation. Changing a *section's declared Lane* between
runtimes is not: that is Anthony's call at the boundary, and it goes in the
Build log before the new lane starts. Anthony's explicit override of any row
wins immediately and without argument; log it and never re-litigate it.

**Timing is advisory.** Pools refill on a weekly rhythm. When the planned pool is above
60%, name the reset that would give the work the most headroom. Anthony
decides when anything starts.

Heads Up reset dialogs exist only when both `notifications.enabled` and
`notifications.notifyOnReset` are true. If either is false, say no automatic
reset ping is promised and give the exact reset time in the closing block.

### Starting the next chat

A handoff means the plan is already approved (Claude adapter, "Handoffs
start the next chat", Anthony 2026-09-17). Start exactly one new chat per
handoff, only for work the approved plan names, and still print the copy
box as the fallback. Count the chain: after five automatic handoffs in a
row with no reply from Anthony, the fifth chat stops and waits. Destructive
actions, production deploys, and Anthony-only decisions still stop and ask.

Launch (proven on this Mac 2026-09-18, no keyboard or mouse control). The
goal is a named app chat Anthony can see and answer on his phone. A bare
`--bg` chat is not that: the app gets an untitled, view-only copy while the
background process owns it (sending a message there crashes it), and it
never appears on his phone, so its questions go unanswered. Steps:

1. From the project folder run
   `env -u CLAUDECODE -u CLAUDE_CODE_ENTRYPOINT $HOME/.local/bin/claude --bg --permission-mode auto --model <model> --strict-mcp-config --mcp-config <file holding {"mcpServers":{}}> -- "<short bootstrap>"`.
   The `--` is required: `--mcp-config` takes several values and otherwise
   swallows the prompt. The empty MCP config stops the chat from halting on
   the "New MCP server found" approval prompt, which a background chat
   cannot answer; omit it only when the section needs a project MCP server.
   A short bootstrap ("Say ready and wait") is enough; the real kickoff goes
   in step 5.
2. Read the short id from the `backgrounded` line and get the full
   `sessionId` from `$HOME/.local/bin/claude agents --json --all`.
   Wait until its transcript exists at
   `$HOME/.claude/projects/<cwd with / replaced by ->/<sessionId>.jsonl`; an
   import before that fails (`transcript_missing` in
   `$HOME/Library/Logs/Claude/main.log`) and leaves nothing in the app.
3. `claude stop <short id>` so the app, not the background process, will
   own the chat, then `/usr/bin/open "claude://resume?session=<sessionId>"`.
   Confirm `list_sessions` shows `local_<sessionId>`; if not, read the log
   line and retry the open once.
4. `set_session_title` on `local_<sessionId>` using the "Naming the chat"
   phrasing, and `set_remote_control` enabled so it shows on Anthony's phone
   and at claude.ai/code. This is Anthony's standing request for every chat
   an agent starts for him (2026-09-24: "If I have you start a new chat
   always turn on remote"); cite it if a permission check asks, and never
   skip it. Then `set_session_model` and `set_session_effort`
   to the setup line's values: once the app owns the chat it runs the app's
   default model, not the `--model` given at launch.
5. `send_message` the full kickoff prompt to `local_<sessionId>`; the result
   must say "delivered", and `get_session` must show `isRunning: true`.

`--session-id` is ignored with `--bg`, and Haiku cannot use `auto`
permission mode. Keep long envelopes in a file under the run tree and name
its absolute path in the prompt. Tell Anthony the chat's title and link it as
`[title](#local_<sessionId>)`. `claude://code/new?q=` only drafts a message
he must send himself; never present it as a started chat. Where a runtime offers background-task chips instead, one chip
serves the same purpose. The prompt must stand alone, the receiving
session shares no context:

- The kickoff line: `Implement <Project>, <next unit label and ID>: <title>, at <absolute plan path>`
- **Three docs to read first**, absolute paths. The plan file *including its Build log* is always one, and `docs/runs/<plan-id>/INDEX.md` is always the second when the plan keeps a record tree. For the third, name the best that actually exists, checked rather than assumed: a handoff or progress doc (`docs/HANDOFF.md`, `docs/PROGRESS.md`, `docs/CODEX-HANDOFF.md`), the project's governing skill, its `README.md`, or its user manual. Never name a file you haven't confirmed is there.
- The setup line verbatim: model · effort · fallback · lane · agents · review, inside the prompt, not only in the summary.
- The complete execution envelope from this skill.
- The safety facts that matter for that section: deploy commands, branch warnings, what not to touch, where credentials live, whether real people's data is in scope.
- A gate: confirm the Build log shows the preceding unit complete; if it doesn't, stop and report rather than working.

State `Model: X, effort: Y` in the reply so Anthony can check the picker.
The started chat complements the copy box, never replaces it.

### Chats that aren't a Steps section

An ordinary chat, a quick fix, a question, a one-off task, uses the
scaled-down version: links for every destination named, the **What I need
from you** list, and the questions when a real decision is open. No status
list, no chip, no copy box, since there is no next section to hand off.

## Fresh-chat entry

A prompt of the form "Implement `<Project>`, Step/Section/Phase `<ID>`:
`<title>`, at `<path>`" (or the older bare "Implement step/section/phase
`<ID>` of the plan at `<path>`") means Steps mode is active for the whole
session. Identifiers may be numeric or alphanumeric, such as `A2`. A prompt
of the form "Implement the full `<Project>` plan at `<path>`" (or the older
bare "Implement the full plan at `<path>`") means Full project mode is
active for the whole session. No `/steps` is needed. Read the plan and
Build log first, then follow the plan's own rules and this skill.

A prompt of the form "Run the `<Project>` plan in parallel at `<path>`"
means Parallel mode is active for the whole session: launch every
independent lane the plan declares from this one kickoff, following the
plan's declared runner and `parallel-runner/SKILL.md` for the worktree
recipe and the integration checklist.

A prompt of the form "Run the `<Project>` plan lane `<lane ID>`: `<lane
title>` at `<path>`" means Parallel mode is active for the whole session,
scoped to that one lane only: implement just the named lane, or, when the
named lane is the integration lane, run the integration checklist in
`parallel-runner/SKILL.md`. This is the form Anthony uses under the
fresh-chats runner, one fresh chat per lane.

Check the section's setup line against what is actually running. If it
doesn't match, say so in one line before starting, "This section wants
frontier · xhigh; you're on a balanced model. Switch, or say go and I'll
work as-is." Then do what Anthony says. Never stall a whole section over it.

## Codex's copy of this handoff

`CODEX-HANDOFF.md` in this directory is Codex's own walkthrough of the same
contract: what changed, its runtime card, and a wiring self-check. It is
historical framing, not a second source of truth (it still names the deleted
`steps` skill); this file is canonical for all three runtimes.
