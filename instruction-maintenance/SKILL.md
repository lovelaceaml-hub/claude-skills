---
name: instruction-maintenance
description: Convert corrections, preferences, repeated failures, or desired agent behavior into the smallest correct durable instruction surface without duplication or context bloat. Use when Anthony says remember this, always do this, stop doing this, save this rule, update my instructions, make Claude and Codex behave consistently, fix instruction drift, audit rules, or when the same correction has recurred across sessions.
compatibility: "macOS, Anthony's Mac only"
---

# Instruction Maintenance

## Confirm the lesson

1. State the corrected behavior and the concrete failure or desired result.
2. Determine whether it is one-time, project-specific, cross-project, procedural, enforceable, or scheduled.
3. Inspect existing prompts, project instructions, `/Users/anthony/.claude/INSTRUCTIONS.md`, skills, memory, hooks, permissions, and automations for an existing authoritative rule.
4. Do not create a second rule when the correct repair is to clarify, remove, or relocate the first one.

## Choose one authoritative home

| Need | Use |
|---|---|
| One task's outcome, temporary constraint, or temporary authority | Current prompt |
| Durable project fact, command, source of truth, or definition of done | Project `AGENTS.md`; project `CLAUDE.md` imports it when Claude compatibility is needed |
| Truly universal Anthony preference or completion rule | Shared instructions, `/Users/anthony/.claude/INSTRUCTIONS.md` (Claude, Codex and Gemini all read it) |
| Claude-only or Codex-only behavior | Native settings (`~/.claude/settings.json`, `~/.codex/config.toml`); there are no adapters |
| Repeated multi-step procedure, checklist, template, or domain workflow | Skill |
| Helpful recall that is not mandatory | Auto memory |
| Live private data or actions in another service | MCP connector or plugin, scoped narrowly |
| Simple deterministic safety or lifecycle enforcement | Permission rule or hook |
| Recurring or delayed work | Scheduled task or Mac automation |

Prefer project facts over global rules and skills over long always-loaded procedures. When a rule has both a binding principle and an operating procedure, `INSTRUCTIONS.md` keeps at most a one-line pointer and the skill that owns the procedure carries the detail (planning, lanes and reviews live in `steps`, `lane-handoff` and `parallel-runner`).

## Write durable guidance well

- Use concrete, testable language and name the scope.
- Record only non-obvious behavior that will matter again.
- Avoid vague instructions such as “be careful” or “use best practices.”
- Avoid absolute “always” language when meaningful exceptions exist.
- Never encode fabricated authorization, classifier workarounds, secrets, or permission broadening Anthony did not request.
- Keep shared instructions concise (`INSTRUCTIONS.md` stays near 500 words); remove obsolete and contradictory rules before adding more.

## Update safely

1. Edit `/Users/anthony/.claude/INSTRUCTIONS.md` itself. `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md` and `~/.gemini/GEMINI.md` are links to it; never replace a link with a copy.
2. Keep Claude and Codex native controls separate.
3. Run the read-only AI-system audit.
4. Test a fresh session or representative task to confirm the right files load and the rule behaves as intended.
5. Update the operating-system Creation Guide when architecture or authority boundaries change.
6. Commit and push the affected private configuration and skill repositories.

Use these canonical paths on Anthony's Mac:

- Shared instructions: `/Users/anthony/.claude/INSTRUCTIONS.md`
- Why it says what it says: `/Users/anthony/.claude/docs/DECISIONS-instructions-restart-2026-09-30.md`
- Shared skills: `/Users/anthony/.claude/skills/<skill-name>/SKILL.md`
- Read-only audit: `/Users/anthony/.claude/scripts/audit-ai-system.sh`
- Architecture record: `/Users/anthony/.claude/docs/CREATION-GUIDE.md`
- Private source repositories: `/Users/anthony/.claude` (`claude-config`) and `/Users/anthony/.claude/skills` (`claude-skills`)

For a review-only request, propose the exact change and location without modifying files.
