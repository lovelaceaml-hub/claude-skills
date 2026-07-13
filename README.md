# Anthony's personal Claude skills

This folder holds "skills" — knowledge files that every Claude Code session on this Mac
loads automatically, no matter which Claude model is running (Opus, Sonnet, or newer).
They capture everything Claude learned while building Anthony's apps, so that knowledge
survives model changes and new conversations.

| Skill | What it knows |
|---|---|
| `anthony-projects-map` | Every project in ~/Projects — what it is, where it's live, what's pending |
| `anthony-mac-environment` | This Mac's quirks (the npm fix, launch servers, accounts, LaunchAgents) |
| `lv-zion-firebase-apps` | How to safely work on the church Firebase apps (incl. deploy safety rules) |
| `wm-social-automations` | The GroupMe nightly post and the Signal poll VM |
| `building-apps-for-anthony` | How to build and hand off anything new for Anthony |
| `education-recap` | Turn a raw church transcript into clean, usable documents — a de-garbled Markdown transcript split by section, plus review summaries and/or "polished manuscripts" of the teaching, however many the recording actually calls for |

Each skill is a folder with a `SKILL.md` file. To update one, just edit its `SKILL.md`
(or ask Claude to). This folder is backed up as the private GitHub repo
`lovelaceaml-hub/claude-skills`.
