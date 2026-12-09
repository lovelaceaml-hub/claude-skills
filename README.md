# Anthony's shared agent skills

This private repository is the canonical home for the skills shared by Claude, Codex and Antigravity on Anthony's Mac. It is checked out at `~/.claude/skills`, and `~/.agents/skills` links to it (see [the handoff](docs/HANDOFF.md)).

| Skill | What it knows |
|---|---|
| `anthony-mac-environment` | This Mac's quirks (shell and PATH, preview servers, CLI accounts, LaunchAgents, Chrome windows and uploads, macOS TCC) |

The other skills were retired on 2026-12-04 (commit 3661dc2); they stay in Git history. Edit a skill here, not in a copy.

## Cloud-safe and Mac-only skills

Every active skill says where it can run in its `compatibility` frontmatter:

- `Cloud-safe: ...` skills work in cloud sessions, Claude routines, claude.ai and on the Mac. They carry no Mac home paths (they use `$PROJECTS_ROOT` and `$HOME`, and say which steps need the Mac) and no em or en dashes. None are active today.
- `macOS, Anthony's Mac only` skills need the Mac (the Keychain, launchd, the Drive mount, local servers). They are never uploaded to claude.ai.

`python3 scripts/lint_skills.py` checks the split, frontmatter that YAML can load, and the marketplace; `python3 scripts/test_lint_skills.py` tests the linter. GitHub Actions runs both on every push and pull request.

## Plugin marketplace

`.claude-plugin/marketplace.json` (name `anthony-skills`) has one plugin, `anthony-mac`, holding `anthony-mac-environment`. On the Mac: `claude plugin marketplace add lovelaceaml-hub/claude-skills`, then `claude plugin install anthony-mac@anthony-skills`. A cloud-safe skill, when one is added, goes in a plugin named `anthony-cloud-safe`, which the linter requires.
