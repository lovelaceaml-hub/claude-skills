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
| `codex-handoff` | Hand a project to Codex: write docs/CODEX-HANDOFF.md, then a Codex review loop until Codex confirms it can take over |
| `build-polished-apps` | Design standards for modern, accessible app interfaces |
| `deep-agentic-research` | Multi-agent research with independent lanes and skeptical cross-review |
| `docx-reports` | The Haiku + Sonnet subagent split for compiled Word reports, plus this Mac's docx toolchain |
| `education-recap` | Turn a raw church transcript into clean, usable documents — a de-garbled Markdown transcript split by section, plus review summaries and/or "polished manuscripts" of the teaching, however many the recording actually calls for |
| `finish-and-verify` | How to finish work: testing, review, docs, backup, evidence-based handoff |
| `instruction-maintenance` | Where a lesson should durably live (prompt, project docs, policy, skill, memory, hook) |
| `interview` | Interview or grill Anthony — build a spec from a rough idea, or stress-test an existing plan, then write it down |
| `steps` | Work a plan one section per fresh chat, logging each section and handing Anthony the next-chat prompt (on request only) |
| `optimumedicine-billing` | Anthony's medical-billing job — the PHI git allow-list safety rule, the AC reports pipeline, systems orientation |
| `plaud-shared` + `plaud-browse/find/read/digest/followup/export` | Working with Plaud recordings end to end |
| `project-lifecycle` | Start, document, back up, and hand off owned projects |
| `the-room` | The Room multi-agent chat app — fresh-chat-per-phase rule, safety rules, operations |
| `make-images` | Make AI images via Image Studio's `makeimg` — no new subscription or API key |

**Vendored design/Stitch bundle** (added 2026-08-05, third-party content — under
Anthony's review for whether it stays): `design-md`, `taste-design`, `enhance-prompt`,
`find-skills`, `react-vite-dashboard`, `remotion`, `shadcn-ui`, and nine `stitch-*`
skills (`code-to-design`, `extract-design-md`, `extract-static-html`, `generate-design`,
`loop`, `manage-design-system`, `react-components`, `react-native`, `upload-to-stitch`).
These convert designs between code and Google Stitch; `build-polished-apps` remains the
policy-mandated design authority.

Each skill is a folder with a `SKILL.md` file. To update one, just edit its `SKILL.md`
(or ask Claude to). This folder is backed up as the private GitHub repo
`lovelaceaml-hub/claude-skills`.
