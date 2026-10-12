---
name: live-app-release
description: Release, promote, or roll back a change to a project that already has a live URL. Use whenever working on, changing, fixing, redesigning, or deploying an app or site that is already live, and whenever the words release, promote, roll out, new version, preview, or next channel come up.
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

# Live app release

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

This skill governs the branch, release, and rollback steps for any project with a live URL. It does not cover building the feature itself: read `project-lifecycle` before starting the change and run `finish-and-verify` after the release ships.

## When this applies

Any project with a live URL, on either host Anthony uses today:

- **Firebase Hosting**: exhibition-tours, lv-zion-service, morning-prayer-app, new-song-app, operational-excellence-learning, study-room-scheduler, wm-groupme-prayer-post, worship-duty-app. Archived (read-only on GitHub since 2026-10-01, sites still live; run `gh repo unarchive` first if one ever needs a change): exhibition-tours, lv-zion-service, new-song-app, operational-excellence-learning, odd-little-machines, season-map. Their folders are in `$PROJECTS_ROOT/Archive`.
- **Vercel with Next.js**: Family budget, academy-quiz-app, lv-mission-app, mothers-love, odd-little-machines, preaching, season-map.

Confirm the project's current live URL and host in its own README or `AGENTS.md` before acting; this list is the roster, not the source of truth for a given deploy command.

## Branch rule

Main is what is live. Every change starts on a branch, `change/<short-name>` or the plan's lane branch, never on main. Nothing deploys from main, and nothing merges to main, until a release mode is chosen for that change. Preserve this even for a one-line fix.

## The release question

When Anthony requests a production release and there is no visible UI change,
do not deploy a user-facing branch or "next" preview for review. Use full
replacement without asking him to choose between release modes, and follow the
normal production safeguards. This rule does not itself authorize a release;
the release must be explicitly requested. Required automated, read-only
preflight checks still apply.

When the change is ready to ship, put this question to Anthony, worded this way, before touching production:

> "Ready to release. Full replace (merge to main, deploy production now) or opt-in switch (deploy this branch beside production at a next URL, with a pop-up letting people choose to try it or stay)? I recommend [full replace / opt-in switch] here."

Recommend the opt-in switch for an app real people use day to day. Recommend full replace for a personal tool with no other users. State the recommendation; let Anthony pick either mode regardless of the recommendation.

## Compatibility gate before offering mode B

Mode B needs the two versions to share one backend and one data shape. Before offering it, check:

- The change makes no breaking schema change, no breaking Firestore/Firestore-rules change, and no breaking API or database-shape change against the live data.
- Both the branch build and the production build read and write the same collections, tables, and fields the same way.

If either check fails, offer mode A only, and say plainly that mode B is unavailable because the two versions could not safely share live data.

## Mode B mechanics

1. Deploy the branch to a stable "next" surface beside production, not production itself: a Firebase preview channel named `next`, or a Vercel alias like `<project>-next.vercel.app`. See `references/release-commands.md` for exact commands.
2. Add or enable the pop-up on the **production** build (the currently live version), using `references/banner-vanilla.html` for a Firebase-hosted vanilla PWA or `references/banner-next.tsx` for a Vercel Next.js app.
3. The pop-up is a small dismissible bar at the bottom of the screen reading "A new version is ready," with two buttons: "Try the new version" and "Stay on this version." It remembers the choice in localStorage: "try" forwards every visit to the next URL until the person uses the "Back to the current version" link; "stay" hides the pop-up for 7 days.
4. The next build carries a one-line "Back to the current version" link that clears the stored choice and returns to production.
5. Leave both versions live and pointed at the same backend until Anthony chooses to promote or roll back.

## While a next version is live

- **Urgent fix to production:** make it on its own `change/` branch from main and ship it in mode A, then merge main into the next branch and redeploy the next surface. Otherwise promoting next later silently undoes the fix.
- **Promote what Anthony tried:** before promoting, confirm the branch about to merge is the same commit the next surface is serving. Anything changed after he tried it goes out to the next surface first.
- **Split a data change to keep mode B possible:** when the compatibility gate fails, first add the new field or collection beside the old one (both builds keep working), move the app to it, and remove the old one only after the promote has settled.
- **The next surface writes real data:** it shares the live backend, so never seed, reset, or bulk-edit data through it without Anthony's OK.

## Promote checklist (mode B to mode A)

1. Confirm the next build has been live long enough for Anthony to have seen real use, and that no data issue has appeared.
2. Merge the branch to main.
3. Deploy production from main using the project's normal deploy command (never a bare `firebase deploy`; see `references/release-commands.md`).
4. Remove the pop-up from the production build, or gate it off.
5. Delete the Firebase preview channel, or remove the Vercel next alias.
6. Confirm the live URL serves the promoted build and the old "stay" localStorage choice no longer matters.

## Rollback checklist

1. If only the next surface shipped (mode B, not yet promoted): delete the preview channel or remove the next alias. Production is untouched; nothing to undo there.
2. If mode A already merged and deployed: on Vercel run `npx vercel rollback` to the prior deployment (no rebuild); on Firebase redeploy the prior production commit with the project deploy command. Confirm the live URL serves the prior build.
3. Confirm the backend and data are unaffected; if the change touched schema or rules, confirm those are reverted too, or confirm they are backward compatible with the reverted app build.
4. Tell Anthony plainly what is live now and what, if anything, still needs cleanup.

## Chaining with other skills

- Run `project-lifecycle` before this skill, to build and document the change itself.
- Run `finish-and-verify` after the release ships, for verification, documentation updates, and backup.
- The completion report for any release names which mode shipped (A or B) and both URLs involved: the live production URL, and, for mode B, the next URL.
