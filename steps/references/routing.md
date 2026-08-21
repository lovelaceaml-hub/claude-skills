# Pool-aware routing

The routing table for every project and every runtime. `steps/SKILL.md` points here; this file is the authority on which job runs where.

**Never hardcode a utilization number.** Read `/Users/anthony/Projects/ai-usage-dashboard/data/status.json` live. Percentages in this file appear only as dated examples.

## The pools

Independent quotas. Spending one does not spend another — that is the whole basis of routing.

| Provider | Window key | Gates | Refills |
|---|---|---|---|
| claude | `five_hour` | every Claude model | rolling, every 5h |
| claude | `seven_day` | Opus 5, Sonnet 5, Haiku 4.5 — **the scarce one** | Tue 11:00 PM |
| claude | `seven_day_fable` | Fable 5 only | Tue 11:00 PM |
| codex | `primary` | Sol, Terra, Luna | Thu 3:50 PM |
| codex | `spark` | Spark only | Fri ~4:20 AM |
| antigravity | `gemini_bucket` / `gemini_weekly_bucket` | Gemini 3.7/3.6/3.5 Flash, 3.1 Pro | rolling 5h / Thu ~10:20 AM |
| antigravity | `claude_gpt_bucket` / `claude_gpt_weekly_bucket` | Claude Opus 4.6, Sonnet 4.6, GPT-OSS 120B | rolling 5h / Thu ~5:20 AM |

**Window keys are not guaranteed to be present.** `codex.spark` was absent from `status.json` on 2026-08-21 at 02:00 and present at 05:20. Antigravity's two 5-hour buckets frequently report `expired: true`. Handle absence and expiry as `unknown` — see rule 3.

`claude.nimbus_quill` appears with no reset time and no reference in the collector source. **Unidentified; excluded from every rule.**

Antigravity's Claude & GPT pool runs Claude-family models without touching Anthony's Claude subscription. It is deliberately **unused** — Anthony's decision, 2026-08-21: reviews stay on Claude 5. Recorded here as known headroom, not an active route.

## What runs where

| Job | Model · effort · sandbox | Gating pool | At 80% |
|---|---|---|---|
| Coordinate, compile work orders, read diffs, talk to Anthony | Fable 5 | `seven_day_fable` | continue — own pool |
| Author a plan | Opus 5 · xhigh | `seven_day` | continue; state the cost |
| Implementation | `gpt-5.6-luna` · max, workspace-write | `primary` | Gemini 3.1 Pro (High) |
| Implementation — documents, explicit acceptance criteria | `gpt-5.6-luna` · xhigh, workspace-write | `primary` | Gemini 3.1 Pro (High) |
| Code-diff review | Opus 5 / Sonnet 5 | `seven_day` | continue — see below |
| Document / fact / completeness verification | `gpt-5.6-terra` · high, read-only | `primary` | Haiku 4.5 |
| Codebase exploration, bulk sweeps | `gpt-5.6-luna` · xhigh, read-only | `primary` | Gemini 3.7 Flash (High) |
| Internal project prose — Build logs, handoffs, changelogs | `gpt-5.6-luna` · high, workspace-write | `primary` | Sonnet 5 |
| Quick in-session lookup, link check, log hygiene | Haiku 4.5 | `seven_day` | Spark |
| Bulk mechanical batch — renames, moves, row updates | Spark | `spark` | Haiku 4.5 |
| Adjudicate a flag or conflict | Opus 5 · xhigh | `seven_day` | continue |

**Code-diff review never leaves Claude**, whatever the utilization says. *"Claude grades Codex's code, never the reverse"* — orchestrator plan decision 4. At 95%+ the section waits for the reset instead of switching reviewer.

**Church, education, SOP, and any prose a real person reads stays Claude-side** with `watv-voice`, `docx-reports`, and `education-recap`. Only internal project prose routes to Codex.

### Rows are models, not role names

A routing row specifies **model + effort + sandbox + work-order template**. It never names a `~/.codex/agents/*.toml` role.

Role files are an interactive-app feature. `codex exec -m gpt-5.6-luna` does **not** load `executor_luna.toml` — see `codex-dispatch/SKILL.md`. A dispatch that names "the explorer role" gets a bare Luna with no role prompt at all. `explorer.toml`, `doc-writer.toml`, and `executor_luna.toml` all pin the same model, so on the dispatch path only the work-order template distinguishes them:

| Row | Template |
|---|---|
| Implementation | `codex-dispatch/references/work-order-luna.md` |
| Verification | `work-order-terra.md` |
| Exploration | `work-order-explorer.md` |
| Internal prose | `work-order-doc-writer.md` |
| Plan critique | `work-order-sol.md` |

## The continuous rule

1. **Pick the row by job**, not by how hard the work feels.
2. **Read both windows** for the gating pool — the 5-hour and the weekly. The 5-hour is what actually stops work mid-session; a weekly-only check walks into a wall.
3. **Missing, expired, or stale is `unknown` — never `0`.** A window absent from `status.json`, carrying `expired: true`, or older than the staleness guard in `steps/SKILL.md` § Live usage advice is unknown capacity. On `unknown`, say so and ask; do not route automatically and do not treat it as headroom.
4. **Below 80%:** the row's primary. **80–94%:** the alternate, with a one-line reason. **95–99%:** finish the current unit, then give Anthony the reset time. **100%:** do not start on that provider.
5. **Anthony's explicit override wins immediately, without argument.** Log the deviation in the Build log; never re-litigate it.

## Retry behavior

Measured across 71 dispatches: **zero model-quality failures.** The `outcome=fail` rows are 6 reviewer verdicts (review working correctly, all exit 0), 2 infrastructure failures, and 1 review rejection.

- **Infrastructure failure** — timeout, network drop, SIGTERM → **retry the same model at the same effort.** The model did nothing wrong. Switching families here is superstition.
- **Review-rejected work** → **resume with a sharpened work order** that enumerates what was missed. This is what actually fixed the Step 10 clause-family omissions.
- **Genuine model failure, twice** → then consider a different family, on a different pool. Has not occurred in this system; available, not load-bearing.

The shared policy's three-strikes stop still applies: at the third failure, stop, name the wrong assumption, ask Anthony one question.

## Parallelism

Independent units can run concurrently across pools. Parallelism costs the **same tokens** either way — it changes burn rate, not total.

- **Proven:** five concurrent read-only reviewers, one writer per staging repo — 63 minutes of work in 38 minutes wall clock (2026-08-20).
- **Not proven:** concurrent *writers* producing prose. Do not cite the number above as evidence for writers.
- **Code and mechanical work** parallelize freely across pools.
- **Prose people read stays single-family** to protect one voice, parallelized only across multiple writers of the same model with separate staging repos.
- **One writer per repo, always.** Use a staging repo, fresh clone, or scratch repo per concurrent writer.

## Timing

Pools refill on a weekly rhythm worth planning around:

| When | Refills |
|---|---|
| Tue 11:00 PM | Claude weekly and Fable weekly |
| Thu ~5:20 AM | Antigravity Claude & GPT weekly |
| Thu ~10:20 AM | Gemini weekly |
| Thu 3:50 PM | Codex primary |
| Fri ~4:20 AM | Codex Spark |

**Wednesday** is the cheapest day for Claude-heavy work — planning, big reviews — with six days of runway. **Thursday evening** is the best moment for a wide parallel Codex batch, with primary just refilled and Gemini refilled that morning.

Advisory only. Recommend a start window when the planned pool is above 60%; Anthony decides when anything starts.

## Maintenance

Every model string in this file is checked by `~/.claude/scripts/audit-ai-system.sh` against `status.json` and the role files. A stale entry here is worse than no table — a routing rule pointing at a retired model fails silently. This check exists because the Antigravity card named Gemini 3.6 Flash as the balanced tier while 3.7 Flash was live.
