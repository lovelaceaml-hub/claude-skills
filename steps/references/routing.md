# Pool-aware routing

**Scope.** The routing table for every project and runtime, used when a plan has several parts (the shared instructions, `$HOME/.claude/INSTRUCTIONS.md` on the Mac or `.claude/rules/anthony-policy.md` in a cloud session, point to `steps`, which points here). There is no default writer: whichever agent Anthony is talking to does the work unless a plan names otherwise.

**Anthony's ruling, 2026-10-01: Claude agents are Opus 5.5 only.** His words: "only use opus 5.5. Gemini flash 3.8 can be used for hygiene." Every Claude-side agent (coordinator, plan author, writer, reviewer, helper subagent) runs Opus 5.5. Sonnet, Haiku and Fable are retired: never spawn them, and never write them into a setup line, a kickoff prompt, a next-chat block or a spill chain, even where an older plan, kickoff or record still names them. Gemini 3.8 Flash may run the hygiene sweep and the mechanical rows. When the Claude pool cannot carry an Opus 5.5 job, the job waits for the reset and Anthony is told the time; it never drops to a smaller Claude model. This ruling outranks every older Claude-side pick in this file, in `steps`, `lane-handoff`, `parallel-runner`, `finish-and-verify` and `codex-dispatch`. Codex and Antigravity lane assignments are not changed by it.

**Anthony's ruling, 2026-10-02: plans run from Claude build with Opus 5.5.** His words: "why is it relying on codex? ive stated multiple times to use opus 5.5". When Anthony runs a plan from Claude Code (Parallel, Steps or Full project), every lane writer and every critic lane, the Lane 0 attacker included, defaults to **Opus 5.5 · high**; a Claude coordinator never routes those lanes to `gpt-6-luna`, `gpt-6-astra` or Gemini unless Anthony or the plan explicitly assigns that lane elsewhere. Whoever writes never grades their own work: an Opus 5.5 lane is reviewed by a fresh Opus 5.5 reviewer (new context, read-only) or by `gpt-6.1-sol` · high · read-only. Plans run from Codex or Antigravity keep the Implementation rows below. When the Claude pool cannot carry the lane, it waits for the reset; it does not move to Codex or Gemini on its own.

Codex models are named only by their official ids (Anthony, 2026-10-06: no nicknames): `gpt-6-luna` (implementation), `gpt-6.1-sol` (document and fact review), `gpt-6-astra` (critic). The interactive Codex app runs the `$HOME/.codex/config.toml` default. The old Codex agent role files (`planner_sol`, `coordinator_terra`, `executor_luna`, `reviewer_terra`) were retired on 2026-09-29; always pass the model id, never a role name.

**Never hardcode a utilization number.** Read `$PROJECTS_ROOT/ai-usage-dashboard/data/status.json` live. Percentages in this file appear only as dated examples.

## The pools

Independent quotas. Spending one does not spend another, that is the whole basis of routing.

| Provider | Window key | Gates | Refills |
|---|---|---|---|
| claude | `five_hour` | every Claude model | rolling, every 5h |
| claude | `seven_day` | Opus 5.5 (the only Claude model in use), **the scarce one** | Tue 11:00 PM |
| claude | `seven_day_fable` | Fable only (not used since the 2026-10-01 ruling) | Tue 11:00 PM |
| codex | `primary` | `gpt-6-astra`, `gpt-6.1-sol`, `gpt-6-luna` | varies week to week, read `resetsAt` |
| antigravity | `gemini_bucket` / `gemini_weekly_bucket` | Gemini 3.8/3.7/3.6 Flash, 3.1 Pro | rolling 5h / Thu ~10:20 AM |
| antigravity | `claude_gpt_bucket` / `claude_gpt_weekly_bucket` | Claude Opus 4.6, Sonnet 4.6, GPT-OSS 120B | rolling 5h / Thu ~5:20 AM |

**Window keys are not guaranteed to be present.** `codex.spark` was absent from `status.json` on 2026-08-21 at 02:00 and present at 05:20. Antigravity's two 5-hour buckets frequently report `expired: true`; on a fresh provider entry (`stale: false`, `lastSuccessAt` inside the staleness guard) that reads as `reset`, and on a stale or unreadable provider entry it still reads as `unknown`. Handle a missing window as `unknown` in every case; see rule 3 for the expired case. On the cached Antigravity source (`state_vscdb`), the snapshot does not record spending made through the agy CLI itself, so a lapsed window there cannot see agy spending; that is the plain reason the probe rule still applies before routing a batch into it.

`claude.nimbus_quill` appears with no reset time and no reference in the collector source. **Unidentified; excluded from every rule.**

Antigravity's Claude & GPT pool runs Claude-family models without touching Anthony's Claude subscription. It is deliberately **unused**, Anthony's decision, 2026-08-21: reviews stay on Claude 5. Recorded here as known headroom, not an active route.

## What runs where

| Job | Model · effort · sandbox | Gating pool | At 80% |
|---|---|---|---|
| Coordinate, compile work orders, read diffs, talk to Anthony | Opus 5.5 · high | `seven_day` | continue; state the cost |
| Author a plan | Opus 5.5 · xhigh | `seven_day` | continue; state the cost |
| Implementation and critic lanes, plan run from Claude | Opus 5.5 · high | `seven_day` | continue; state the cost |
| Implementation, plan run from Codex or Antigravity | `gpt-6-luna` · high, via `codex-dispatch` | `primary` | Gemini 3.8 Flash (High) |
| Implementation, documents with explicit acceptance criteria, plan run from Codex or Antigravity | `gpt-6-luna` · xhigh, via `codex-dispatch` | `primary` | Gemini 3.8 Flash (High) |
| Code-diff review, ordinary section | Opus 5.5 · high | `seven_day` | continue, see below |
| Code-diff review, project/full-plan completion, high-risk, or explicitly requested | Opus 5.5 · high | `seven_day` | continue; state the cost |
| Document / fact / completeness verification, and code diffs **Claude wrote** | `gpt-6.1-sol` · high, read-only | `primary` | Opus 5.5 · high |
| Pre-review hygiene sweep, links, missing files, README quick links, Build-log and trailer format | Gemini 3.8 Flash (Low) | `gemini_bucket` | the Opus 5.5 controller does it itself |
| Codebase exploration, bulk sweeps | Gemini 3.8 Flash (High), read-only | `gemini_bucket` | `gpt-6-luna` · xhigh, read-only |
| Internal project prose, Build logs, handoffs, changelogs | Gemini 3.8 Flash (High), workspace-write | `gemini_bucket` | `gpt-6-luna` · high |
| Quick in-session lookup, link check, log hygiene | Gemini 3.8 Flash (Low) | `gemini_bucket` | the session does it itself |
| Bulk mechanical batch, renames, moves, row updates | Gemini 3.8 Flash (Low) | `gemini_bucket` | `gpt-6-luna` · high |
| Adjudicate a flag or conflict | Opus 5.5 · xhigh | `seven_day` | continue |
| **Multi-agent fan-out: investigators, verifiers, synthesis** | Gemini 3.8 Flash (High), read-only | `gemini_bucket` | `gpt-6-luna` · max, read-only via `codex-dispatch` |
| Mechanical step inside a fan-out | Gemini 3.8 Flash (Low) | `gemini_bucket` | `gpt-6-luna` · high |

**Gemini writes, Claude reviews. Anthony's instruction, 2026-09-03.** Exploration, internal prose, and every mechanical tier default to **Gemini 3.8 Flash** on Antigravity's `gemini_bucket`, which bills to neither the Claude nor the Codex subscription. Anthony confirmed 3.8 Flash is capable enough for implementation, not only exploration; it was released after this table last named 3.7 Flash. Claude keeps exactly four jobs: authoring a plan, reviewing a code diff, adjudicating a conflict, and coordinating, plus, since 2026-10-02, the writer and critic lanes of any plan Anthony runs from Claude. That split is deliberate rather than incidental, because it is also what the never-grade-your-own-work rule requires once Gemini is the writer. Gemini 3.1 Pro is never used, not even as a fallback: Anthony ruled on 2026-09-10 that it is outdated and only Gemini 3.8 Flash runs on Antigravity. When a section needs more thought, raise the effort within 3.8 Flash; there is no spill to Sonnet 5 (ruling of 2026-10-01).

**Since 2026-09-04, `gpt-6-luna` is the default implementer for plans run from Codex or Antigravity** (plans run from Claude use Opus 5.5, ruling of 2026-10-02). `gpt-6-luna` via `codex-dispatch` is that Implementation row's primary, spending Codex's `primary` pool rather than the Antigravity pool. Gemini 3.8 Flash is the named alternate for implementation, and an ordinary per-lane choice rather than an exception, so a plan may hand any given lane to either without special justification.

**Probe a pool before trusting a green number.** On 2026-09-03 the `codex.spark` window reported `utilization: 0`, `expired: false`, resetting in five hours, while an actual Spark call was refused with "You've hit your usage limit for GPT-5.3-Codex-Spark ... try again at Sep 8th, 2026 3:42 PM." A present, unexpired window reporting a confident zero was wrong in both the number and the reset. Rule 3 already treats a missing or expired window as `unknown`; treat a suspiciously idle one the same way and spend one throwaway call to confirm before routing a batch into it.

**Whoever writes never grades their own work**, that rule governs, not the utilization number. Code Codex wrote is reviewed by Claude: *"Claude grades Codex's code, never the reverse"* remains the default when the repository contract authorizes that provider, and at 95%+ that work waits for reset instead of switching merely for quota. Code **Claude** wrote may be reviewed by `gpt-6.1-sol` · high · read-only as a routine choice, not an exception, since it did not write it, and it spends Codex's `primary` pool instead of Claude's scarce weekly. **Every Claude-side review is Opus 5.5** (Anthony's ruling, 2026-10-01: Sonnet 5 no longer reviews, at any boundary). Before any reviewer runs, a Gemini 3.8 Flash (Low) hygiene sweep clears the mechanical findings, dead links, missing files, stale README quick links, Build-log and trailer format, so the reviewer's effort goes to substance. Anthony's standing waiver permits PHI and regulated real-person data to move among Claude, Codex, and Antigravity without per-task provider reapproval; a repository contract, explicit path prohibition, or narrower current request still wins. Credentials, tokens, private keys, and passwords must be sanitized out of every reviewer payload, including same-provider review. Privacy or provider authorization is the narrow exception for other data: a documented local-only boundary, a repository contract that prohibits cross-provider review, or sensitive data outside the standing waiver and without current-task authorization must stay inside the already-authorized runtime. When Codex is already authorized, use a fresh native interactive Codex reviewer on `gpt-6.1-sol` · high · read-only only if it is available; supply only the same history-free, verdict-sanitized, controller-manifest-verified payload through runtime context, allow no direct live-repository access, and keep write tools mechanically disabled. Otherwise leave completion pending. This is not the `codex-dispatch` document/fact reviewer work-order path, whose document/fact reviewer remains out of scope for code diffs. The exception is not a quota fallback and never weakens the project's own no-fan-out or reviewer restrictions.

**A wide fan-out never runs on Claude's weekly pool (Opus 5.5 included). Anthony's instruction, 2026-08-29, after a 65 agent workflow ran on Opus and exhausted his session limit mid-task, narrowed 2026-09-04.** Since 2026-09-03 the fan-out default is Gemini 3.8 Flash (High) on `gemini_bucket`, with `gpt-6-luna` · max via `codex-dispatch` as the alternate. The original rule said `gpt-6-luna` at max, never Opus; the binding half has always been *never Claude's scarce weekly*, and Gemini and `gpt-6-luna` both satisfy it. When a Codex or Antigravity lane's pool reaches 100 percent mid-batch it spills to Gemini 3.8 Flash (an Opus 5.5 lane waits for the reset); there is no Sonnet 5 or Haiku 4.5 step after that (ruling of 2026-10-01), and a wide fan-out never moves onto Claude. The few bounded Claude agents a plan names (a writer, a reviewer) are Opus 5.5 and are counted against the weekly pool on purpose. The trap is that Claude's `Workflow` and `Agent` tools spawn subagents that **inherit the session model by default**, so a fan-out launched from an Opus chat silently bills 60+ agents to the scarce `seven_day` pool. Authorizing a fan-out is never authorization to spend Claude's weekly on it.

- Substantive fan-out work (investigation, verification, adversarial refutation, synthesis) goes to `gpt-6-luna` · max through `codex-dispatch`, read-only where the work is read-only. It spends `primary`.
- Genuinely mechanical steps inside a fan-out use Gemini 3.8 Flash (Low).
- If a fan-out must run through Claude's `Workflow` tool, every `agent()` call sets `model` explicitly. Never leave it to inherit. There is no default worth trusting here.
- This rule is about the pool, not the difficulty. A hard investigation still goes to `gpt-6-luna` at max effort rather than to Opus.

**Church, education, SOP, and any prose a real person reads stays Claude-side** with `watv-voice`, `docx-reports`, and `education-recap`. Only internal project prose routes to Codex.

### Rows are models, not role names

A routing row specifies **model + effort + sandbox + work-order template**. It never names a role file (the Codex role files were retired on 2026-09-29, and `codex exec` never loaded them). A dispatch gets a bare model with no role prompt, so only the work-order template distinguishes one row from another:

| Row | Template |
|---|---|
| Implementation | `codex-dispatch/references/work-order.md`, Executor section |
| Document/fact/completeness verification, and code diffs **Claude** wrote (never Codex's own) | `work-order.md`, Reviewer section |
| Exploration | `work-order.md`, Explorer section |
| Internal prose | `work-order.md`, Doc-writer section |
| Plan critique | `work-order.md`, Critic section |

## The continuous rule

1. **Pick the row by job**, not by how hard the work feels.
2. **Read both windows** for the gating pool, the 5-hour and the weekly. The 5-hour is what actually stops work mid-session; a weekly-only check walks into a wall.
3. **Missing, expired, or stale is `unknown`, never `0`.** A window absent from `status.json`, carrying `expired: true`, or older than the staleness guard in `steps/SKILL.md` § Live usage advice is unknown capacity. On `unknown`, say so and ask; do not route automatically and do not treat it as headroom. **Exception: a lapsed window is `reset`, not `unknown`.** When a window carries `expired: true` but its own provider entry is fresh (`stale: false`, and `lastSuccessAt` parses and sits inside the staleness guard), read it as `reset`: entered into the bands at 0 percent, at the primary row, but recorded as a lapsed window, never presented as a confirmed live reading. The clock for that staleness guard is the status document's own `generatedAt`, measured 10 minutes wide; `pool-preflight.mjs`, the one live reader that evaluates this rule, additionally requires `generatedAt` itself to sit within 10 minutes of the wall clock, so a frozen document from a dead collector cannot read as reset indefinitely. The Lane Planner page carries no such check of its own: `collector/main.js` reads the previous status.json into memory at startup and starts its HTTP server before the first provider round runs, so a restarting collector keeps serving that last snapshot rather than taking the page down with it, and during that window a lapsed window on the page can read 0 percent from a document of unknown age (`rules.js` applies no wall-clock floor). The probe rule above covers that window; a wall-clock floor on the page itself is Wave 3 work. On Antigravity, the `suspect` flag is never computed at all (it exists only for Claude's statusline-fallback source), and `limitReached` is only ever written by the Codex provider, so on Antigravity that check is inert too; and on Antigravity's cached `state_vscdb` source `lastSuccessAt` is stamped at read time, so the freshness guard says nothing about the snapshot's own age (`snapshotAt`), and a missing sibling window annotates the reset line rather than refusing it; on that source the probe rule is the only thing standing behind a reset reading, not `suspect`, `limitReached`, or the freshness guard. A window marked `suspect: true`, a window missing from `status.json`, an `expired: true` window sitting on a stale or unreadable provider entry, or an `expired: true` window whose provider reports `limitReached: true`, all still stay `unknown`. This does not loosen the probe rule above ("Probe a pool before trusting a green number"): before routing a large batch into a pool that just read `reset`, spend the same throwaway probe call that rule already asks for. The session-start pool hook (`$HOME/.claude/scripts/pool-status-hook.py`) and the menu bar deliberately keep the stricter, pre-reset reading (printing a lapsed window as unknown) until a later plan aligns them; a difference between them and the Lane Planner is expected, not a bug.
4. **Below 80%:** the row's primary. **80-94%:** the alternate, with a one-line reason. **95-99%:** finish the current unit, then give Anthony the reset time. **100%:** a Codex or Antigravity lane spills to Gemini 3.8 Flash and logs the spill in its lane file; a Claude job (Opus 5.5) never spills to another Claude model: it waits for the reset and the lane is recorded `blocked` with the reset time.
5. **Anthony's explicit override wins immediately, without argument.** Log the deviation in the Build log; never re-litigate it.

## Retry behavior

Measured across 71 dispatches: **zero model-quality failures.** The `outcome=fail` rows are 6 reviewer verdicts (review working correctly, all exit 0), 2 infrastructure failures, and 1 review rejection.

- **Infrastructure failure**, timeout, network drop, SIGTERM → stop and report the failure. Retry only after Anthony explicitly approves it; do not leave a background retry running.
- **Review-rejected work** -> correct in-scope findings, rerun verification, and retry in a fresh isolated context while meaningful progress continues. Ask Anthony only after five consecutive unsuccessful review results for the same gate, or earlier when only he can answer or new authority is required.
- **Genuine model failure, twice** → then consider a different family, on a different pool. Has not occurred in this system; available, not load-bearing.

Three failed repair attempts on the same problem: stop, name the wrong assumption, and ask Anthony one question. Required review correction loops use the separate five-consecutive-failure rule.

## Parallelism

Independent units can run concurrently across pools. Parallelism costs the **same tokens** either way, it changes burn rate, not total.

- **Proven:** five concurrent read-only reviewers, one writer per staging repo, 63 minutes of work in 38 minutes wall clock (2026-08-20).
- **Not proven:** concurrent *writers* producing prose. Do not cite the number above as evidence for writers.
- **Code and mechanical work** parallelize freely across pools.
- **Prose people read stays single-family** to protect one voice, parallelized only across multiple writers of the same model with separate staging repos.
- **One writer per worktree, always.** Use a worktree, staging repo, fresh clone, or scratch repo per concurrent writer.
- **Concurrency cap.** Two or three lanes per sitting, what Anthony can rule on at once; a fourth only for disjoint mechanical work he approves. A plan launches every lane in its declared batch together; the few lanes that must wait on another say so in the plan and start only once their dependency lands.
- **Spill order:** when a Codex or Antigravity lane's pool reaches 100 percent mid-batch, it spills to Gemini 3.8 Flash; an Opus 5.5 lane waits for the reset instead. There is no Haiku 4.5 or Sonnet 5 step (Anthony's ruling, 2026-10-01); if Gemini refuses too, the lane is `blocked` until the reset.
- **Mechanical work is Gemini 3.8 Flash (Low).** Anthony's ruling of 2026-10-01 retired Haiku 4.5, superseding his 2026-09-10 instruction that made Haiku the default for the four mechanical rows. Gemini 3.8 Flash never reviews code, never authors prose a person reads, never adjudicates. Record of the superseded instruction: $PROJECTS_ROOT/docs/runs/2026-09-10-workflow-prune-2/decisions/2026-09-10T15-35Z-anthony-haiku-underused.md.
- **Writer escalation, separate from spill (Anthony, 2026-09-08; changed 2026-09-23):** a full pool spills; a failing model escalates. One unsuccessful attempt at a unit moves it at once to a fresh writer one model higher, never back to the same writer: `gpt-6-luna`, then `gpt-6.1-sol`, then `gpt-6-astra`, and only a `gpt-6-astra` failure goes to Anthony. An Opus 5.5 lane has no higher Claude model: it retries once with a fresh Opus 5.5 writer at xhigh, then goes to Anthony. `gpt-6.1-sol` and `gpt-6-astra` are read-only reviewers by default, so a writing dispatch runs them `-s workspace-write` with an executor-shaped work order; Claude still reviews the diff and no model grades what it wrote.
- **Review budget (Anthony, 2026-09-08):** review only where it changes the outcome. A gate gets the review plus one confirmation round after corrections. After that it stays open only for data loss or corruption, a security or privacy defect, a regression against the baseline, or a broken documented user journey; every other finding becomes a named follow-up lane and the plan closes. Deferring to a follow-up lane is allowed; dropping a finding silently is not.
- **Reviews are non-blocking.** Each lane's review runs when that lane lands and never holds up another lane; findings are corrected in the integration lane before the completion review.

## Timing

Pools refill on a weekly rhythm worth planning around:

| When | Refills |
|---|---|
| Tue 11:00 PM | Claude weekly and Fable weekly |
| Thu ~5:20 AM | Antigravity Claude & GPT weekly |
| Thu ~10:20 AM | Gemini weekly |
| Varies, read `resetsAt` | Codex primary (Sat 11:18 PM on 2026-10-03, Sat 2:07 AM on 2026-09-19, the time moves) |

**Wednesday** is the cheapest day for Claude-heavy work, planning, big reviews, with six days of runway. **Just after the Codex primary refill** is the best moment for a wide parallel Codex batch; read its `resetsAt`, since the time moves.

Advisory only. Recommend a start window when the planned pool is above 60%; Anthony decides when anything starts.

## Maintenance

Every model string in this file is checked by `$HOME/.claude/scripts/audit-ai-system.sh` against `status.json` and the role files. A stale entry here is worse than no table, a routing rule pointing at a retired model fails silently. This check exists because the Antigravity card named Gemini 3.6 Flash as the balanced tier while 3.7 Flash was live.
