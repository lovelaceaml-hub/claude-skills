---
name: anthony-mac-environment
description: Quirks and standing infrastructure on Anthony's Mac, the mandatory npx cache workaround, where preview servers are configured, gh/gcloud/clasp setup, LaunchAgents that are live (and which are deliberately unloaded), and macOS TCC gotchas. Use before running npx/npm/firebase/clasp commands, starting preview servers, installing LaunchAgents, or automating Mac apps (Apple Music, Signal, Keychain).
---

# Anthony's Mac environment

## npx / npm: ALWAYS use the cache workaround

`~/.npm` contains root-owned files, so any plain `npx` fails with EACCES. **Every** npx/npm-exec command must be prefixed:

```
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest deploy --only hosting
```

This blocks every Firebase deploy and clasp run if forgotten. Permanent fix would be `sudo chown -R 501:20 ~/.npm` (needs Anthony's password, he hasn't done it). Node is installed via **nvm** (`~/.nvm/versions/node/<ver>/bin`), not on launchd's PATH; launchd plists must resolve it dynamically.

## Preview / dev servers

`preview_start` resolves names from `/Users/anthony/Projects/.claude/launch.json` (the session cwd), NOT a project subfolder's own launch.json. Add per-project entries to that top-level file. Already registered: `tracker-dev` (5173), `prayer-app` (8082), `worship-duty-app` (8087).

## CLI tooling & accounts

- **gh** at `~/.local/bin/gh` (not Homebrew), logged in as `lovelaceaml-hub`; git email `lovelace.aml@gmail.com`. All repos private by default.
- **gcloud SDK** at `~/google-cloud-sdk`, logged in as `alovelace144@gmail.com`. Long `gcloud compute ssh --command` calls sometimes drop with exit 255, just retry; background processes on VMs need setsid/tmux.
- **Firebase CLI** auth is stored, deploys run non-interactively via `npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest`.
- **clasp** for Google Apps Script: pin `@google/clasp@2.4.2`, same cache prefix; `~/.clasprc.json` persists login. Claude deploys scripts (`clasp push --force`, then `clasp deploy --deploymentId <id>` to keep the /exec URL stable), never hand Anthony the online "Deploy, New version" clicks as the primary path.
- **No Homebrew, no sudo** available in practice. Tools get installed user-level (e.g. Tailscale was built from source into `~/.local/bin`; Java/Temurin at `~/tools/jdk`).
- **Secrets** live in the macOS Keychain (services `zoom-reports`, `google-api`) or Firebase secrets, never plaintext in repos.

## LaunchAgents currently installed and running

- `com.anthony.claudechatarchive` (Claude chat archive, login + every 6h)
- `com.anthony.song-ingest` (Signal song ingest, every 5 min)
- `com.anthony.waple-to-music` (WAPLE to Apple Music import watcher)
- `com.family.budget.cloud-backup` (+ `.backup`, `.tlsproxy`, `.tailscaled`, `.tailscale-serve`), Family budget app stack (network-facing ones may be stopped when "away")
- Browser Shield's three archive agents run on staggered `StartCalendarInterval` times with `RunAtLoad` false, so they don't collide on SQLite
- Video Transcriber helper (127.0.0.1:8765) once Anthony runs its installer

Each job appends heartbeats to `~/Automation/heartbeats.jsonl`; a staleness dashboard lives at `~/Automation/dashboard/`.

### Installed but deliberately NOT loaded

`the-room`, `claude-remote-control`, and `academy-quiz-sync` have LaunchAgents installed but are intentionally unloaded. Never reload or flag them as broken.

## macOS gotchas learned the hard way

- **TCC**: LaunchAgents cannot read `~/Documents`, `~/Desktop`, `~/Downloads`, automation data goes at home level (e.g. `~/Claude Chat Archive`). Files under `~/Music/Music` get "Operation not permitted" when Music is closed, drive Apple Music via AppleScript, never touch its files directly.
- **No system ffmpeg**: video-transcriber symlinks imageio-ffmpeg's binary as `ffmpeg` (`paths.ensure_ffmpeg_on_path()`); anything else calling `ffmpeg` by name needs the same trick.
- **Native Google dialogs** (e.g. Sheets "publish to web" confirm) can't be clicked by browser automation or computer-use, that one click must be handed to Anthony with exact instructions.
- **Chrome extensions** load unpacked at `chrome://extensions` (Developer mode), a click-level step Anthony does himself, per each project's SETUP-GUIDE.
- Anthony's Claude account email is `alovelace144@gmail.com` (differs from the git email, that's intentional).
