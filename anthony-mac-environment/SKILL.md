---
name: anthony-mac-environment
description: Quirks and standing infrastructure on Anthony's Mac, the npx cache workaround, where preview servers are configured, gh/gcloud/clasp setup, LaunchAgents that are live (and which are deliberately unloaded), and macOS TCC gotchas. Use before running npx/npm/firebase/clasp commands, starting preview servers, installing LaunchAgents, automating Mac apps (Apple Music, Signal, Keychain), or uploading a local file to a web page (Google Flow, ElevenLabs, any file picker).
---

# Anthony's Mac environment

## npx / npm: ALWAYS use the cache workaround

`~/.npm` contains root-owned files, so any plain `npx` fails with EACCES. **Every** npx/npm-exec command must be prefixed:

```
npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest deploy --only hosting
```

Why: `~/.npm` used to contain root-owned files, which broke plain `npx` with EACCES. As of 2026-09-23 `~/.npm` no longer exists (removed in a storage cleanup), so plain npx would likely work again; keep the prefix anyway, it is harmless and every project doc assumes it. Node is installed via **nvm** (`~/.nvm/versions/node/<ver>/bin`), not on launchd's PATH; launchd plists must resolve it dynamically.

## Preview / dev servers

`preview_start` resolves names from `/Users/anthony/Projects/.claude/launch.json` (the session cwd), NOT a project subfolder's own launch.json. Add per-project entries to that top-level file. It holds about 21 entries (for example `tracker-dev`, `prayer-app`, `worship-duty-app`, `ai-usage-dashboard`, `mothers-love`, `lv-zion-dev`); read the file for the current list and ports rather than trusting this note.

## CLI tooling & accounts

- **gh** at `~/.local/bin/gh` (not Homebrew), logged in as `lovelaceaml-hub`; git email `lovelace.aml@gmail.com`. All repos private by default.
- **gcloud SDK** at `~/google-cloud-sdk`, logged in as `alovelace144@gmail.com`. Long `gcloud compute ssh --command` calls sometimes drop with exit 255, just retry; background processes on VMs need setsid/tmux.
- **Firebase CLI** auth is stored, deploys run non-interactively via `npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest`.
- **clasp** for Google Apps Script: pin `@google/clasp@2.4.2`, same cache prefix; `~/.clasprc.json` persists login. Claude deploys scripts (`clasp push --force`, then `clasp deploy --deploymentId <id>` to keep the /exec URL stable), never hand Anthony the online "Deploy, New version" clicks as the primary path.
- **Homebrew is installed** at `/opt/homebrew` (since about 2026-09-13) and on PATH; it provides ffmpeg, deno, postgresql@16 (with its own LaunchAgent), python@3.14, sqlite, supabase and others. **No sudo** without Anthony's password. Older tools were installed user-level and stay there (Tailscale built from source into `~/.local/bin`; Java/Temurin at `~/tools/jdk`).
- **Secrets** live in the macOS Keychain (services `zoom-reports`, `google-api`) or Firebase secrets, never plaintext in repos.

## LaunchAgents loaded (checked with `launchctl list` on 2026-09-23)

Run `launchctl list | grep -E 'anthony|lvzion|family|wmcacademy'` for the live truth; the fleet health check (`com.anthony.fleet-health`, manifest `/Users/anthony/.claude/scripts/fleet-manifest.json`) is the authority on which jobs are expected.

- **AI tooling:** `ai-usage-collector`, `ai-usage-app`, `ai-usage-claude-refresh`, `ai-system-audit` (monthly), `fleet-health`, `projects-map`, `claudechatarchive`, `docs-scout-daily`, `docs-scout-weekly`
- **Apps and helpers:** `personal-flow`, `personal-plaud`, `left-bar`, `preaching-companion`, `video-transcriber` (127.0.0.1:8765), `browser-shield.helper` plus three staggered archive jobs (`refresh-archive`, `refresh-watv-truth`, `watv-emergency-archive`)
- **Church and work data:** `song-ingest`, `waple-to-music`, `church-announcements`, `church-announcements-summary`, `church-data-backup`, `zoom-reports`, `om-reporting-ingest`, `com.wmcacademy.filepull`
- **Housekeeping:** `watchman`, `watchman-disk`, `file-organizer-scan`, `com.family.budget.cloud-backup` (the other Family Budget agents were removed)

All `com.anthony.*` unless named in full.

Each job appends heartbeats to `~/Automation/heartbeats.jsonl`; a staleness dashboard lives at `~/Automation/dashboard/`.

### Installed but deliberately NOT loaded

`the-room`, `claude-remote-control`, and `academy-quiz-sync` have LaunchAgents installed but are intentionally unloaded. Never reload or flag them as broken.

## Browser file uploads (Anthony's rule, 2026-09-25)

Never hand Anthony a file-picker click until these routes have failed, then tell him which ones failed.

1. **Reuse first:** if the site already holds the file (for example Google Flow's Uploads list from an earlier project), pick it from there.
2. **Claude: Chrome extension `mcp__claude-in-chrome__file_upload`.** Runs in the background in Anthony's own Chrome with no mouse takeover. Verified 2026-09-25: a 348,219 byte JPEG arrived intact.
   - Copy the file into the chat's scratchpad first. Paths under the Google Drive mount (`/Users/anthony/Library/CloudStorage/...`) are refused as unreadable.
   - 10 MB combined per call.
   - Find the `<input type="file">` with `find` or `read_page` and pass its ref. Never click the upload button: that opens a Mac file window no tool can see.
   - Chrome must be signed in to the site; signing in is Anthony's step.
   - Delete the scratchpad copy afterward.
3. **Codex's browser.** In the Codex app on 2026-09-24, Codex attached files to Flow with Playwright `waitForEvent('filechooser')` then `setFiles([...])`. Not yet verified when a Claude chat hands the step over through `codex-dispatch`; test before relying on it.
4. **Dead ends, do not retry:** Claude's built-in browser pane (`mcp__Claude_Browser__*`) has no upload action; computer-use cannot operate the Claude app's own file window; pasting an image into ElevenLabs in the pane failed; serving a private file from a local web server for a remote page to fetch is blocked by the permission classifier.
5. Only then ask Anthony, with the exact absolute path and click steps.

## macOS gotchas learned the hard way

- **TCC**: LaunchAgents cannot read `~/Documents`, `~/Desktop`, `~/Downloads`, automation data goes at home level (e.g. `~/Claude Chat Archive`). Files under `~/Music/Music` get "Operation not permitted" when Music is closed, drive Apple Music via AppleScript, never touch its files directly.
- **ffmpeg** is now available from Homebrew (`/opt/homebrew/bin/ffmpeg`). Video Transcriber still symlinks imageio-ffmpeg's binary (`paths.ensure_ffmpeg_on_path()`), which matters under launchd, where `/opt/homebrew/bin` is not on PATH.
- **Native Google dialogs** (e.g. Sheets "publish to web" confirm) can't be clicked by browser automation or computer-use, that one click must be handed to Anthony with exact instructions.
- **Chrome extensions** load unpacked at `chrome://extensions` (Developer mode), a click-level step Anthony does himself, per each project's SETUP-GUIDE.
- Anthony's Claude account email is `alovelace144@gmail.com` (differs from the git email, that's intentional).
