# Work-order template — Sonnet (Claude-side subagent, explore/draft)

Sonnet dispatches are ordinary Claude Code subagents (the `Agent` tool), not
`codex exec` runs. This template shapes the prompt passed to `Agent`.

```markdown
# Question

<The single question or drafting task this agent must answer or produce.
One question per dispatch — split compound questions into parallel agents
instead of stacking them in one prompt.>

## Source rules

- May read: <absolute paths / directories this agent is allowed to open>
- Must NOT read: <anything explicitly off-limits — e.g. credentials, PHI,
  other projects, files outside the stated directories>
- Write nothing except the exact output files this work order names (if
  any); otherwise return your answer as the final message only.
- Must NOT run commands with side effects (no git mutations, no network
  calls beyond what the task explicitly authorizes, no package installs).

## Output format

<Exact shape the coordinator needs back — e.g. "a list of file paths with a
one-line description each," "a markdown draft of section X," "yes/no plus
the evidence." State the shape so the coordinator does not have to re-parse
free text under time pressure. Keep the final report proportional to the
question — do not dump full file contents when a citation/line-range will
do.>
```

## Notes for the coordinator compiling this

- Two Sonnet drafters can run in parallel when the work is genuinely
  independent (e.g. one explores existing code, one drafts new prose) — send
  both `Agent` calls in the same message.
- Sonnet lanes never touch `codex exec` and never write files outside a
  scratchpad unless the coordinator explicitly asks for a draft file.
- This shape is also used for the research recipe (locked decision 6):
  Fable frames the question, parallel Sonnet/Haiku lanes fetch and distill,
  raw pages never reach the coordinator — only the distilled output does.
