# Anthony's shared agent skills

This private repository is the canonical home for 28 active skills shared by Claude,
Codex, and Antigravity. They preserve Anthony's workflows and project safeguards across
models, runtimes, and new conversations without copying rules into several places.

| Skill | What it knows |
|---|---|
| `anthony-projects-map` | Every project in ~/Projects, what it is, where it's live, what's pending |
| `anthony-mac-environment` | This Mac's quirks (the npm fix, launch servers, accounts, LaunchAgents) |
| `lv-zion-firebase-apps` | How to safely work on the church Firebase apps (incl. deploy safety rules) |
| `wm-social-automations` | The GroupMe nightly post and the Signal poll VM |
| `build-polished-apps` | Design standards for modern, accessible app interfaces |
| `docx-reports` | The codex-dispatch pattern for compiled Word reports, plus this Mac's docx toolchain |
| `excel-workbooks` | This Mac's Excel toolchain facts and gotchas; points to the bundled `xlsx` skill for workflows |
| `education-recap` | Turn a raw church transcript into clean, usable documents, a de-garbled Markdown transcript split by section, plus review summaries and/or "polished manuscripts" of the teaching, however many the recording actually calls for |
| `live-app-release` | Release, promote, or roll back a change to an app that is already live: branch first, then full replace or opt-in switch |
| `finish-and-verify` | How to finish work: testing, review, docs, backup, evidence-based handoff |
| `instruction-maintenance` | Where a lesson should durably live (prompt, project docs, policy, skill, memory, hook) |
| `interview` | Interview or grill Anthony, build a spec from a rough idea, or stress-test an existing plan, then write it down |
| `steps` | Plan format, the planning gate, the post-planning choice, and model/effort picking |
| `lane-handoff` | The kickoff prompt and execution envelope for one lane or section, and cross-runtime takeover |
| `parallel-runner` | Running a multi-lane plan: worktree per writer, record tree, lane states, reviews, integration |
| `codex-dispatch` | Dispatching bounded implementation work to Codex's executor, with the ledger |
| `optimumedicine-billing` | Anthony's medical-billing job, the PHI git allow-list safety rule, the AC reports pipeline, systems orientation |
| `plaud-shared` + `plaud-browse/find/read/digest/followup/export` | Working with Plaud recordings end to end |
| `project-lifecycle` | Start, document, back up, and hand off owned projects |
| `find-skills` | Discovering and installing agent skills |
| `make-images` | Make AI images via Image Studio's `makeimg`, no new subscription or API key |
| `quiz-doc` | Solve, verify, format, and save church education and LMS quizzes with transcript evidence and styled Word docs |

**Reviewed archive:** 11 superseded skills are preserved, with complete history and
assets, at `/Users/anthony/.claude/skills-archive/`: `building-apps-for-anthony`,
`codex-handoff`, `design-md`, `enhance-prompt`, `taste-design`, `stitch-loop`,
`react-vite-dashboard`, `remotion`, `shadcn-ui`, `stitch-react-components`, and
`stitch-react-native`. Restore one by moving it back into this repository's active root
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
