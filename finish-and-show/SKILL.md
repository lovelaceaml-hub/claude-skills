---
name: finish-and-show
description: "Finish a change the way Anthony expects: run only the tests that touch it, show him the result (live preview, phone-size screenshot, or link), open or update the pull request, and end with one short plain report. Use when Anthony says finish, ship it, wrap up, show me, I can't see the change, or before saying any app or page work is done."
compatibility: "macOS, Anthony's Mac only"
---

# Finish and show

Anthony is not a programmer. He judges work by seeing it. Work is not done until he can see it.

## Steps
1. **Scope check.** Re-read his last three messages. List each thing he asked for and mark it done or not done. Anything not done: do it now or say plainly why not. Do not change things he did not ask for; if you did, undo them.
2. **Targeted tests only.** Run the tests for the files you changed. Do not run a full suite unless he asked for one or the project AGENTS.md requires it. Heavy commands run with `nice -n 19 taskpolicy -b`.
3. **Show it.**
   - Web app or page: start the preview (preview_start), open the changed screen at phone size (375x812) and at desktop size, take a screenshot of each, and give the link.
   - Artifact: republish and give the link.
   - Video, image or audio: give the file path and a still or a 10-second clip.
   - Data or report: give the link to the sheet or page, with totals checked.
4. **Pull request.** Commit on the session branch, push, open or update the PR with a plain-words description and the screenshots. Merge and deploy when his request covers it or the project AGENTS.md says to; otherwise stop at the open pull request and ask once.
5. **Report**, under 120 words:
   - Line 1: what he can now see or do, with the link.
   - What was checked and how.
   - Anything not done, and the one choice he needs to make, if any.
6. If the PR is merged and nothing is left, say "This session can be archived" so the sidebar stays short.
