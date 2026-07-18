---
name: project-lifecycle
description: Start, build, update, document, privately back up, and hand off projects Anthony owns. Use whenever creating or editing project files for an app, website, automation, script, document collection, or significant feature, including new-project setup, README links, required guides, GitHub milestones, deployment preparation, and master-project-index updates.
---

# Project Lifecycle

## Ground first

1. Read `anthony-projects-map` to confirm the project does not already exist or belong inside an existing system.
2. Read `anthony-mac-environment` before npm/npx, Firebase, clasp, LaunchAgent, or Mac automation work.
3. Read `building-apps-for-anthony` for significant apps, features, or automations.
4. Inspect the current repository, README, `docs/`, project instructions, status, remote, live URL, tests, and user changes.
5. Record a baseline of pre-existing changed and untracked files, relevant failing checks, and current user-visible behavior before editing.
6. Ask Anthony only about product, church, personal, or business choices that materially change the result. Own the technical decisions.

## Establish the project safely

- Work inside `/Users/anthony/Projects/<project>` unless an established project has another documented home.
- Before creating a remote, classify whether the project is backup-safe. Credentials, regulated data, client-confidential material, or a documented local-only boundary make the private-GitHub default inapplicable until a reviewed sanitization or approved secure backup plan exists.
- If the owned permanent project is new, initialize local Git and create a sensible `.gitignore` unless a documented boundary forbids version control. Create a private repository under `lovelaceaml-hub` only when the project is backup-safe.
- Verify privacy before the first push. Never create a public repository unless Anthony explicitly requests public visibility.
- If a backup-safe owned project has no remote, the wrong owner, unknown/public visibility, or an unexpected push target, resolve that safely before pushing; do not guess. Never “repair” a deliberately local-only or confidential project by adding a remote.
- Preserve dirty working-tree changes. Do not stash, reset, restore, clean, overwrite, or blanket-stage them. Stage explicit files or hunks, inspect the staged diff, and stop if overlapping ownership cannot be separated confidently.
- Keep secrets in Keychain, environment files excluded from Git, or provider secret stores.

Do not initialize, commit, push, document, or index a read-only investigation, external repository Anthony does not own, disposable test fixture, or temporary research folder as though it were a permanent project.

## Build in coherent milestones

1. Define observable completion evidence before implementation.
2. Reuse the project's proven architecture and shared infrastructure.
3. Do not retrofit unrelated architecture or design conventions merely because another skill describes them; preserve existing scope unless the requested outcome requires the change.
4. Keep one writer for overlapping files; delegate independent exploration or review only when requested or another applicable skill authorizes it.
5. Verify each meaningful milestone before committing it.
6. Use plain-English commit messages when version control is permitted. Push milestones for backup-safe work only when the remote visibility matches Anthony's explicit authorization. Deliberately local-only work stays local; confidential work may use only its specifically documented and approved secure-backup destination.
7. Before choosing a branch or pushing, check whether the push triggers Firebase, Vercel, CI, publishing, or another production action. Do not use a private backup push as an accidental deployment.
8. Deploy only when the task includes deployment or the established project workflow clearly makes deployment part of finishing the requested change. Respect project-specific production safeguards.
9. For migrations or destructive data changes, require a preview, backup/rollback plan, narrow target, and explicit task authority before applying.

## Maintain the front door

Every owned project must have a top-level README beginning with:

```markdown
# Project name

## Quick links

- **Website:** <live link, or a plain explanation of how it runs>
- **Status:** Live / Local only / In progress / Retired
- **Docs:**
  - [User Manual](docs/USER-MANUAL.md) — how to use it
  - [Setup Guide](docs/SETUP-GUIDE.md) — how to install or run it
  - [Creation Guide](docs/CREATION-GUIDE.md) — how it was built
  - [All documents →](docs/)
```

Update links and status in the same session as the related change. Update `/Users/anthony/Projects/README.md` when a backup-safe project's summary, link, or status changes. Omit or redact confidential/local-only project metadata unless its documented data classification explicitly approves inclusion in that private remote index.

## Keep plain-language documentation current

- Inspect `docs/USER-MANUAL.md`, `docs/SETUP-GUIDE.md`, and `docs/CREATION-GUIDE.md`; update every affected guide and confirm unchanged guides remain accurate rather than forcing meaningless churn.
- `USER-MANUAL.md` explains how Anthony or the real audience uses the result.
- `SETUP-GUIDE.md` explains how to install, restore, or run it on a Mac, including click-only steps Anthony must perform.
- `CREATION-GUIDE.md` records architecture, important decisions, data flow, risks, and how to change or rebuild it.
- Add Quick Start, Troubleshooting, Handoff, or Playbook documents only when they provide real value.
- Keep plans, research, and design documents inside the project's `docs/` folder.

## Finish

Invoke `finish-and-verify`. Do not call the project work complete until verification, documentation, direct links, a commit when version control is permitted, and the project's authorized backup path have either succeeded or have an exact reported blocker.
