---
name: wm-social-automations
description: The two Las Vegas Work Mission social automations, the nightly GroupMe prayer-gathering post (Firebase function, live, including reading, PWP and mentions) and the Signal preaching sign-up poll (signal-cli on a GCP VM, stalled since 2026-07-16). Use for anything about the GroupMe bot, the Signal poll, signal-cli, or that GCP VM.
compatibility: "macOS, Anthony's Mac only"
---

# WM social automations

Two standalone private repos in `~/Projects` (docs in each repo's `docs/`). Background: Signal has no official bot API (hence the VM); GroupMe has a bot API (hence cloud-only).

## 1. GroupMe prayer post, LIVE

Repo `wm-groupme-prayer-post`. Firebase Cloud Function **`wmGroupmePost`** in project **`lv-wm-prayer`** (Blaze), deployed with `--only functions` (never full deploy, see `lv-zion-firebase-apps` for why this project is shared).

- Runs nightly **7 PM Pacific**, posts about the *next* day's 7 AM prayer gathering.
- Reads morning-prayer-app's Firestore: `mpg_schedule` / `mpg_overrides` (`PRAY DAILY APP` = holiday, `VOLUNTEER` = open slot), `zoomUrl` in `mpg_app/settings`; dedupes via `mpg_sent`.
- Post = host + the full Zoom block read at runtime from the automation's provider-managed configuration + the approved closing line. Never copy the meeting ID or passcode into this skill, documentation, or logs.
- **Weekly view logic** in `composePost()`: Sun to Thu posts append "📅 Rest of this week" (through Fri); Friday's run posts "📅 Hosts next week" (Mon to Fri, **no Zoom block**); Saturday posts nothing.
- **Reading, PWP and @mentions (added Jul 2026) are live.** Anthony ran the setup script; these features are deployed and posting, not pending:
  - Featured day's Bible reading + link (`mpg_schedule.reading`/`readingUrl`); weekly PWP goals on every daily post + the monthly theme once a week on the Sunday post, as one plain no-emoji section (from `mpg_app/pwp.weeks[]`, picked by `startDate..endDate` containing the day). Friday shows *next* week's goals.
  - Host names post as **real GroupMe @mentions** (`buildMentions()`): reads group members via the access token, matches name (title-stripped, needs first+last, unmatched goes to plain text), builds a `mentions` attachment with **code-point loci** (emoji in the post, so `String.length`/UTF-16 would shift tags). Featured host on daily posts; every host on the Friday look-ahead.
  - Secret **`GROUPME_ACCESS_TOKEN`** is stored (was NOT previously stored, the old claim here was wrong; only `GROUPME_BOT_ID` existed before). Function still posts if it's missing.
  - **Picture + @mentions setup = `scripts/Set Up WM Bot.command`** (wraps `scripts/setup-wm-bot.mjs`). GroupMe has **no edit-bot API**, so the picture is attached by creating a NEW bot (new Bot ID) and destroying the old; the script tests in the test group first, saves the two secrets, deploys, rolls back on failure. Anthony ran it himself (that was the deploy authorization).
  - **Cleanup noted, not yet done:** the GroupMe pause guard added 2026-08-04 in `functions/index.js` self-expired on 2026-08-09 and is now dead code.
- Firebase CLI on this Mac has **no `firebase` binary**, always `npm_config_cache=/tmp/npm-cache npx -y firebase-tools@latest ...` (see `anthony-mac-environment`).
- Bot: **"WM Assistant"**, old id `cf0494e26c4efaebe017b975c0` (**changes when the setup script re-creates the bot for the picture**), posts to the real group "🌐 Prophets United! (IWBA/IUBA)" (group_id `112236567`). Test group for dry runs: `111990163`.
- Safe testing: `wmGroupmePostPreview?date=YYYY-MM-DD` is a read-only endpoint returning the full composed post (+ `mentions` spans) for any date, use it instead of real posts. Reflects only *deployed* code.

- **Related, not part of these two:** `~/tools/church-announcements` forwards Official Notice posts to the Peacemakers GroupMe chats as Anthony (his own token, Keychain item `church-forwarding-groupme`, copied from this project's `GROUPME_ACCESS_TOKEN` secret by `setup/Store GroupMe Token.command`), only on his yes in the Signal "Church Forwarding" chat. Rotating the GroupMe token here means re-running that script.

## 2. Signal preaching poll, stalled

Repo `wm-preaching-signal-poll`. Posts a multi-select Signal poll (8 slots, 4:00 to 7:30 PM, dated `M/D` title) at **9 PM Pacific the night before each Mon to Thu** preaching day (cron `0 21 * * 0-3`).

- **No commit since 2026-07-16.** This is stalled, not nearly done: the remaining steps below are unstarted and untouched for seven-plus weeks.
- **VM**: GCP project `gen-lang-client-0688468603` (NOT a wm-signal project), instance `instance-20260709-073235`, zone `us-west1-b`. Access: `gcloud compute ssh` as user `anthony` (SDK at `~/google-cloud-sdk`, account alovelace144@gmail.com). Long `--command` ssh calls can drop with 255, retry; background processes need setsid/tmux.
- **signal-cli 0.14.5 + Java 25 required** (0.13.x fails linking with "Invalid ACI!"; make Java 25 the default via update-alternatives). Binary at `/usr/local/bin/signal-cli`, linked to **+17024201391** (posts appear under that number's name).
- Project is at `~/wm-preaching-signal-poll` on the VM; `config/config.sh` is set. Dry run: `DRY_RUN=1 scripts/send-preaching-poll.sh`. A test poll to the "WM Poll Test" group already worked end-to-end.
- **Remaining steps to go live** (in order): (1) Anthony's poll-content tweaks, (2) switch `GROUP_ID` in config to LV Male Youth Adults (`97/HFY4zqpVTTIH7W058SH+rPgXiSeB/h5Tp1IgBP2g=`), (3) install `crontab.txt` on the VM. Skip dates go in `config/skip-dates.txt`.
