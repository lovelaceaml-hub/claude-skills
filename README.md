# Anthony's shared agent skills

The private home for skills shared by Claude, Codex, Copilot and Antigravity on this Mac. `~/.agents/skills` links to this folder.

| Skill | What it knows |
|---|---|
| `anthony-mac-environment` | This Mac's quirks: shell, accounts, LaunchAgents, browser uploads, macOS permissions |
| `finish-and-show` | Finish every item asked for, test only what changed, and show the result before calling it done |
| `design-pass` | Apply design preferences from the first app brief, compare revisions, check layouts and retrieve private feedback |
| `morning-page` | One page: what needs his yes, what finished, what is stuck |
| `coordinate` | Split a big job into lanes and report only what needs him |

`synced/` holds skills the Claude desktop app manages. It is not part of this repository.

## Add or change a skill

1. Give the skill its own folder with a `SKILL.md`. Put quotes around a description that contains a colon: without them Copilot and other strict readers skip the skill.
2. Set `compatibility` to `"macOS, Anthony's Mac only"` or `"Cloud-safe: ..."`. Cloud-safe skills carry no Mac home paths. For a shared Codex skill, put the same label under `metadata` as inline JSON, as in `design-pass`.
3. List it in `.claude-plugin/marketplace.json`.
4. Run `python3 scripts/lint_skills.py`.

This repository is also a plugin marketplace named `anthony-skills`. Retired skills are in Git history.
