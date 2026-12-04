---
name: anthony-mac-environment
description: Quirks and standing infrastructure on Anthony's Mac, Chrome window and monitor coordination, the npx cache workaround, preview servers, gh/gcloud/clasp setup, live and deliberately unloaded LaunchAgents, and macOS TCC gotchas. Use before controlling Chrome, running npx/npm/firebase/clasp commands, starting preview servers, installing LaunchAgents, automating Mac apps, or uploading a local file to a web page.
compatibility: "macOS, Anthony's Mac only"
---

# Anthony's Mac environment

## npx / npm cache prefix

Prefix npx/npm-exec commands with the temp cache path:

```
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest deploy --only hosting
```

Why: `~/.npm` used to contain root-owned files, which broke plain `npx` with EACCES. As of 2026-09-23 `~/.npm` no longer exists (removed in a storage cleanup), so plain npx works again; keeping the prefix is harmless and matches project docs. Node is installed via **nvm** (`~/.nvm/versions/node/<ver>/bin`), outside launchd's default PATH, so launchd plists resolve it dynamically.

## Shell & PATH (cleaned 2026-09-30)

- `~/.zprofile` sets PATH for every login shell, including the `zsh -l` shells apps and agents start: Homebrew, then python.org **3.13** ahead of Homebrew (so `python3`, `pip`, `pip3` are all 3.13, where the packages live), then nvm's default Node (pinned with `nvm alias default 24.18.0`), then `~/.local/bin`. `typeset -U path` drops duplicates. New terminals start in about 0.1s.
- `~/.zshrc` lazy-loads the `nvm` command on first use; `node`/`npm`/`npx` are already on PATH. After installing a newer Node, run `nvm alias default <ver>`. v24.15.0 stays installed because the Plaud MCP is pinned to it.
- History ignores commands typed with a leading space; use that for anything holding a secret.
- **Google Stitch was removed everywhere on 2026-09-30** (MCP configs, Codex marketplace, Keychain item, npm package, `build-polished-apps`). The local browser direction board is the design default.

## Preview / dev servers

`preview_start` resolves names from `/Users/anthony/Projects/.claude/launch.json` (the session cwd), rather than a project subfolder's own launch.json. Add per-project entries to that top-level file. It holds about 21 entries (for example `tracker-dev`, `prayer-app`, `worship-duty-app`, `ai-usage-dashboard`, `mothers-love`, `lv-zion-dev`); read the file for the current list and ports rather than trusting this note.

## CLI tooling & accounts

- **gh** at `~/.local/bin/gh` (not Homebrew), logged in as `lovelaceaml-hub`; git email `lovelace.aml@gmail.com`. All repos private by default.
- **gcloud SDK** at `~/google-cloud-sdk`, logged in as `alovelace144@gmail.com`. Long `gcloud compute ssh --command` calls sometimes drop with exit 255, just retry; background processes on VMs need setsid/tmux.
- **Firebase CLI** auth is stored, deploys run non-interactively via `npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest`.
- **clasp** for Google Apps Script: pin `@google/clasp@2.4.2`, same cache prefix; `~/.clasprc.json` persists login. Claude deploys scripts directly (`clasp push --force`, then `clasp deploy --deploymentId <id>` to keep the /exec URL stable) as the primary path.
- **Homebrew is installed** at `/opt/homebrew` (since about 2026-09-13) and on PATH; it provides ffmpeg, deno, postgresql@16 (stopped 2026-11-03), python@3.14 (kept because the OM RCM `.venv` was built on it; not the `python3` on PATH), sqlite, supabase, git-lfs and others. Elevated commands (`sudo`) need Anthony's password. Java/Temurin is user-level at `~/tools/jdk`.
- **Tailscale** is the Tailscale app (system extension). Scripts and launchd jobs call its CLI wrapper `/usr/local/bin/tailscale`, because under launchd the app's own binary (`/Applications/Tailscale.app/Contents/MacOS/Tailscale`) exits 0 without printing `status --json` output. The old hand-built userspace copy (Jul 7, made for Family Budget when there was no admin access; its tailnet device was "family-budget") was removed on 2026-10-01.
- **Two OneDrive apps, both needed (not duplicates):** `OneDrive.app` (`com.microsoft.OneDrive`) syncs the Personal account; `OneDrive 2.app` (App Store, `com.microsoft.OneDrive-mac`) syncs the OptimuMedicine work account (`~/Library/CloudStorage/OneDrive2-OptimuMedicine`). Keep both apps and both login items.
- **Secrets** live in the macOS Keychain (services `zoom-reports`, `google-api`) or Firebase secrets rather than plaintext in repos.

## LaunchAgents loaded (checked with `launchctl list` on 2026-11-04)

Run `launchctl list | grep -E 'anthony|lvzion|family|wmcacademy'` for the live truth; Watchman, using the manifest `/Users/anthony/.claude/scripts/fleet-manifest.json`, is the authority on which jobs are expected.

- **AI tooling:** `ai-usage-collector`, `ai-usage-app`, `ai-usage-claude-refresh`, `ai-system-audit` (monthly), `docs-scout-daily`, `docs-scout-weekly`, `github-check`, `session-log-archive` (Sundays 2:15 AM, encrypted, Drive only)
- **Apps and helpers:** `personal-plaud`, `link-router`, `menu-launchers`, `household-budget-dashboard`, `mymemo-helper`, `mymemo-online-mission`, `video-transcriber` (on demand, 127.0.0.1:8766, because browser-shield holds 8765), `browser-shield.helper` plus two archive jobs (`refresh-archive`, `watv-emergency-archive`)
- **Church and work data:** `song-ingest`, `waple-to-music`, `church-announcements`, `church-announcements-summary`, `church-data-backup` (3:30 AM), `mac-data-backup` (4:30 AM, Mac's own data to Drive, plain files; work data only in Work/OptimuMedicine), `zoom-reports`, `om-reporting-ingest`, `com.wmcacademy.filepull` (saves to Drive `Church/WMC Academy/Lesson Library` via `WMC_WORKSPACE` in its plist), `wmc-sabbath-weekly` (Mondays 10 AM, downloads the current week's Sabbath School with the WMC Academy app's saved sign-in, runs `/usr/bin/python3` directly because only it may read the app's container; see `~/Automation/wmc-academy/README.md`)
- **Housekeeping:** `watchman`, `watchman-disk`, `file-organizer-scan`

All `com.anthony.*` unless named in full.

Each job appends heartbeats to `~/Automation/heartbeats.jsonl`; a staleness dashboard lives at `~/Automation/dashboard/`.

### Installed and intentionally unloaded

Retired 2026-11-03 or 2026-11-04 (intentionally unloaded): `personal-flow`, `preaching-companion`, `refresh-watv-truth`, `fleet-health`, `projects-map`, `claudechatarchive`. Homebrew Postgres is stopped too.

`the-room`, `claude-remote-control`, and `academy-quiz-sync` have LaunchAgents installed and are intentionally unloaded. Leave them unloaded unless requested, and treat them as healthy.

### Background Activity naming (macOS System Settings)

macOS Ventura and newer labels background items in System Settings > General > Login Items & Extensions using the basename of `Program` or `ProgramArguments[0]`.

- Use a dedicated, cleanly named launcher script in `~/Automation/launchers/<Descriptive Name>` (such as `Song Ingest`, `Fleet Health`, `Claude Chat Archive`) as `ProgramArguments[0]` in a LaunchAgent plist rather than generic interpreters (`/bin/bash`, `/bin/sh`, `/bin/zsh`, `python3`, `node`), which macOS would label as "bash", "sh", or "zsh". Make the launcher executable (`chmod +x`) and have it run the underlying script or command with `exec /bin/bash ...` so macOS displays a clear, recognizable name in "Allow in the Background".

## Concurrent Chrome windows and monitors (Anthony, 2026-11-17)

His words: "Just use different chrome windows and different monitor"

- Use separate task windows for concurrent browser work, and put this agent's own window on another available monitor. Keep the established Chrome profile and tab-group defaults.
- Check the available displays before moving a window. Leave other agents' windows, forms and dialogs alone.
- Separate windows and monitors allow independent DOM work to continue. They still share one mouse, keyboard focus and native dialogs, so coordinate only short native click-and-type steps when needed, rather than pausing all browser work.

## Browser file uploads (Anthony, 2026-09-25)

Try these automated upload routes first; if none succeed, hand Anthony the exact absolute path and click steps along with which routes failed.

1. **Reuse first:** if the site already holds the file (for example Google Flow's Uploads list from an earlier project), pick it from there.
2. **Claude: Chrome extension `mcp__claude-in-chrome__file_upload`.** Runs in the background in Anthony's own Chrome with no mouse takeover. Verified 2026-09-25: a 348,219 byte JPEG arrived intact.
   - Copy the file into the chat's scratchpad first. Paths under the Google Drive mount (`/Users/anthony/Library/CloudStorage/...`) return unreadable errors.
   - 10 MB combined per call.
   - Find the `<input type="file">` with `find` or `read_page` and pass its ref directly (clicking the upload button opens a native Mac file window outside the browser tool).
   - Chrome needs an active sign-in on the site; signing in is Anthony's step.
   - Delete the scratchpad copy afterward.
3. **"Control your Mac" connector (`mcp__Control_your_Mac__osascript`) on the Claude pane's file window.** Verified 2026-09-25 (two PNGs into Google Flow). Copy the file to a local, non-Drive path first. Activate Claude (`tell application "Claude" to activate`), click the page's upload control with the browser tools, poll System Events until `window 1` of process "Claude" has a sheet, then keystroke Cmd+Shift+G, the absolute path, Return, Return. Check that Claude is frontmost before each keystroke, and re-activate the app Anthony was using afterward. It takes over the screen for a few seconds.
4. **Codex's browser.** In the Codex app on 2026-09-24, Codex attached files to Flow with Playwright `waitForEvent('filechooser')` then `setFiles([...])`. `codex exec` (the `codex-dispatch` path) has no browser tool (verified 2026-09-25). Use the interactive Codex app for this route.
5. **Known limitations:** Claude's built-in browser pane (`mcp__Claude_Browser__*`) has no upload action; computer-use cannot operate the Claude app's own file window; pasting an image into ElevenLabs in the pane failed.
6. If all automated routes fail, give Anthony the exact absolute path and click steps.

## macOS gotchas learned the hard way

- **TCC**: LaunchAgents cannot read `~/Documents`, `~/Desktop`, `~/Downloads`, so automation data goes at home level (e.g. `~/Automation`). Files under `~/Music/Music` return "Operation not permitted" when Music is closed, so drive Apple Music via AppleScript instead of touching its files directly.
- **ffmpeg** is now available from Homebrew (`/opt/homebrew/bin/ffmpeg`). Video Transcriber still symlinks imageio-ffmpeg's binary (`paths.ensure_ffmpeg_on_path()`), which matters under launchd, where `/opt/homebrew/bin` is not on PATH.
- **Native Google dialogs** (e.g. Sheets "publish to web" confirm) can't be clicked by browser automation or computer-use; hand that click to Anthony with exact instructions.
- **Chrome extensions** load unpacked at `chrome://extensions` (Developer mode), a click-level step Anthony does himself, per each project's SETUP-GUIDE.
- Anthony's Claude account email is `alovelace144@gmail.com` (differs from the git email, that's intentional).
