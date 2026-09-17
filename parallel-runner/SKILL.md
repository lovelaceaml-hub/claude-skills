---
name: parallel-runner
description: >-
  Run a multi-lane plan: worktree per writer, record tree, lane states,
  landing and completion reviews, integration and cleanup. Use when a plan
  declares two or more lanes or when coordinating subagents.
---

**Scope note.** This file's procedure (worktrees, dispatch mechanics, review and verification steps) applies to every project. Its specific model picks, pool assignments, lane caps, spill order, and reviewer-by-completion-boundary defaults are the legacy-workflow policy (`core.md` line 8, `skills/ai-os/SKILL.md` lines 12 to 14). AI_Project_Operating_System itself, new work with no project folder, and any project adopted onto the AI Project Operating System use `core.md`'s routing and decision 0005's speed profile for those instead; where a number or model pick here differs, decision 0005 wins.

# Parallel mode reference

The worktree recipe, the integration lane checklist, the record tree layout,
the reviewer contract, and the lane vocabulary that `steps/SKILL.md` and
`lane-handoff/SKILL.md` point to whenever a plan runs in Parallel mode. This
file's body is what used to live at `steps/references/parallel.md` (moved
here whole, workflow prune, Lane 3, 2026-09-10). See `steps/SKILL.md` for
the planning gate and model/effort rubric, and `lane-handoff/SKILL.md` for
the kickoff prompts and execution envelope this skill's worktrees and
record tree hold.

## The worktree recipe

Every concurrent writer gets its own worktree so no two lanes touch the same files at once.

For a bare project (no Claude session working directory inside the target
repo), the coordinator creates the worktree with git directly:

```bash
git worktree add /Users/anthony/.claude/worktrees/<plan-id>/<lane-id> \
  -b lane/<plan-id>/<lane-id> <baseline commit>
```

This is exactly what this run used: baselines `eeeb9170d8801a55c42c5de6240f7bbb5bc576fe`
(claude-config) and `e1a33ad204189f10cbda4f3465a63a7cc528a5e7` (claude-skills), with worktrees
created under `/Users/anthony/.claude/worktrees/2026-09-04-speed-first-parallel/` for lanes
L1 through L4.

For Claude helpers, the Agent tool's `isolation: "worktree"` option does the same thing
automatically, but only when the launching session's own working directory is inside the
target repository. When it is not (for example, a coordinator session with no project
folder set), fall back to the git recipe above and pass the resulting absolute worktree
path to the helper as its working directory.

## Integration lane checklist

The integration lane runs last, after every other lane in the batch has landed (or is
recorded as blocked with a stated reason). It owns:

1. **Merge order.** Merge each lane worktree back to the target branch one at a time, in
   an order that respects `depends_on`. Because lanes own disjoint absolute paths, expect
   no conflicts; if one appears anyway, the owning lane's rules from its own work order win,
   never the integration lane's own judgment.
2. **Conflict ownership.** A conflict inside a lane's owned files is resolved using that
   lane's declared setup line and acceptance criteria, not a fresh decision made at
   integration time. A conflict that spans two lanes' owned files is a planning gap, and
   goes to Anthony as a question rather than being resolved silently.
3. **Deploy.** Run the deploy steps the plan names right after merge, independent of the
   completion review, per shared policy rules 1 and 5: production is the first ship
   target and review runs after. The one exception is a deploy that would delete or
   overwrite another app's live resources; that confirms with Anthony first, per the
   policy's boundaries paragraph. The completion review runs after the deploy, and any
   corrections it finds ship as follow up lanes.
4. **Board republish.** Regenerate and republish the lane board artifact from the record
   tree so it reflects every lane's final state.
5. **Record files.** Confirm every lane's file under `lanes/` carries a final `state`, a
   filled `## Result` section, and an `updated` timestamp; append the integration lane's own
   ruling on any Lane 0 (or other read-only attacker) findings into `decisions/`.
   **Every agent run gets a ledger row, not only codex-dispatch runs** (Anthony,
   2026-09-10). After each Agent-tool subagent finishes (a Sonnet or Opus reviewer, a
   Sonnet writer, a critic), the coordinator runs
   `/Users/anthony/.claude/skills/codex-dispatch/scripts/ledger-from-transcript.py --latest`
   with `project=`, `section=<plan-id>/<lane-id>`, `role=`, and `outcome=`; it reads the
   subagent's transcript for model, tokens, and duration, so nothing depends on the
   subagent's own report. Antigravity lanes have no transcript here: record them with
   `ledger-append.sh` directly, token columns empty. Until this was done the ledger held
   23 rows for about 46 Wave 3 runs and could not say whether lanes save time or tokens.
6. **Cleanup.** Remove each merged lane's worktree (`git worktree remove <path>`) and its
   branch once the merge and push are confirmed, unless Anthony asked to keep one for
   further inspection.

## Record tree layout

Every plan run keeps a record tree at `docs/runs/<plan-id>/` (or
`~/Projects/docs/runs/<plan-id>/` for a cross-project plan):

```
docs/runs/<plan-id>/
  INDEX.md
  lanes/
    L0.md
    L1.md
    ...
  research/
  decisions/
  logs/
  board/
```

- `INDEX.md`: the plan file link, the baseline table, the lane table, and the artifact
  links (rule diagram, lane board).
- `lanes/`: one file per lane, front matter plus a work order, a result, and a review
  section.
- `research/`: attacker output and critique briefs.
- `decisions/`: the decisions log and integration rulings.
- `logs/`: one file per coordinator event.
- `board/`: the rule diagram page and the generated lane board.

Two scripts build and render this tree. `bash /Users/anthony/.claude/scripts/new-run-tree.sh <project-docs-dir> <plan-id> <absolute plan path>` creates the folders and the `INDEX.md` seed; it reads the plan file's `### Lane N:`, Section, Step, and Phase headers to list every unit. `node /Users/anthony/.claude/scripts/lane-board.mjs <run-tree-dir> <out.html>` renders the board fragment the coordinator publishes with the Artifact tool; `node /Users/anthony/.claude/scripts/lane-board.mjs --check` self-tests the generator against its fixture.

Two more scripts carry out the coordinator's ongoing duties over that same tree. `node /Users/anthony/.claude/scripts/lane-record.mjs <run-tree> set <lane-id> key=value [key=value ...]` rewrites a lane's named front matter keys, bumps `updated`, and mirrors the same keys into the `INDEX.md` table row and comment line; `... log <lane-id> "<title>" [--body-file <path>]` appends a `logs/<UTC stamp>-<lane-id>-<slug>.md` entry; `... board [<out.html>]` runs `lane-board.mjs` and prints the output path. `node /Users/anthony/.claude/scripts/compile-lane-orders.mjs <plan-path> <run-tree>` splits the plan by its heading structure and writes each lane's `orders/L<N>.md` work order. An order is refreshed only while its own literal first line is still the generator's marker line; once that line is gone (a hand edit removed it on purpose, to protect the file), the order is left completely untouched on the next compile, and `--force` overwrites it regardless. Both scripts have `--check` self-tests against fixtures under `/Users/anthony/.claude/scripts/fixtures/`.

The hard rules and completion output shape that every work order restates live in one place, `references/helper-preamble.md`, rather than being copied by hand into each order. Its canonical, full-text home is now `/Users/anthony/.claude/skills/parallel-runner/references/helper-preamble.md`; `compile-lane-orders.mjs` reads and embeds that file's text into the preamble of every `orders/L<N>.md` it writes whenever the file exists, a wave 2 change. The script's own hardcoded path is still the old `steps/references/helper-preamble.md`, out of this lane's scope to change, so that old path now holds a one-line pointer to the new location rather than the full text, until integration updates the script to read the new path directly. The Lane Planner generator is a browser module and cannot read files at all, so it carries the same text as an exported constant instead, kept in sync with this file by hand.

The same tree serves Steps and Full project runs too, not only Parallel ones: a Steps or
Full project run uses its plan's section id as the lane id, so its files land at, for
example, `lanes/SA2.md` for Section A2, `lanes/STA2.md` for Step A2, or `lanes/PA.md` for
Phase A, matching what `new-run-tree.sh` actually produces.

Each lane file's front matter carries these fields, matching
`docs/runs/2026-09-04-speed-first-parallel/lanes/L1.md`:

```yaml
---
lane: L2
title: Steps skill and routing table
state: running
model: sonnet-5
runner: coordinator
worktree: /Users/anthony/.claude/worktrees/2026-09-04-speed-first-parallel/L2
review: fable then opus-5 at L6
depends_on: none
updated: 2026-09-05T02:35Z
---
```

## Lane file authority

The YAML front matter in `lanes/<id>.md` is the single source of truth for a lane's
state. The machine-readable HTML comment blocks in `INDEX.md` are a mirror, kept
accurate only by whichever chat owns `INDEX.md` itself, not a second source of truth for
humans reading the run at a glance. A value that contains spaces may be double quoted
(for example `review: "fable then opus-5 at L6"`).

`INDEX.md` is written only by the coordinator chat under the coordinator runner, or by
the integration chat under the fresh-chats runner; no other chat edits it, so two chats
never race on the same file. Ownership below `INDEX.md` follows the lane split: each lane
owns only its own `lanes/<id>.md` file and its own entries under `logs/`, one new file
per event named by timestamp and lane id, so no two chats ever write the same log file
either. A lane that produces files elsewhere in the run tree, such as a rule diagram or a
generated board, owns a named subfolder for that output (for example `board/`) rather
than writing loose files at the tree's root.

## Lane state vocabulary

A lane's `state` field is always one of:

`planned`, `running`, `landed`, `reviewed`, `merged`, `deployed`, `blocked`.

`blocked` names a lane waiting on a dependency or on an answer from Anthony; record the
reason in the lane file so the board can show it.

### The blocked state

A blocked lane records both the blocker and the open question in its own lane file. A
blocked lane does not stop any independent lane, that is, one that does not depend on it,
from continuing. It is listed under "What I need from you" in the closing block so
Anthony sees it without hunting for it. The integration lane never runs while any lane it
depends on is still blocked.

## The machine-readable lane block

Every `INDEX.md` also carries one HTML comment per lane, in exactly this shape, so a
generator can parse lane state without reading every front matter block:

```
<!-- lane: L2 state: reviewed model: sonnet-5 worktree: /abs/path review: opus-5 updated: 2026-09-04T18:20Z -->
```

Keep the field order and spacing identical across lanes; a generator that reads this
format does so with a fixed pattern, not free text parsing.

## Spill rule

When a lane's pool reaches 100 percent mid-batch, it spills to Gemini 3.8 Flash first.
If Gemini also refuses, a mechanical job (the four Haiku rows in `steps/references/routing.md`)
spills to Haiku 4.5 · low; anything else spills to Sonnet 5, run as a Claude helper subagent in the
same worktree. Only if Sonnet 5 also refuses is the lane recorded `blocked`, with the
reset time named in its own lane file. It never spills to Opus 5 or Fable at any step of
this chain, because those are reserved for plan authoring, review, and adjudication. Log
every step of the chain in the lane's own file and in `logs/`, and keep the rest of the
batch moving rather than stalling on the reset.

A plan may name a different writer for each lane (Anthony's decision C3); the spill order
above applies whenever that lane's chosen pool refuses, whatever the lane's normal model
was. This run used Sonnet 5 helpers for every writing lane, by Anthony's decision F, while
Codex `primary` sat at 100 percent, so no lane in it needed to spill.

### Spill triggers

Two triggers cause a spill, and both are defined so a lane never guesses:

1. **Preflight.** Immediately before launching each lane, the coordinator reads
   `/Users/anthony/Projects/ai-usage-dashboard/data/status.json` and routes that lane by
   the continuous rule in `steps/references/routing.md`. Unknown is not headroom, and it is not
   a spill trigger either: on `unknown`, the coordinator says so and asks Anthony before
   launching that lane, rather than routing automatically.
2. **Mid-run.** A dispatch that exits non zero, where its last message or its events file
   names a usage limit, is a spill trigger for that one lane only. It never spills a lane
   that has not actually hit the limit just because another lane did.

The coordinator decides each spill and records it in the lane's own file; a dispatched
child never decides this for itself. The full chain is Gemini 3.8 Flash, then Sonnet 5,
then `blocked`, exactly as stated in the Spill rule above; the closing block gives
Anthony the reset time once a lane actually reaches `blocked`, rather than guessing at a
further fallback.

## Runner choice

Every Parallel-mode plan states one plan-level `Runner: coordinator | fresh-chats` line:

- **coordinator**: one chat launches every lane in the background, reads each lane's
  result when it lands, and runs the integration lane itself at the end.
- **fresh-chats**: Anthony opens one fresh chat per lane himself, using each lane's own
  kickoff prompt, and a final fresh chat runs the integration lane once every other lane's
  record file shows `landed` or later.

In fresh-chats mode there is no single coordinator chat. Each lane's own chat still owns
its own lane's events: it writes its own `lanes/<id>.md` file and its own entries under
`logs/`, one new file per event named by timestamp and lane id, and it never edits
`INDEX.md` itself. A board republish in fresh-chats mode is done either by the
integration chat, or by a lane chat that generates the board straight from the record
tree without touching `INDEX.md`. The integration chat alone owns the final `INDEX.md`
state and the final board republish once every dependency has landed.

Both runners keep one writer per worktree and an integration lane that always runs last.

## Bootstrap fallback

A chat that receives the Parallel trigger phrase before this file, or the rest of this
skill's Parallel mode text, has propagated to it yet should not stall. Read the plan's
Lanes section directly and treat the run as Full project mode with its independent
lanes executed concurrently: launch every lane that has no unmet dependency, keep one
writer per worktree, and still run the integration lane last.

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
