# Anthony's shared agent skills

This private repository is the canonical home for 5 active skills shared by Claude,
Codex, and Antigravity. They preserve Anthony's workflows and project safeguards across
models, runtimes, and new conversations without copying rules into several places.

| Skill | What it knows |
|---|---|
| `anthony-mac-environment` | This Mac's quirks (the npm fix, launch servers, accounts, LaunchAgents) |
| `lv-zion-firebase-apps` | How to safely work on the church Firebase apps (incl. deploy safety rules) |
| `wm-social-automations` | The GroupMe nightly post and the Signal poll VM |
| `lane-handoff` | The kickoff prompt and execution envelope for one lane or section, and cross-runtime takeover |
| `parallel-runner` | Running a multi-lane plan: worktree per writer, record tree, lane states, reviews, integration |
| `plaud-shared` + `plaud-browse/find/read/digest/followup/export` | Working with Plaud recordings end to end |

**Reviewed archive:** 8 superseded skills are preserved, with complete history and
assets, at `/Users/anthony/.claude/skills-archive/`: `building-apps-for-anthony`,
`codex-handoff`, `design-md`, `enhance-prompt`, `taste-design`,
`react-vite-dashboard`, `remotion`, and `shadcn-ui`. Restore one by moving it back into this repository's active root
and recreating its four discovery symlinks.

Each active skill is a folder with a `SKILL.md`. The four discovery roots contain
symlinks, never copies:

- `/Users/anthony/Projects/.agents/skills`
- `/Users/anthony/.agents/skills`
- `/Users/anthony/Projects/plaud-workflow/.agents/skills`
- `/Users/anthony/.gemini/config/skills`

Edit the canonical source here. `build-polished-apps` is intentionally a symlink to
`/Users/anthony/Projects/app-design-system/skill/build-polished-apps`; edit that target
repository. This folder is backed up as the private GitHub repository
`lovelaceaml-hub/claude-skills`.

## Cloud-safe and Mac-only skills

Every active skill says where it can run in its `compatibility` frontmatter:

- `Cloud-safe: ...` skills work in cloud sessions, Claude routines, claude.ai and on the Mac. They carry no Mac home paths (they use `$PROJECTS_ROOT` and `$HOME`, and say which steps need the Mac) and no em or en dashes. Today: `steps`, `lane-handoff`, `finish-and-verify`, `interview`, `live-app-release`, `lv-zion-firebase-apps`, `project-lifecycle`, `find-skills`.
- `macOS, Anthony's Mac only` skills need the Mac (Codex, Antigravity, the Keychain, launchd, the Drive mount, local MCP servers or local transcription). They are never uploaded to claude.ai.

`python3 scripts/lint_skills.py` checks the split, the cloud bundle and the marketplace; GitHub Actions runs it on every push and pull request.

This repository is also a plugin marketplace (`.claude-plugin/marketplace.json`, name `anthony-skills`) with four plugins: `anthony-cloud-safe`, `anthony-mac`, `anthony-plaud` and `anthony-church-content`. On the Mac: `claude plugin marketplace add lovelaceaml-hub/claude-skills`, then `claude plugin install <plugin>@anthony-skills`. GitHub Actions jobs can load the same plugins with `plugin_marketplaces: https://github.com/lovelaceaml-hub/claude-skills.git` (private: the job needs a token with read access).
