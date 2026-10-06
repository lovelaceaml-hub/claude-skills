---
name: project-lifecycle
description: Start, build, update, document, privately back up, and hand off projects Anthony owns. Use whenever creating or editing project files for an app, website, automation, script, document collection, or significant feature, including new-project setup, README links, required guides, GitHub milestones, deployment preparation, and master-project-index updates.
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

# Project Lifecycle

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

## Ground first

1. Read `anthony-projects-map` to confirm the project does not already exist or belong inside an existing system.
2. Read `anthony-mac-environment` before npm/npx, Firebase, clasp, LaunchAgent, or Mac automation work.
3. Read `build-polished-apps` for a new app, redesign, or significant user-interface change.
4. Read the repository's top-level `AGENTS.md` first, then inspect its README, `docs/HANDOFF.md`, active plan and Build log, status, remote, live URL, tests, and user changes. If the contract is missing, record that gap and create it as part of authorized project work.
5. Record the starting `HEAD` commit plus a content-aware baseline of pre-existing work before editing: changed paths, binary-capable tracked diff, and byte-for-byte snapshots plus paths and SHA-256s for non-sensitive untracked files. When the repository contract and current request authorize outside-repository local storage, keep it owner-only under `$HOME/.claude/review-baselines/<SHA-256 of canonical repository root>/ad-hoc-<UTC timestamp>/`; otherwise use an explicitly project-authorized in-place local-only method or leave completion pending. Keep the opaque-ID-to-exact-path mapping in an owner-only sidecar beside the baseline (or in the authorized in-place local-only store); never place the sidecar in Git, backup, a handoff, Build log, or reviewer payload. Record only the opaque ID and authorized storage method in durable project records, then remove the exact baseline and sidecar after final commit/push verification or abandonment. Never copy credentials, PHI, client-confidential files, private images, or other sensitive untracked data into this cache. For every excluded sensitive or ignored path that could be touched, record only owner-local path, object type, mode, and SHA-256 evidence without copying contents; compare it again at completion. If the contract prohibits even that local fingerprint, leave the path unchanged and out of scope or fail closed before editing.
6. Ask Anthony only about product, church, personal, or business choices that materially change the result. Own the technical decisions. Complete technical setup yourself; leave Anthony only identity, consent, purchase, or physical-device actions that genuinely require him, written as small click-level steps.

## Establish the project safely

- Work inside `$PROJECTS_ROOT/<project>` unless an established project has another documented home.
- Before creating a remote, classify whether the project is backup-safe. Credentials, regulated data, client-confidential material, or a documented local-only boundary make the private-GitHub default inapplicable until a reviewed sanitization or approved secure backup plan exists.
- If the owned permanent project is new, initialize local Git and create a sensible `.gitignore` unless a documented boundary forbids version control. Create a private repository under `lovelaceaml-hub` only when the project is backup-safe.
- Verify privacy before the first push. Never create a public repository unless Anthony explicitly requests public visibility.
- If a backup-safe owned project has no remote, the wrong owner, unknown/public visibility, or an unexpected push target, resolve that safely before pushing; do not guess. Never “repair” a deliberately local-only or confidential project by adding a remote.
- Preserve dirty working-tree changes. Do not stash, reset, restore, clean, overwrite, or blanket-stage them. Stage explicit files or hunks, inspect the staged diff, and stop if overlapping ownership cannot be separated confidently.
- Keep secrets in Keychain, environment files excluded from Git, or provider secret stores.

Do not initialize, commit, push, document, or index a read-only investigation, external repository Anthony does not own, disposable test fixture, or temporary research folder as though it were a permanent project.

## Reusable engineering safeguards

Apply these defaults only when the project's requested behavior calls for them; do not retrofit architecture merely because a safeguard is listed here.

- **Offline-safe adoption:** When an app moves from local or baked-in data to a live source, keep the known-good offline fallback and validate incoming data before adopting it. Reject missing, malformed, or unsafe records rather than replacing the fallback blindly.
- **Chrome MV3 extensions:** Let the browser handle the job whenever possible. Add a local helper only when native tooling requires it; bind that helper to loopback and require a per-app shared token on every request.
- **Importers and watchers:** Copy incoming files to a staging area, wait for writes to settle, lock processing, and deduplicate with stable source IDs in a small state file.
- **Money:** Store monetary values as integer minor units (such as cents), never floating-point numbers.
- **Sensitive local apps:** Bind local services to loopback and expose them only through an authenticated Tailscale/TLS path; never bind sensitive data services to an untrusted network interface.

## Keep one per-repository contract

Every permanent owned repository uses top-level `AGENTS.md` as the canonical contract all runtimes read. Keep it concise and project-specific. It must state:

- **Orientation:** what the project is, current status, live or local surface, and the first files to read.
- **Plan and Build log:** the exact active plan path and where its `## Build log` lives. If no section is active, name the latest completed plan and say there is no active section.
- **Verification:** exact commands and any real-user walkthrough required before completion.
- **Traps and boundaries:** deploy triggers, branch rules, shared services, sensitive-data limits, local-only areas, credentials location, and destructive operations that need confirmation.

The top-level `CLAUDE.md` compatibility file contains exactly `@AGENTS.md` plus a final newline. Never duplicate the contract there. Update `AGENTS.md`, `docs/HANDOFF.md`, and the plan's Build log together when project truth, routing, verification, or a critical trap changes.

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
  - [Handoff](docs/HANDOFF.md), current state, decisions, and next work
  - [Active plan](docs/PLAN-<topic>.md), numbered sections and Build log
  - [User Manual](docs/USER-MANUAL.md), only when real people use the app
  - [All documents →](docs/)
```

Update links and status in the same session as the related change. Update `$PROJECTS_ROOT/README.md` when a backup-safe project's summary, link, or status changes. Omit or redact confidential/local-only project metadata unless its documented data classification explicitly approves inclusion in that private remote index.

## Keep plain-language documentation current

- Required durable docs are the README with quick links, `docs/HANDOFF.md`, a numbered plan with a `## Build log`, and the record tree at `docs/runs/<plan-id>/` created by `$HOME/.claude/scripts/new-run-tree.sh`. Keep all four current in the same session as the work they describe.
- Add `docs/USER-MANUAL.md` only for an app real people use. It explains the real audience's tasks in plain language.
- Create `docs/SETUP-GUIDE.md` or `docs/CREATION-GUIDE.md` only when Anthony asks. Existing useful guides may remain; do not delete them merely to slim the default.
- Add Quick Start, Troubleshooting, or Playbook documents only when they provide real value.
- Keep plans, research, and design documents inside the project's `docs/` folder.

## Finish

Invoke `finish-and-verify`. Do not call the project work complete until its required completion reviews, verification, documentation, direct links, commit when version control is permitted, and authorized backup have succeeded. Report any exact blocker and leave completion pending.
