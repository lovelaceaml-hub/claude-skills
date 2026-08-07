# Steps mode — handoff to Codex

**You already have this skill.** `~/.claude/skills/steps` is symlinked into `~/.agents/skills/steps`, your global skill directory, so you load the exact same `SKILL.md` Claude does. Nothing to install.

What this document is: the mandatory post-planning handoff contract, your half of the runtime mapping, and how to confirm you're wired correctly.

## What changed

After every completed planning session, the skill now requires Anthony to choose one implementation mode before any work starts:

- **Steps:** one section per fresh chat.
- **Full project:** the entire approved plan in one fresh chat.

The planning chat must stop after asking this question:

> Do you want to implement this as **Steps** (one section per fresh chat) or **Full project** (the entire plan in one fresh chat)?

The skill now tells Anthony **which model, which effort level, and whether to use agents** for every section of a plan — not just the copy-paste prompt for the next chat.

- Recommendations are always **primary + secondary**, each with a one-line reason and the benefit, and the cost stated in Anthony's time.
- The rubric in the body is runtime-neutral: **frontier / balanced / fast** tiers plus the effort ladder. Each runtime's card at the bottom maps tiers to real model names.
- Every model and every effort rung is available for the primary pick, the secondary pick, and for agents. The rubric chooses; it fences nothing off. The one standing rule: for irreversible, user-facing, or real-people's-data work, recommend the frontier tier — and if you recommend lower, give the reason in the same breath.
- Plan files now carry a per-section setup line written for **both** runtimes, so a plan annotated in a Claude chat still reads correctly when you pick it up.
- The model, effort, orchestration, rationale, and fallback guidance applies to both Steps and Full project. Full project uses all setup lines while completing the sections in one fresh chat.
- A one-section plan still gets the same mode question and fresh-chat handoff.

## Your runtime card

**Tiers**

| Tier | Model | Use it for |
| --- | --- | --- |
| frontier | `gpt-5.6-sol` | architecture, irreversible work, debugging a repeat failure, normal build sections |
| balanced | `gpt-5.6-terra` | a spelled-out build section; substantial parallel sub-agent work |
| fast | `gpt-5.6-luna` **if your launcher exposes it** — Codex reported on July 29, 2026 that only Sol and Terra are selectable, so substitute **Terra at low/medium** and say so | mechanical, repeatable work — extraction, classification, transformation, structured summaries |

Also available: `gpt-5.5` (frontier-class, older), `gpt-5.4` / `gpt-5.4-mini` (everyday / small), `gpt-5.3-codex-spark` (ultra-fast).

**Efforts** — `low` / `medium` / `high` / `xhigh` on every model. **`max` only on the 5.6 family** (sol, terra, luna); on 5.5, 5.4, 5.4-mini and spark the top rung is `xhigh`. An `ultra` rung exists on sol and terra, but Anthony's config sets `show-ultra-in-model-picker-slider = false`, so don't recommend it unless he asks for it.

**Where Anthony changes it** — the `/model` picker, or per-run flags:

```bash
codex -c model=gpt-5.6-sol -c model_reasoning_effort=high
```

Don't tell him to hand-edit `~/.codex/config.toml` for one section. That file is the audited baseline (`gpt-5.6-sol` / `medium`) and `~/.claude/scripts/audit-ai-system.sh` checks the model line.

**Sub-agents** — enabled in `~/.codex/config.toml` under `[features.multi_agent_v2]`, tool namespace `agents`. Roles per `~/.claude/policy/CODEX-ADAPTER.md`: Sol leads, Terra for substantial parallel work needing strong reasoning or tool use, Luna for clear repeatable work. If Luna isn't exposed by the current launcher, use Terra and report the limitation. For important sections use `/review` or a fresh reviewer agent with explicit criteria — that one is required by `finish-and-verify`, not optional.

## The only difference from Claude's side

The post-planning choice, the fresh-chat rule, and the closing block in `## Finishing a section` are identical. Steps uses one section per chat; Full project uses one fresh chat for the entire plan. Only four runtime details differ:

1. The names in the setup line (`gpt-5.6-sol · high`, not `Opus 5 · high`).
2. Claude has a keyword, `ultracode`, that opts a turn into full multi-agent orchestration. You have no keyword — for you a fan-out means deliberately spawning several sub-agents for one section. Recommend it the same way, and let Anthony say yes before a large one.
3. **The closing questions.** You have no clickable buttons. Ask the same questions as a numbered list Anthony answers by typing a number — route, his to-dos, recommended model or the alternative, start the next section. Everything above them (status list, links, the model/effort/agents/reviewer block, the plain-language reason, the copy box, "What I need from you") is written exactly as the skill specifies.
4. **No chip.** You cannot create background-task chips, so skip that step entirely. The copy box carries the whole handoff — which is why every path inside it must be absolute. On "yes, start the next section," hand him the copy box and stop; you also have no way to archive the chat, so say the section belongs in a fresh one and leave it there.

## Confirm you're wired

```bash
ls -l ~/.agents/skills/steps && cat ~/.agents/skills/steps/SKILL.md | head -20
```

The symlink must resolve to `/Users/anthony/.claude/skills/steps`, and the file must contain a `## Runtime card — Codex` section. Then pick any plan file in `~/.claude/plans/` or a project's `docs/`, and check whether its sections carry setup lines — if they don't, that plan predates this change and the next steps chat should annotate them.

## Paste this into Codex

```
Read ~/.agents/skills/steps/SKILL.md and ~/.agents/skills/steps/CODEX-HANDOFF.md.

Confirm four things in plain language, no more than six lines total:
1. That the symlink resolves and you load the same skill file Claude does.
2. That every completed plan requires a Steps-or-Full-project choice and a fresh-chat handoff.
3. Your model and effort mapping for both modes, in your own words.
4. Anything in the skill that is wrong or unworkable for Codex specifically.

Then stop. Do not change any files.
```
