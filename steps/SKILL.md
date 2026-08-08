---
name: steps
description: After every completed planning session, ask Anthony whether to use Steps or Full project, then begin implementation only in a fresh chat. Steps implements one plan unit per chat; Full project implements the entire approved plan in one chat. Always annotate every plan unit with model, effort, and agent recommendations. Runs in Claude Code, Codex, and Antigravity (agy). Also active for the whole session when Anthony's prompt says "Implement <Project> — Step/Section/Phase <ID>: <title> — at <path>" (or the older bare "Implement step/section/phase <ID> of the plan at <path>") or "Implement the full <Project> plan at <path>".
---

# Steps mode

This skill has two implementation modes. In both modes, planning ends with a choice and implementation starts in a fresh chat. The plan file is the shared memory between chats.

**Steps:** one section per fresh chat. The current chat implements only the selected section, logs it, and hands off the next section.

**Full project:** the entire approved plan is implemented in one fresh chat. The new chat still reads the full plan, uses each section's setup line, and records progress in the Build log, but it does not stop for a section-by-section handoff.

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

This choice is mandatory even when the plan has only one section. The model, effort, orchestration, rationale, and fallback guidance below applies in both modes.

Every section carries a **setup line**: model, effort level, and orchestration (solo, helper agents, or a full fan-out). Anthony gets that setup line with the handoff prompt, so starting the next chat is one paste plus one setting change.

All three runtimes load this same file. Work out which one you are in — Claude Code, Codex, or Antigravity (agy) — and use that runtime's card near the bottom. They do not offer the same model names or the same effort rungs.

**Naming the chat.** Every fresh-chat kickoff and handoff prompt states the project and plan unit by name — never just a bare identifier — because the very first line of that prompt is what any session-naming feature has to work with. Preserve the label and identifier used by the plan: `Step A2` stays `Step A2`, `Section 4` stays `Section 4`, and `Phase 3` stays `Phase 3`. Take `<Project Name>` from the plan file's own H1 (drop any subtitle after an em dash) and the unit title from that unit's header (e.g. `## Step A2 — Nothing lands on a blank page` → `Step A2: Nothing lands on a blank page`) — both already exist in every plan, so this only means carrying text that's already there into the prompt. If the runtime you're in exposes a way to rename the current chat directly, use that same `<Project> — <unit label and ID>: <unit title>` phrasing; otherwise trust the kickoff sentence to carry the name through on its own.

## Preparing the plan and fresh-chat handoff

1. Find the plan: an approved plan-mode file, a plan in the project's `docs/`, or the conversation itself. If there is no real plan yet, build one first (for anything big, offer `/interview` to lock it).
2. Save the plan somewhere durable if it isn't already: project work → `docs/PLAN-<topic>.md` in that repo (committed); cross-project work → `~/.claude/plans/`. Number the sections. Each section must be one-chat-sized — finishable well before the context runs long; split any that aren't.
3. Annotate **every** section in the plan file with its setup line, using the rubric below. Write both runtimes' names so the plan reads correctly in either one:

   ```
   ### Section 4 — Wire the booking form to Firestore
   Setup: frontier · high   (fallback: balanced · high)
     Claude: Opus 5 · high  (fallback: Sonnet 5 · high)
     Codex:  gpt-5.6-sol · high  (fallback: gpt-5.6-terra · high)
     Antigravity: gemini-3.1-pro-high · high  (fallback: gemini-3.6-flash-high · high)
   Agents: none
   ```

   Do all sections up front, not just the next one — Anthony can see the whole road, and the sizing is a check on whether the sections were split correctly.
4. Add a `## Build log` section to the plan file if missing.
5. Complete the mandatory post-planning choice above. Do not implement here.

When Anthony chooses **Steps**, the fresh chat implements ONLY the first unfinished section (or the section Anthony named).

When Anthony chooses **Full project**, the fresh chat implements every unfinished section in order, using the setup line for each section and recording progress in the Build log.

## Picking the model, effort, and orchestration

Every model and every effort rung is available for the primary pick, the secondary pick, and for agents — the rubric chooses, it does not fence anything off. Always give a **primary** and a **secondary**, each with one short reason and the benefit. Say which to pick and when the fallback is the better trade.

**By what the section actually is**

| The section is… | Primary | Secondary |
| --- | --- | --- |
| Architecture, data model, auth, money, anything irreversible or hard to unwind | frontier · xhigh — thinks the whole shape through before writing; catches the choices you'd regret | frontier · high — same judgment, noticeably less waiting; fine when the plan already settled the design |
| A normal build section: several files, clear spec, real integration | frontier · high — the default for real work; holds a multi-file change together | balanced · high — faster and lighter on the subscription; only when the section is genuinely spelled out |
| Debugging something that already failed once | frontier · xhigh — a failed fix usually means a wrong assumption, and that needs thinking, not speed | frontier · max — second failed attempt only. At the third, stop: name the wrong assumption and ask ONE question (shared policy) rather than grinding at max |
| UI polish, design pass, copy people read | frontier · high — taste and consistency across a whole screen | balanced · high — a small bounded tweak on an already-approved design |
| Config, wiring, docs, link updates, one or two files, no judgment calls | balanced · medium — quick, and there is nothing here to get clever about | fast · low — purely mechanical only (renames, moves, boilerplate) |
| Verification, backup, handoff | frontier · high — verification is where quiet failures get caught | balanced · medium — when the section shipped nothing user-facing |

**Effort ladder** — `low` mechanical / `medium` clear plan, ordinary edits / `high` the honest default for a build section / `xhigh` design decisions, correctness-critical work, a second attempt at a bug / `max` last resort after repeated failure or a real unknown.

**Rules**

- Unsure → **frontier · high**. Say it's the default and why the section didn't argue for anything else.
- For anything irreversible, user-facing, or touching real people's data (church members, patients, finances), recommend the frontier tier. If you recommend lower, give the one-line reason in the same breath.
- When a section is hard, raise the **effort** before changing the model.
- State the cost in Anthony's time, concretely: "xhigh means a bit more thinking before the first edit — worth it here because a wrong schema costs an evening."

## Orchestration — solo, helpers, or a fan-out

The third part of the setup line. Most sections are solo; say `Agents: none` and move on.

- **Helper agents** — a read-only search agent to map where something lives, or a bounded research agent. Use them when the section would otherwise flood the chat with file reading. These do not need Anthony's permission; they are ordinary delegation and the Codex adapter asks for it when parallel work materially helps.
- **Independent reviewer** — required by `finish-and-verify` for anything user-facing or important: a fresh agent, frontier model, given a rubric different from the builder's. Also proceeds without asking.
- **Full fan-out** — many agents drafting and adversarially verifying in parallel. Worth it for a section that is genuinely wide: a migration across dozens of files, an audit, an exhaustive review, a research sweep. Not worth it for a normal three-file build section. It is expensive, so recommend it and let Anthony choose — never opt him in silently. Keep the lanes bounded and say plainly what got left out if you cap coverage.
- **One writer**: agents may read anything, but only the main chat edits files that overlap.

## During a section

- Read the FULL plan plus its Build log before touching anything — earlier chats record their deviations there, and the plan outranks memory.
- Do only this section's work. Out-of-scope discoveries go into the Build log or a background task — never fixed inline.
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
2. Append to the Build log: date, what shipped, any deviation from the plan, anything the next chat must know, and whether the section's setup line was right.
3. Commit and push (Anthony-owned projects).
4. Create the chip for the next section — see **The chip** below. Exactly one, never queued ahead.
5. **STOP. Do not start the next section.** Print the closing block below, verbatim in shape.
6. If that was the last section: keep the same block, but replace the next-chat setup and copy box with "the plan is complete," run the full wrap-up, and drop the next-section question.

### The closing block

Use the plan's own unit label and identifier throughout this block. Never translate
`Step A2` into `Section 2`, renumber an alphanumeric step, or collapse grouped steps.

Every section chat ends with this, in this order. It is fixed — same shape every time, so Anthony never hunts for the next action.

```
### Steps status
✅ <unit label and ID> — <title>
✅ <unit label and ID> — <title>
▶️ <unit label and ID> — <title>   ← just finished: <one line of what now works>
💭 <unit label and ID> — <title>
💭 <unit label and ID> — <title>

**Links:** [Project folder](/abs/path) · [PLAN.md](/abs/path/PLAN.md) · [Live site](https://…) · [<doc changed this chat>](/abs/path)

### Next chat — <unit label and ID>: <title>
* **Model:** Opus 5 (Effort: high)
* **Agents:** no — <one line why>
* **Reviewer:** yes — read-only, rubric: <what it checks>

<Plain-language paragraph, his words not jargon: why THIS model and effort fit
THIS section — what about the work needs that judgment, what would go wrong at
less. Then the alternative model and effort, when to switch to it, and its
pros and cons in a sentence or two.>

<copy box: the fenced kickoff prompt, all paths absolute>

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
- Never skip a part because "there's nothing to say." Write "Nothing — you're clear" under **What I need from you**; write the status list even when only one section is done.

### The chip

In runtimes that have background-task chips (Claude Code desktop), create one for the next section before printing the block. It runs locally; set its working directory to the project folder. Its prompt must stand alone — the receiving session shares no context:

- The kickoff line: `Implement <Project> — <next unit label and ID>: <title> — at <absolute plan path>`
- **Three docs to read first**, absolute paths. The plan file *including its Build log* is always one. For the other two, name the best that actually exist — check, don't assume: a handoff or progress doc (`docs/HANDOFF.md`, `docs/PROGRESS.md`, `docs/CODEX-HANDOFF.md`), the project's governing skill, its `README.md`, or its user manual. Never name a file you haven't confirmed is there.
- The setup line verbatim: model · effort · fallback · agents · reviewer — inside the prompt, not only in the summary.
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
- **Tiers:** frontier = **Opus 5** · balanced = **Sonnet 5** · fast = **Haiku 4.5**. Fable 5 is also in the picker; this rubric doesn't route build work to it.
- **Efforts:** low, medium, high, xhigh, max — all five available.
- **Agents:** `Explore` (read-only fan-out search), `general-purpose` (multi-step research), `Plan` (architect), `claude` (catch-all). A subagent takes a **model** override — Haiku for mechanical sweeps, Sonnet for research, Opus for review — but it inherits the session's effort; only agents inside a workflow take an effort override too.
- **Full fan-out:** Anthony types **`ultracode`** in his prompt to opt that turn into multi-agent orchestration. Recommend it by name when a section earns it, and give him the sentence to paste.

## Runtime card — Codex

- **Where he changes it:** Codex's `/model` picker, or per-run flags `-c model=… -c model_reasoning_effort=…`. Don't hand-edit `~/.codex/config.toml` for a one-off section — that file is the audited baseline (`gpt-5.6-sol` / `medium`).
- **Tiers:** frontier = **gpt-5.6-sol** · balanced = **gpt-5.6-terra** · fast = **gpt-5.6-luna** *when the launcher exposes it* — as of July 29, 2026 Codex reports only Sol and Terra selectable, so the fast tier is **Terra at low/medium effort** and you say that out loud. Also available: gpt-5.5 (frontier-class, older), gpt-5.4 and gpt-5.4-mini (everyday / small), gpt-5.3-codex-spark (ultra-fast).
- **Efforts:** low, medium, high, xhigh everywhere. **`max` only on the 5.6 family** (sol, terra, luna) — on 5.5, 5.4, 5.4-mini and spark the top rung is xhigh. There is also an `ultra` rung on sol and terra, but his config sets `show-ultra-in-model-picker-slider = false`, so don't recommend it unless he asks.
- **Sub-agents:** enabled (`[features.multi_agent_v2]`, tool namespace `agents`). Roles come from his Codex adapter — **Sol leads; Terra for substantial parallel work needing strong reasoning or tool use; Luna for clear repeatable work** (extraction, classification, transformation, structured summaries). If Luna isn't exposed by the current launcher, use Terra and say so.
- **Independent review:** `/review`, or a fresh reviewer agent with explicit requirements, regression, security, or usability criteria.
- **Full fan-out:** there's no keyword. It means deliberately spawning several sub-agents for one section — recommend it the same way, and let Anthony say yes.
- **Second opinion from Claude's side:** `codex exec --sandbox read-only -C <dir> -` with the prompt on stdin.

## Runtime card — Antigravity (agy)

- **Where he changes it:** the model/effort picker in the Antigravity IDE's chat panel, or `agy --model <id> --effort <low|medium|high>` flags for the CLI.
- **Tiers:** frontier = **gemini-3.1-pro-high** (fallback: **claude-opus-4-6-thinking** — full Claude frontier reasoning is reachable inside Antigravity too) · balanced = **gemini-3.6-flash-high** · fast = **gemini-3.6-flash-low**.
- **Efforts:** low, medium, high — **no xhigh or max rung**. When a section's setup line calls for xhigh or max, translate it as: stay at high effort and step up to the frontier model instead of hunting for a higher effort setting.
- **Planning phase:** native, nothing to invoke beyond the product itself — type `/plan` in the chat (replaces the old `/planning`) or press `Shift+Tab` to cycle modes; the CLI takes the same thing as `agy --mode plan`.
- **Agents:** sub-agent spawning exists natively but there are no tuned, named roles the way Codex has Sol/Terra/Luna. Treat any multi-agent fan-out the same way Codex's full fan-out is treated — recommend it, let Anthony say yes.
- **Full fan-out:** there's no keyword, same as Codex. Recommend it by name when a section earns it and let Anthony choose.
