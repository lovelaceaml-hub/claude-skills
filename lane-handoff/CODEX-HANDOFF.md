# Steps mode: handoff to Codex

**You already have this skill.** `/Users/anthony/.claude/skills/steps` is symlinked into `/Users/anthony/.agents/skills/steps`, and `/Users/anthony/.claude/skills/lane-handoff` into `/Users/anthony/.agents/skills/lane-handoff`, your global skill directory, so Codex loads the same `SKILL.md` files as Claude and Antigravity. Nothing to install.

What this document is: the mandatory post-planning handoff contract, your half of the runtime mapping, and how to confirm you're wired correctly.

## What changed

After every completed planning session, the skill now requires Anthony to choose one implementation mode before any work starts:

- **Parallel:** every independent lane the plan declares, launched together from one kickoff.
- **Steps:** one section per fresh chat.
- **Full project:** the entire approved plan in one fresh chat.

The planning chat must stop after asking this question. `steps/SKILL.md` is the canonical wording; quoted here once, exactly:

> Do you want to implement this as **Parallel** (all independent lanes at once from one kickoff), **Steps** (one section per fresh chat), or **Full project** (all sections in one fresh chat)?

When Anthony picks Parallel, the kickoff prompt is `Run the <Project Name> plan in parallel at <full path to plan file>`.

The skill now tells Anthony **which model, which effort level, and whether to use agents** for every section of a plan, not just the copy-paste prompt for the next chat.

- Recommendations are always **primary + secondary**, each with a one-line reason and the benefit, and the cost stated in Anthony's time.
- The rubric in the body is runtime-neutral: **frontier / balanced / fast** tiers plus the effort ladder. Each runtime's card in `steps/references/runtime-cards.md` maps tiers to real model names.
- Every model and every effort rung is available for the primary pick, the secondary pick, and for agents. The rubric chooses; it fences nothing off. The one standing rule: for irreversible, user-facing, or real-people's-data work, recommend the frontier tier, and if you recommend lower, give the reason in the same breath.
- Plan files carry a per-section setup line for **all three** runtimes, so a plan annotated in Claude or Antigravity still reads correctly when Codex picks it up.
- The `lane-handoff/SKILL.md` "Cross-runtime takeover" section makes the active plan, Build log, `AGENTS.md`, and `docs/HANDOFF.md` canonical; runtime-specific handoff files are historical inputs, not new deliverables.
- The model, effort, orchestration, rationale, and fallback guidance applies to all three modes. Full project uses all setup lines while completing the sections in one fresh chat; Parallel uses each lane's own setup line at once, all in the same kickoff.
- A one-section plan still gets the same mode question and fresh-chat handoff.

## Your runtime card

**Tiers**

| Tier | Model | Use it for |
| --- | --- | --- |
| frontier | `gpt-5.6-sol` | architecture, irreversible work, debugging a repeat failure, normal build sections |
| balanced | `gpt-5.6-terra` | a spelled-out build section; substantial parallel sub-agent work |
| fast | `gpt-5.6-luna` through the tuned `executor_luna` role when available | mechanical, repeatable work: extraction, classification, transformation, structured summaries |

Use the current `/model` picker and `/Users/anthony/.codex/agents/*.toml` as the source for availability. This companion does not maintain the broader model catalog.

**Efforts:** `low` / `medium` / `high` / `xhigh` are normal section choices; tuned 5.6 roles may pin `max`. Confirm current support before recommending a rung outside the section setup line.

**Where Anthony changes it:** the `/model` picker, or per-run flags:

```bash
codex -c model=gpt-5.6-sol -c model_reasoning_effort=high
```

Don't tell him to hand-edit `/Users/anthony/.codex/config.toml` for one section. That file is the audited baseline and `/Users/anthony/.claude/scripts/audit-ai-system.sh` checks its required settings.

**Sub-agents:** roles are defined in `/Users/anthony/.codex/agents/*.toml` and routed by `/Users/anthony/.claude/policy/CODEX-ADAPTER.md`: Sol is the sole root, tuned Luna handles bounded production, and `coordinator_terra` behaviorally supervises one self-contained branch without editing. Codex stays solo unless Anthony or the approved plan explicitly authorizes named helpers. Sol runs the declared review tier; add an independent reviewer only for high-risk or explicitly requested work, using the authorized isolated payload when needed. Plan mode alone in the live repository is insufficient for an independent review.

## The only difference from Claude's side

The post-planning choice, the fresh-chat rule, and the closing block in `lane-handoff/SKILL.md`'s "Finishing a section" are identical. Steps uses one section per chat; Full project uses one fresh chat for the entire plan. Only four runtime details differ:

1. The names in the setup line (`gpt-5.6-sol · high`, not `Opus 5 · high`).
2. Claude and Codex stay solo by default. `ultracode` or an approved plan may authorize a named fan-out; concurrent writers need disjoint absolute-path ownership and shared integration is sequential. Before an authorized wide fan-out, start a fresh Codex process and prove the bounded canary; stop and report on capacity or quota failure rather than retrying automatically.
3. **The closing questions.** You have no clickable buttons. Ask the same questions as a numbered list Anthony answers by typing a number: route, his to-dos, recommended model or the alternative, start the next section. Everything above them (status list, links, the model/effort/agents/reviewer block, the plain-language reason, the copy box, "What I need from you") is written exactly as the skill specifies.
4. **No chip.** You cannot create background-task chips, so skip that step entirely. The copy box carries the whole handoff, which is why every path inside it must be absolute. On "yes, start the next section," hand him the copy box and stop; you also have no way to archive the chat, so say the section belongs in a fresh one and leave it there.

## Confirm you're wired

```bash
ls -l /Users/anthony/.agents/skills/steps /Users/anthony/.agents/skills/lane-handoff /Users/anthony/.agents/skills/parallel-runner && \
  sed -n '1,20p' /Users/anthony/.agents/skills/steps/SKILL.md
```

The three symlinks must resolve to `/Users/anthony/.claude/skills/steps`, `/Users/anthony/.claude/skills/lane-handoff`, and `/Users/anthony/.claude/skills/parallel-runner`, and `steps/references/runtime-cards.md` must contain a "Runtime card, Codex" section. Then pick the exact absolute path of the active plan and check whether its sections carry setup lines; if they do not, that plan predates this change and the next Steps chat should annotate them.

## Paste this into Codex

```
Read /Users/anthony/.agents/skills/steps/SKILL.md, /Users/anthony/.agents/skills/lane-handoff/SKILL.md, and /Users/anthony/.agents/skills/lane-handoff/CODEX-HANDOFF.md.

Confirm four things in plain language, no more than six lines total:
1. That the symlinks resolve and you load the same skill files all three runtimes use.
2. That every completed plan requires a Parallel, Steps, or Full project choice and a fresh chat handoff.
3. Your model and effort mapping for both modes, in your own words.
4. Anything in the skills that is wrong or unworkable for Codex specifically.

Then stop. Do not change any files.
```
