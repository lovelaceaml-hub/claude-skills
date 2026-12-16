---
name: anthony-mac-environment
description: "Quirks and standing infrastructure on Anthony's Mac: shell/PATH, preview servers, gh/gcloud/firebase/clasp setup, LaunchAgents, Chrome multi-window coordination, file uploads, and macOS TCC gotchas."
compatibility: "macOS, Anthony's Mac only"
---

# Anthony's Mac Environment

## Shell & PATH
- `~/.zprofile` sets PATH for all login shells (`zsh -l`): Homebrew (`/opt/homebrew`), python.org **3.13** ahead of Homebrew (so `python3`/`pip` use 3.13), nvm default Node (`v24.18.0`), `antigravity-ide/bin`, `~/google-cloud-sdk`, and `~/.local/bin`. `typeset -U path` drops duplicates.
- `~/.zshrc` lazy-loads `nvm` and gcloud completion. History ignores commands with a leading space (use for secrets).
- Prefix `npx` commands with `npm_config_cache=/tmp/npm-cache` if `~/.npm` cache issues occur; launchd plists resolve nvm Node dynamically since launchd lacks nvm on PATH.

## Preview / Dev Servers
- `preview_start` resolves names from `/Users/anthony/Projects/.claude/launch.json`. Read that file for current server names and ports.

## CLI Tooling & Accounts
- **gh**: `~/.local/bin/gh`, logged in as `lovelaceaml-hub`. Git email: `281993171+lovelaceaml-hub@users.noreply.github.com` (private repos by default).
- **gcloud**: `~/google-cloud-sdk`, logged in as `alovelace144@gmail.com`. Retry long `gcloud compute ssh` calls if they drop with exit 255; use `setsid`/`tmux` for background VM processes.
- **Firebase CLI**: `npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest` (non-interactive auth stored).
- **clasp**: not on PATH; run it with `npx -y @google/clasp@2.4.2` (`~/.clasprc.json` persists login). Deploy with `clasp push --force`, then `clasp deploy --deploymentId <id>` to keep the `/exec` URL stable.
- **Homebrew**: `/opt/homebrew` (ffmpeg, deno, python@3.14 at `/opt/homebrew/bin/python3.14` used by `~/OM - Revenue Cycle Management` `.venv`, sqlite, supabase, git-lfs). Java/Temurin is user-level at `~/tools/jdk`.
- **Tailscale**: Call `/usr/local/bin/tailscale` in scripts and launchd jobs (the app binary exits 0 without output under launchd).
- **OneDrive**: `/Applications/OneDrive 2.app` serves both `OneDrive-Personal` and `OneDrive2-OptimuMedicine`; keep it intact.
- **Secrets**: Stored in macOS Keychain or Firebase/Vercel secret stores, never plaintext in repos.
- **Claude account email**: `alovelace144@gmail.com` (intentionally distinct from git email).

## LaunchAgents
- Live truth: `launchctl list | grep -E 'anthony|lvzion|family|wmcacademy'`.
- Expected jobs: `~/Projects/watchman/config/expected.json` (what Watchman checks; it writes `~/Automation/fleet-status.json`). `~/.claude/scripts/fleet-manifest.json` is retired. Heartbeats log to `~/Automation/heartbeats.jsonl`.
- Intentionally unloaded: `com.anthony.claude-remote-control`, `com.lvzion.academy-quiz-sync`. Leave unloaded unless requested.
- Removed: `com.anthony.file-organizer-scan` and `com.anthony.video-transcriber` were retired and removed.
- **Background Activity naming**: Use an executable launcher script in `~/Automation/launchers/<Descriptive Name>` as `ProgramArguments[0]` (instead of `/bin/bash` or `python3`) so macOS System Settings displays a recognizable name.

## Chrome Windows & File Uploads
- **Concurrent Chrome**: Use separate task windows on separate available monitors; leave other agents' windows and dialogs alone. Coordinate only short native click-and-type steps when sharing mouse/keyboard focus.
- **Browser file uploads**:
  1. Reuse the file if the site already has it uploaded.
  2. Prefer Chrome extension `file_upload` directly on `<input type="file">` (copy files off Google Drive mount to a local scratch path first; 10 MB limit; delete scratch copy afterward).
  3. Fallback: OS AppleScript (`Cmd+Shift+G` on the file sheet) or Codex Playwright `waitForEvent('filechooser')` -> `setFiles([...])`.
  4. If the browser route is refused, use computer control (drag from Finder or the app's own picker). Never put the file at a public URL as a workaround without asking Anthony first.
  5. If all automated routes fail, give Anthony the exact absolute path and click steps.

## macOS Gotchas
- **TCC**: LaunchAgents cannot read `~/Documents`, `~/Desktop`, or `~/Downloads`; keep automation data at home level (e.g. `~/Automation`). Drive Apple Music via AppleScript rather than touching `~/Music/Music` files directly.
- **ffmpeg under launchd**: `/opt/homebrew/bin` is not on launchd PATH; pass the full path `/opt/homebrew/bin/ffmpeg` or symlink it.
- **Native Google dialogs & unpacked Chrome extensions**: Cannot be clicked by automation; hand Anthony the exact click steps.
