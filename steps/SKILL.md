---
name: steps
description: >-
  After every completed planning session, ask Anthony whether to use Steps or
  Full project, then begin implementation only in a fresh chat. Steps
  implements one plan unit per chat; Full project implements the entire
  approved plan in one chat. Always annotate every plan unit with model,
  effort, lane, review, and agent recommendations. Runs in Claude Code, Codex,
  and Antigravity (agy). Also active for the whole session when Anthony's
  prompt says "Implement <Project> — Step/Section/Phase <ID>: <title> — at
  <path>" (or the older bare "Implement step/section/phase <ID> of the plan at
  <path>") or "Implement the full <Project> plan at <path>".
---

# Steps mode

This skill has two implementation modes. In both modes, planning ends with a choice and implementation starts in a fresh chat. The plan file is the shared memory between chats.

**Steps:** one section per fresh chat. The current chat implements only the selected section, logs it, and hands off the next section.

**Full project:** the entire approved plan is implemented in one fresh chat. The new chat still reads the full plan, uses each section's setup line, and records progress in the Build log, but it does not stop for a section-by-section handoff.

## Lanes and the planning gate

A **lane** is the runtime that owns implementation for one plan section. Every section declares exactly one lane.

- **Default lane: Codex.** Sol leads the section and delegates bounded production implementation to the tuned `executor_luna` role.
- **Claude lane: by exception.** Use it when Anthony assigns Claude or the work specifically benefits from Claude's runtime.
- **Antigravity lane: backup.** Use it only when the plan or Anthony assigns it.
- **One runtime at a time.** Do not implement the same project concurrently in multiple runtimes. A lane change happens only at a section boundary, requires Anthony's explicit choice, and is appended to the plan's Build log before the new lane starts.
- **Shared memory:** the durable plan, its Build log, and committed design artifacts. Chat memory is never the handoff contract.

A Codex-lane section may also execute from inside a Claude Code chat through the `codex-dispatch` skill (`/Users/anthony/.claude/skills/codex-dispatch/SKILL.md`): the coordinator compiles a work order, dispatches Codex's executor non-interactively (`codex exec`, background), reviews the diff against the baseline, and reports. That still counts as the Codex lane — no lane switch, nothing extra in the Build log beyond the normal section entry. In this dispatched flow the section's code review belongs to Claude (the orchestrator plan's locked decision 4: Claude grades Codex's code, never the reverse); the per-section Sol requirement is satisfied by Sol's read-only critiques of plans and artifacts in that flow, not by Sol grading the executor's diff. The one-runtime rule still holds: never run an interactive Codex session on the same project while a dispatch is in flight.

### Plan-review gate

Claude normally drafts the plan. Before Claude finalizes any plan that has three or more sections, is irreversible, or touches real people's data, get a read-only adversarial critique from Sol:

```text
codex exec --sandbox read-only -C "<absolute project path>" -m gpt-5.6-sol -c model_reasoning_effort=high -
```

Pass a brief on stdin that names the absolute plan path and says: argue against the plan; identify missing decisions, unsafe assumptions, untestable acceptance criteria, scope creep, rollback gaps, and sections too ambiguous for Luna. The critique is advice, not the canonical plan. Claude resolves it, writes the final plan, and records any deliberately rejected material concern. If the cross-runtime call fails, show Anthony the complete critique brief as a copy-paste block; never silently skip the gate.

### Author for Luna

Write every section so `executor_luna` can execute it without rediscovering the architecture: absolute paths, bounded ownership, protected areas, settled interfaces, observable acceptance criteria, exact verification commands, and required completion output. Keep it one-chat-sized. If an executor encounters a design or product ambiguity that would change the result, it must stop, ask Anthony **one** question, and record the ambiguity and answer in the Build log.

## Mandatory post-planning choice

After **every completed planning session**, including a one-section or otherwise small plan:

1. Make the plan durable if needed, number its sections, annotate **every** section with the setup line below, and add a `## Build log` section.
2. Ask Anthony exactly:

   > Do you want to implement this as **Steps** (one section per fresh chat) or **Full project** (the entire plan in one fresh chat)?

3. Do not begin implementation in the planning chat. Wait for Anthony's choice.
4. Once he chooses, give him the appropriate copy-paste prompt and begin only when that prompt is used in a new chat. Every prompt names the project and, for Steps, the plan unit's own label, identifier, and title — pulled straight from the plan's H1 and that unit's header (see the "Naming the chat" box below) — so the fresh chat's session title is never just "Step A2 implementation" or "Section 2 implementation":

   **Steps**

   ```text
   Implement <Project Name> — <Step|Section|Phase> <ID>: <unit title> — at <full path to plan file>
   ```

   **Full project**

   ```text
   Implement the full <Project Name> plan at <full path to plan file>
   ```

This choice is mandatory even when the plan has only one section. The model, effort, lane, review, orchestration, rationale, and fallback guidance below applies in both modes.

Every section carries a **setup line**: model, effort level, lane, review tier, and orchestration (solo, helper agents, or a full fan-out). Anthony gets that setup line with the handoff prompt, so starting the next chat is one paste plus one setting change.

All three runtimes load this same file. Work out which one you are in — Claude Code, Codex, or Antigravity (agy) — and use that runtime's card near the bottom. They do not offer the same model names or the same effort rungs.

**Naming the chat.** Every fresh-chat kickoff and handoff prompt states the project and plan unit by name — never just a bare identifier — because the very first line of that prompt is what any session-naming feature has to work with. Preserve the label and identifier used by the plan: `Step A2` stays `Step A2`, `Section 4` stays `Section 4`, and `Phase 3` stays `Phase 3`. Take `<Project Name>` from the plan file's own H1 (drop any subtitle after an em dash) and the unit title from that unit's header (e.g. `## Step A2 — Nothing lands on a blank page` → `Step A2: Nothing lands on a blank page`) — both already exist in every plan, so this only means carrying text that's already there into the prompt. If the runtime you're in exposes a way to rename the current chat directly, use that same `<Project> — <unit label and ID>: <unit title>` phrasing; otherwise trust the kickoff sentence to carry the name through on its own.

## Preparing the plan and fresh-chat handoff

1. Find the plan: an approved plan-mode file, a plan in the project's `docs/`, or the conversation itself. If there is no real plan yet, build one first (for anything big, offer `/interview` to lock it).
2. Save the plan somewhere durable if it isn't already: project work → `docs/PLAN-<topic>.md` in that repo (committed); cross-project work → `~/.claude/plans/`. Number the sections. Each section must be one-chat-sized — finishable well before the context runs long; split any that aren't.
3. Annotate **every** section in the plan file with its setup line, using the rubric below. Write all runtime names so the plan reads correctly after a lane switch:

   ```
   ### Section 4 — Wire the booking form to Firestore
   Setup: frontier · high (fallback: balanced · high) · Lane: Codex · Review: Sol + Opus
     Claude: Opus 5 · high  (fallback: Sonnet 5 · high)
     Codex:  gpt-5.6-sol · high  (fallback: gpt-5.6-terra · high)
     Antigravity: gemini-3.1-pro-high · high  (fallback: gemini-3.6-flash-high · high)
   Agents: none
   ```

   Use `Review: Sol` for ordinary internal work. Use `Review: Sol + Opus` for user-facing, irreversible, security/data-sensitive, or real-people-data work. Sol review is required for every section; Opus is the additional cross-system review tier.

   Do all sections up front, not just the next one — Anthony can see the whole road, and the sizing is a check on whether the sections were split correctly.
4. Add a `## Build log` section to the plan file if missing.
5. Complete the mandatory post-planning choice above. Do not implement here.

## Execution envelope

Every kickoff prompt and chip includes this compact contract. Fill it with facts from the approved plan; never leave a receiving runtime to infer scope.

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
```

**Every Codex-lane section also carries a fenced allowlist block** — one absolute path per line, `#` for comments:

````markdown
```allowlist
/Users/anthony/Projects/example/src/form.ts
/Users/anthony/Projects/example/src/api.ts
```
````

This is what `codex-dispatch/scripts/compile-order.mjs` reads to build the executor's file allowlist. It **fails closed**: no fenced block, or any line that is not an absolute path, and it refuses to compile rather than guessing. Prose in `In scope` is for Anthony and the reviewer; the fenced block is the machine-readable contract, and the two must agree.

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

Give the reviewer the request, approved plan and Build log, execution envelope, complete diff, and verification evidence. Never tell the reviewer what verdict to reach. A required reviewer failure is not a pass: log it and print the full review brief as a copy-paste fallback.

## Cross-runtime takeover

The active plan, its Build log, top-level `AGENTS.md`, and `docs/HANDOFF.md` are the runtime-neutral handoff. Before a lane takeover, ground from the real project in this order: project handoff/progress/plan docs; README and deploy configuration; recent Git history and status; then governing skills. Never guess remaining work.

The receiving runtime must be able to distinguish verified state from assumptions and find: numbered remaining work with observable acceptance criteria; exact run/test/deploy commands; branch and deployment traps; authoritative references; credential locations by name only; privacy, local-only, schema, and external-action boundaries; and unresolved questions. Put those facts in the canonical project files above, not only in chat.

Use the section's read-only reviewer contract to argue against takeover readiness. Fold every accepted answer into the canonical files and Build log. Stop after three unsuccessful review rounds or when only Anthony can answer; a failed reviewer call or an unconfirmed handoff remains pending.

Legacy `docs/CODEX-HANDOFF.md` files remain historical evidence. Read one when the active plan points to it, migrate any still-open contract into `AGENTS.md`, `docs/HANDOFF.md`, and the active plan, and do not create a new runtime-specific handoff file.

When Anthony chooses **Steps**, the fresh chat implements ONLY the first unfinished section (or the section Anthony named).

When Anthony chooses **Full project**, the fresh chat implements every unfinished section in order, using the setup line for each section and recording progress in the Build log.

## Picking the model, effort, and orchestration

Every model and every effort rung is available for the primary pick, the secondary pick, and for agents — the rubric chooses, it does not fence anything off. Always give a **primary** and a **secondary**, each with one short reason and the benefit. Say which to pick and when the fallback is the better trade.

**Pick the pool before the tier.** Anthony's providers bill to independent quotas, and Claude's shared weekly (`seven_day`) is consistently the scarce one while Codex and Antigravity sit near idle. Route by *job* first — `references/routing.md` holds the table and the continuous rule — then choose the tier within whatever pool that job lands in. Claude's shared pool is reserved for what Anthony wants it doing: authoring plans, reviewing code diffs, and adjudicating conflicts. Implementation, verification, exploration, and internal prose default to Codex. The rubric below still decides *how hard* to think; routing decides *whose quota pays for it*.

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
- When a section is hard, raise the **effort** before changing the model.
- State the cost in Anthony's time, concretely: "xhigh means a bit more thinking before the first edit — worth it here because a wrong schema costs an evening."

## Orchestration — solo, helpers, or a fan-out

The `Agents:` line completes the setup. Most sections are solo; say `Agents: none` and move on.

- **Helper agents** — a read-only search agent to map where something lives, or a bounded research agent. Use them when the section would otherwise flood the chat with file reading. These do not need Anthony's permission; they are ordinary delegation.
- **Independent reviewer** — Sol reviews every section. Opus joins for anything user-facing, irreversible, security/data-sensitive, or involving real people's data. The reviewer is read-only and receives the reviewer contract above.
- **Full fan-out** — many agents drafting and adversarially verifying in parallel. Worth it for a section that is genuinely wide: a migration across dozens of files, an audit, an exhaustive review, a research sweep. Not worth it for a normal three-file build section. For Claude and Antigravity it remains opt-in: recommend it and let Anthony choose. Codex is the explicit exception described in its runtime card: it automatically selects task-shaped fan-out within the approved section. Keep lanes bounded and say plainly what got left out if coverage is reduced.
- **Writer ownership**: concurrent writers need disjoint absolute-path ownership. Shared files, schemas, interfaces, indexes, and integration points keep one owner and run sequentially.

## During a section

- Read the FULL plan plus its Build log before touching anything — earlier chats record their deviations there, and the plan outranks memory.
- Confirm the section's declared lane matches the runtime actually running. If Anthony explicitly switches lanes at this boundary, update the Build log before implementation.
- Do only this section's work. Out-of-scope discoveries go into the Build log or a background task — never fixed inline.
- Follow the execution envelope. If an unresolved design or product choice would materially change what Anthony receives, stop, ask Anthony one question, and log the answer.
- The ADHD reply rules apply: progress line every working turn.
- If the section turns out harder than its setup line assumed, say so, tell Anthony what to switch to, and log it.

## During a full project

- Read the FULL plan plus its Build log before touching anything.
- Work through every unfinished section in order; do not omit or silently redesign a section.
- Use each section's setup line. If the current model or effort does not match, state the mismatch before starting that section and follow Anthony's direction.
- Record each completed section in the Build log, including deviations and setup-line accuracy.
- Run the full verification and wrap-up only after all sections are complete.

## Finishing a section

1. Verify the section's work (proportional — use `finish-and-verify` for anything user-facing).
2. Run the section's declared review tier. Never claim a skipped or failed review passed.
3. Append to the Build log: date, what shipped, any deviation from the plan, lane used or switched, review evidence, anything the next chat must know, and whether the section's setup line was right.
4. Commit and push (Anthony-owned projects). Use a real description and this trailer:

   ```text
   Implemented-by: <runtime/model> · Reviewed-by: <Sol | Sol + Opus | pending Section N>
   ```

5. Create the chip for the next section — see **The chip** below. Exactly one, never queued ahead.
6. **STOP. Do not start the next section.** Print the closing block below, verbatim in shape.
7. If that was the last section: keep the same block, but replace the next-chat setup and copy box with "the plan is complete," run the full wrap-up, and drop the next-section question.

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

**Links:** [Project folder](/abs/path) · [PLAN.md](/abs/path/PLAN.md) · [Live site](https://…) · [<doc changed this chat>](/abs/path)

### Next chat — <unit label and ID>: <title>
* **Lane:** <Codex | Claude | Antigravity> — <exact app-opening instruction>
* **Model:** <runtime model> (Effort: <level>)
* **Agents:** no — <one line why>
* **Review:** Sol + Opus — read-only, rubric: <what it checks>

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
- **Next unit** — "Start `<next unit label and ID>`?" → *Yes* / *Not yet*. On **Yes**: confirm the chip exists, point him at it, then archive this chat. Do not start the unit here — the fresh-chat rule stands.

Rules that ride along:

- Every destination named anywhere in the block carries its link inline — project folder, plan file, live URL, any doc created or changed this chat, dashboards, repos, consoles. Local paths as clickable absolute links.
- The copy box sits after the reason paragraph and before the to-do list. Every path inside it is absolute.
- Build the status list from the plan's own Build log, never from memory or a recalled summary — memory goes stale and will show sections as pending that already shipped.
- Name the next section's lane and the app Anthony should open. For Claude use “Claude desktop app (Applications → Claude)”; for Codex use “Codex desktop app (Applications → Codex)”; for Antigravity use “Antigravity (open its IDE chat panel).”
- Never skip a part because "there's nothing to say." Write "Nothing — you're clear" under **What I need from you**; write the status list even when only one section is done.
- **Session hygiene (standing habit, from the orchestrator plan Section 5):** a section chat self-titles per "Naming the chat" above (the kickoff line carries the name; a chat cannot rename itself) and self-archives after its report — concretely, on Anthony's *Yes* to the next unit (per the CLAUDE-ADAPTER chip rule) or his answer to the plan-complete survey, the chat calls `mcp__ccd_session_mgmt__archive_session` with `session_id: "self"` (this ends the conversation, so it is the very last call). If he never answers, the 14-day sweep catches it. Archive is never delete: archived chats stay searchable and reopenable from the desktop app's Archived list. Chats untouched 14+ days are archived by the sweep (`docs/WEEKLY-REPORT.md` § habit); anything ambiguous (worktree-backed, untitled, plan-titled and under 3 weeks) is listed for Anthony instead of archived.

### Live usage advice

Routing is continuous, not a rescue at 80%. Read the pools at every section boundary and route by job — `references/routing.md` is the table and the authority.

Read `/Users/anthony/Projects/ai-usage-dashboard/data/status.json` (and `config/config.json` when the config matters).

**Trust the data first.** If top-level `generatedAt` is more than 10 minutes old, `ok` is false, `stale` is true, or every relevant window is `expired`/`suspect`, say the data is not trustworthy and link the dashboard; do not invent advice.

**Read both windows** for the pool that gates the planned work — the 5-hour and the weekly. The 5-hour is what stops work mid-section; a weekly-only check walks into a wall. For Claude include the session, weekly, and applicable per-model windows; for Codex use `primary` unless the planned model is Spark, which has its own `spark` window; for Antigravity use the windows whose `models` include the planned model.

**A missing, expired, or stale window is `unknown` — never `0`.** Window keys come and go: `codex.spark` was absent from `status.json` at 02:00 on 2026-08-21 and present at 05:20, and Antigravity's 5-hour buckets frequently report `expired: true`. Unknown capacity is not headroom. Say so and ask.

- **Below 80%:** the routing row's primary.
- **80–94%:** take the row's named alternate and say why in one line. Code-diff review is exempt — it never leaves Claude.
- **95–99%:** finish the current section, then recommend switching the next section to a healthy lane when the work fits there; otherwise wait for the named reset.
- **100%:** do not start the next section on that provider. Give `resetsFriendly` and `resetsCountdown`; Anthony chooses another lane or waits.

**What is automatic and what is not.** Substituting a routing row's named alternate at 80% is automatic — that is the table doing its job, and it gets one line of explanation. Changing a *section's declared Lane* between runtimes is not: that is Anthony's call at the boundary, and it goes in the Build log before the new lane starts. Anthony's explicit override of any row wins immediately and without argument; log it and never re-litigate it.

**Timing is advisory.** Pools refill on a weekly rhythm (`references/routing.md` § Timing). When the planned pool is above 60%, name the reset that would give the work the most headroom. Anthony decides when anything starts.

Heads Up reset dialogs exist only when both `notifications.enabled` and `notifications.notifyOnReset` are true. If either is false, say no automatic reset ping is promised and give the exact reset time in the closing block.

### The chip

In runtimes that have background-task chips (Claude Code desktop), create one for the next section before printing the block. It runs locally; set its working directory to the project folder. Its prompt must stand alone — the receiving session shares no context:

- The kickoff line: `Implement <Project> — <next unit label and ID>: <title> — at <absolute plan path>`
- **Three docs to read first**, absolute paths. The plan file *including its Build log* is always one. For the other two, name the best that actually exist — check, don't assume: a handoff or progress doc (`docs/HANDOFF.md`, `docs/PROGRESS.md`, `docs/CODEX-HANDOFF.md`), the project's governing skill, its `README.md`, or its user manual. Never name a file you haven't confirmed is there.
- The setup line verbatim: model · effort · fallback · lane · agents · review — inside the prompt, not only in the summary.
- The complete execution envelope from this skill.
- The safety facts that matter for that section: deploy commands, branch warnings, what not to touch, where credentials live, whether real people's data is in scope.
- A gate: confirm the Build log shows the preceding unit complete; if it doesn't, stop and report rather than working.

The chip's one-line summary carries `Model: X, effort: Y` so Anthony can set the picker before clicking. Chips complement the copy box, never replace it — they don't survive an app restart. Dismiss a chip that gets superseded.

### Chats that aren't a Steps section

An ordinary chat — a quick fix, a question, a one-off task — uses the scaled-down version: links for every destination named, the **What I need from you** list, and the questions when a real decision is open. No status list, no chip, no copy box, since there is no next section to hand off.

## Fresh-chat entry

A prompt of the form "Implement `<Project>` — Step/Section/Phase `<ID>`: `<title>` — at `<path>`" (or the older bare "Implement step/section/phase `<ID>` of the plan at `<path>`") means Steps mode is active for the whole session. Identifiers may be numeric or alphanumeric, such as `A2`. A prompt of the form "Implement the full `<Project>` plan at `<path>`" (or the older bare "Implement the full plan at `<path>`") means Full project mode is active for the whole session. No `/steps` is needed. Read the plan and Build log first, then follow the rules above.

Check the section's setup line against what is actually running. If it doesn't match, say so in one line before starting — "This section wants frontier · xhigh; you're on a balanced model. Switch, or say go and I'll work as-is." Then do what Anthony says. Never stall a whole section over it.

## Runtime card — Claude Code

- **Where he changes it:** the model selector in the Claude Code app; `/model` in the terminal.
- **Tiers:** frontier = **Opus 5** · balanced = **Sonnet 5** · fast = **Haiku 4.5**. Use the current picker as the availability source; do not maintain an exhaustive model catalog here.
- **Efforts:** low, medium, high, xhigh, max — all five available.
- **Agents:** use the runtime's current read-only explorer, general worker, and planning/review roles by capability. A helper's model may be overridden when the surface supports it; verify the current role and effort controls instead of relying on a catalog copied into this skill.
- **Full fan-out:** Anthony types **`ultracode`** in his prompt to opt that turn into multi-agent orchestration. Recommend it by name when a section earns it, and give him the sentence to paste.

## Runtime card — Codex

- **Where he changes it:** Codex's `/model` picker, or per-run flags `-c model=… -c model_reasoning_effort=…`. Don't hand-edit `~/.codex/config.toml` for a one-off section — that file's reviewed baseline is `gpt-5.6-sol` / `high`.
- **Tiers:** frontier = **gpt-5.6-sol** · balanced = **gpt-5.6-terra** · fast = **gpt-5.6-luna** through a tuned role when available. Use the current `/model` picker and `/Users/anthony/.codex/agents/*.toml` role pins as the availability source; do not maintain the broader Codex model catalog here.
- **Efforts:** low, medium, high, and xhigh are normal section choices; tuned 5.6 roles may pin max. Confirm the current model's supported rungs before recommending anything outside the section's setup line.
- **Build routing:** Sol is the sole root/controller. It stays solo for small or sequential work, delegates a few disjoint capsules directly to `/Users/anthony/.codex/agents/executor_luna.toml`, uses logical Terra supervision for different permission envelopes, or creates true `/Users/anthony/.codex/agents/coordinator_terra.toml` branches for self-contained workstreams. A coordinator normally supervises 8–12 Luna children and never edits, operates Git, integrates shared files, publishes, or claims completion.
- **Sol review:** use Codex's native `/review` for every section, with the reviewer contract and complete diff. If native review cannot run, use a fresh read-only reviewer with the same brief and record the deviation.
- **Opus review tier:** when the setup says `Review: Sol + Opus`, run a read-only Claude review from the trusted repository:

  ```text
  claude -p --model opus --effort high --permission-mode plan --add-dir "<absolute repository path>" "<complete reviewer-contract brief with absolute plan path>"
  ```

  Do not enable bypass permissions. If the command fails, print the complete brief as a copy-paste block for Anthony and log the missing review; never silently skip it or call the section fully reviewed.
- **Automatic fan-out:** no keyword or separate opt-in is required. Codex chooses the smallest useful topology from the approved task shape and never spawns agents merely to fill the 100 ceiling. Every explicit child uses its named role with `fork_turns="none"`; concurrent writers have disjoint absolute-path ownership; shared integration stays sequential with Sol. On transient capacity rejection, retry unstarted IDs once and reduce `100 → 50 → 24 → 12` while preserving completed results and reporting reduced coverage.
- **Sol critique from Claude's side:** `codex exec --sandbox read-only -C "<absolute project path>" -m gpt-5.6-sol -c model_reasoning_effort=high -` with the adversarial planning brief on stdin.

## Runtime card — Antigravity (agy)

- **Where he changes it:** the model/effort picker in the Antigravity IDE's chat panel, or `agy --model <id> --effort <low|medium|high>` flags for the CLI.
- **Tiers:** frontier = **Gemini 3.1 Pro (High)** · balanced = **Gemini 3.7 Flash (High)** · fast = **Gemini 3.7 Flash (Low)**. Use the current Antigravity picker as the availability source and keep each plan section's explicit fallback authoritative.
- **Efforts:** low, medium, high — **no xhigh or max rung**. When a section's setup line calls for xhigh or max, translate it as: stay at high effort and step up to the frontier model instead of hunting for a higher effort setting.
- **Planning phase:** native, nothing to invoke beyond the product itself — type `/plan` in the chat (replaces the old `/planning`) or press `Shift+Tab` to cycle modes; the CLI takes the same thing as `agy --mode plan`.
- **Agents:** sub-agent spawning exists natively but there are no tuned, named roles the way Codex has Sol/Terra/Luna. Antigravity fan-out remains opt-in: recommend it by name when a section earns it and let Anthony choose.
- **Full fan-out:** there is no keyword. Unlike Codex's automatic task-shaped routing, Antigravity requires Anthony's explicit choice before a large fan-out.
