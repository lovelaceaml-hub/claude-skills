# Work-order template — Luna (executor, workspace-write)

Compile one of these per dispatch attempt. Fill every placeholder; do not
leave a bracketed field unresolved. Paste `/Users/anthony/.claude/skills/codex-dispatch/references/executor-contract.md`
verbatim into the final section — do not summarize or shorten it.

```markdown
# Work order — <project name> — <section/unit label>

Dispatch ID: <uuid or short id>
Project root: <absolute path, must equal `git rev-parse --show-toplevel`>
Attempt: <1 or 2> of 2

## Task

<One paragraph, zero open decisions. State exactly what to build, in terms
that need no architectural judgment calls. If a decision would materially
change the result, it must already be resolved here — not left to the
executor.>

## File allowlist

Create or modify ONLY these files (absolute paths):
- <path 1>
- <path 2>

Do not touch any file not listed above.

## Protected paths (must not be touched under any circumstance)

- <path or glob>
- <path or glob>

## Acceptance criteria (executable)

Each criterion is a command plus its expected output. Run every one before
writing the final message.

1. `<command>` → expected: `<output or exit code>`
2. `<command>` → expected: `<output or exit code>`

## Verification the executor must run before finishing

- `<command>` — <what it confirms>
- `<command>` — <what it confirms>

## Required final-message format

See "Final message format" in the executor contract below. Begin with
`CANARY <token>` using the exact Canary token from this work order.

## Executor contract

<paste the full, verbatim contents of
/Users/anthony/.claude/skills/codex-dispatch/references/executor-contract.md
here at compile time>

Canary: <random token, e.g. 8 hex chars — generate fresh per attempt>
```

## Notes for the coordinator compiling this

- The canary is the LAST line of the compiled work order (after the pasted
  executor contract), not a header field — the header only carries
  `Attempt: N of 2` and the other per-run identifiers. Placing it last means
  echoing it back proves the executor actually read to the end of the
  document, not just the top.
- Regenerate the canary token for every attempt (including retries) — reusing
  one across attempts defeats its purpose as proof-of-read for THIS run.
- The file allowlist and protected paths together must fully bound the diff.
  Anything outside the allowlist that shows up in the diff is an automatic
  review fail (see SKILL.md "Review loop + escalation ladder").
- Acceptance criteria must be commands with checkable output — "looks right"
  or "works as expected" is not an acceptance criterion.
- A retry after a failed review is not automatic. Stop and report the finding;
  only after Anthony explicitly approves may the coordinator compile a
  brand-new work order (new canary, fresh thread) with the failure evidence
  folded into the Task section. Never `resume` a failed attempt.
