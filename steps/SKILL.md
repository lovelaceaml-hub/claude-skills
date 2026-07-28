---
name: steps
description: Work a plan one section at a time across fresh chats — implement only the current section, log it in the plan file, then hand Anthony a copy-paste prompt to start the next section in a NEW chat. NEVER self-activate. Use only when Anthony types /steps, asks for sectioned/phased work, or answers yes when offered; when a large multi-section plan is approved and this mode is off, offer it with ONE question. Also active for the whole session when Anthony's prompt says "Implement section/phase N of the plan at <path>".
---

# Steps mode

One section per chat; the plan file is the shared memory between chats. This keeps every chat's context small and focused — the same standing rule that built The Room v2 phase by phase.

Activation is Anthony's call only: `/steps`, an explicit ask, or a yes to a single offer. Never switch into this mode silently.

## Starting (`/steps` with a plan or an idea)

1. Find the plan: an approved plan-mode file, a plan in the project's `docs/`, or the conversation itself. If there is no real plan yet, build one first (for anything big, offer `/interview` to lock it).
2. Save the plan somewhere durable if it isn't already: project work → `docs/PLAN-<topic>.md` in that repo (committed); cross-project work → `~/.claude/plans/`. Number the sections. Each section must be one-chat-sized — finishable well before the context runs long; split any that aren't.
3. Add a `## Build log` section to the plan file if missing.
4. Then implement ONLY the first unfinished section (or the section Anthony named).

## During a section

- Read the FULL plan plus its Build log before touching anything — earlier chats record their deviations there, and the plan outranks memory.
- Do only this section's work. Out-of-scope discoveries go into the Build log or a background task chip — never fixed inline.
- The ADHD reply rules apply: progress line every working turn.

## Finishing a section

1. Verify the section's work (proportional — use `finish-and-verify` for anything user-facing).
2. Append to the Build log: date, what shipped, any deviation from the plan, anything the next section's chat must know.
3. Commit and push (Anthony-owned projects).
4. **STOP. Do not start the next section.** Tell Anthony in one line what now works, then give him the exact prompt for the next chat in its own code block:

   ```
   Implement section <N+1> of the plan at <full path to plan file>
   ```

5. If that was the last section: say the plan is complete and run the full wrap-up instead of a handoff prompt.

## Fresh-chat entry

A prompt of the form "Implement section N of the plan at <path>" means this skill is active for the whole session — no `/steps` needed. Read the plan and Build log first, then follow the rules above.
