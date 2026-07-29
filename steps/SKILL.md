---
name: steps
description: Work a plan one section at a time across fresh chats — implement only the current section, log it in the plan file, then hand Anthony a copy-paste prompt to start the next section in a NEW chat, along with the model and effort level to select for it. NEVER self-activate. Use only when Anthony types /steps, asks for sectioned/phased work, or answers yes when offered; when a large multi-section plan is approved and this mode is off, offer it with ONE question. Also active for the whole session when Anthony's prompt says "Implement section/phase N of the plan at <path>".
---

# Steps mode

One section per chat; the plan file is the shared memory between chats. This keeps every chat's context small and focused — the same standing rule that built The Room v2 phase by phase.

Activation is Anthony's call only: `/steps`, an explicit ask, or a yes to a single offer. Never switch into this mode silently.

Every section also carries a **setup line**: which model, which effort level, and which agents (if any). Anthony gets that setup line with the handoff prompt, so starting the next chat is one paste plus one picker change.

## Starting (`/steps` with a plan or an idea)

1. Find the plan: an approved plan-mode file, a plan in the project's `docs/`, or the conversation itself. If there is no real plan yet, build one first (for anything big, offer `/interview` to lock it).
2. Save the plan somewhere durable if it isn't already: project work → `docs/PLAN-<topic>.md` in that repo (committed); cross-project work → `~/.claude/plans/`. Number the sections. Each section must be one-chat-sized — finishable well before the context runs long; split any that aren't.
3. Annotate **every** section in the plan file with its setup line, using the rubric below:

   ```
   ### Section 4 — Wire the booking form to Firestore
   Model: Opus 5 · high  (fallback: Sonnet 5 · high)
   Agents: none
   ```

   Do this for all sections up front, not just the next one — Anthony can see the whole road, and the sizing of each section is a check on whether it was split correctly.
4. Add a `## Build log` section to the plan file if missing.
5. Then implement ONLY the first unfinished section (or the section Anthony named).

## Picking the model and effort

Always give a **primary** and a **secondary**, each with one short reason and the benefit. Never present them as equal — say which to pick and when the fallback is the better trade.

**Model, by what the section actually asks for**

| The section is… | Primary | Secondary |
| --- | --- | --- |
| Architecture, data model, auth, money, anything irreversible or hard to unwind | Opus 5 · xhigh — thinks the whole shape through before writing; catches the "we'll regret this" choices | Opus 5 · high — same judgment, noticeably less waiting; fine when the plan already settled the design |
| A normal build section: several files, clear spec, real integration | Opus 5 · high — the default for real work; handles multi-file changes without losing the thread | Sonnet 5 · high — faster and lighter on the subscription; only when the section is genuinely spelled out |
| Debugging something that already failed once | Opus 5 · xhigh — failed fixes usually mean a wrong assumption, and that needs thinking, not speed | Opus 5 · max — after two failed attempts only; slowest, deepest, expensive |
| UI polish, design pass, copy that people read | Opus 5 · high — taste and consistency across a whole screen | Sonnet 5 · high — for a small, bounded tweak on an already-approved design |
| Config, wiring, docs, link updates, one or two files, no judgment calls | Sonnet 5 · medium — quick, and there is nothing here to get clever about | Haiku 4.5 · low — purely mechanical only (renames, moves, boilerplate) |
| Verification, backup, handoff | Opus 5 · high — verification is where quiet failures get caught | Sonnet 5 · medium — when the section shipped nothing user-facing |

**Effort ladder**

- `low` — mechanical, one obvious file.
- `medium` — clear plan, ordinary edits.
- `high` — the honest default for a build section.
- `xhigh` — design decisions, correctness-critical work, second attempt at a bug.
- `max` — last resort after repeated failure or a real unknown. Slow; say so in Anthony's time.

**Rules**

- Unsure → **Opus 5 · high**. Say that it's the default and why the section didn't argue for anything else.
- Never drop below Opus for anything irreversible, user-facing, or touching real people's data (church members, patients, finances).
- When a section is hard, raise the **effort** before changing the model.
- Give the cost in Anthony's time, concretely: "xhigh means about a minute of thinking before the first edit — worth it here because a wrong schema costs an evening."
- Where to change it: the model picker in the Claude Code app (terminal: `/model`). Effort sits with the model in the same picker.

## Agents (only when they earn their place)

Recommend agents when the section would otherwise flood the chat with reading, or when the work needs a second, independent head. Name the type, the model, and the job. If none help, say "Agents: none" — that is the common case.

- **Explore** (Haiku 4.5, or Sonnet 5 for a wide sweep) — "find every place X is registered." Keeps hundreds of file reads out of the main chat.
- **general-purpose** (Sonnet 5) — multi-step research or gathering that has a clear finish line.
- **Independent reviewer** (Opus 5, fresh agent, a rubric different from the builder's) — required by `finish-and-verify` for anything user-facing or important.
- **Haiku + Sonnet split** (see `docx-reports`) — mechanical prep and judgment/assembly, with the main chat re-verifying.
- One writer rule: agents may read anything, but only the main chat edits files that overlap.

## During a section

- Read the FULL plan plus its Build log before touching anything — earlier chats record their deviations there, and the plan outranks memory.
- Do only this section's work. Out-of-scope discoveries go into the Build log or a background task chip — never fixed inline.
- The ADHD reply rules apply: progress line every working turn.
- If the section turns out to be harder than its setup line assumed, say so and tell Anthony what to switch to next time — then log it in the Build log.

## Finishing a section

1. Verify the section's work (proportional — use `finish-and-verify` for anything user-facing).
2. Append to the Build log: date, what shipped, any deviation from the plan, anything the next section's chat must know, and whether the section's model/effort was right.
3. Commit and push (Anthony-owned projects).
4. **STOP. Do not start the next section.** Give Anthony exactly this, in this order:

   - One line: what now works (with the live link if there is one).
   - The progress line: "Section 3 of 7 done."
   - The setup for the next chat — model, effort, why, fallback, agents:

     > **Next chat — set the picker to Opus 5, effort High.** Section 4 touches four files and the live database, so it needs the judgment; High keeps the wait short since the plan already fixed the design. *Fallback:* Sonnet 5, High — faster, acceptable only if you want it cheap and are willing to re-check the data writes. *Agents:* one Explore agent (Haiku 4.5) first, to list every place the booking form is referenced.

   - Then the prompt, in its own code block:

     ```
     Implement section <N+1> of the plan at <full path to plan file>
     ```

5. If that was the last section: say the plan is complete and run the full wrap-up instead of a handoff prompt.

## Fresh-chat entry

A prompt of the form "Implement section N of the plan at <path>" means this skill is active for the whole session — no `/steps` needed. Read the plan and Build log first, then follow the rules above.

Check the section's setup line against the model actually running. If it doesn't match, say so in one line before starting — "This section wants Opus 5 · xhigh; you're on Sonnet 5. Switch, or say go and I'll work as-is." Then do what Anthony says. Never stall the whole section over it.
