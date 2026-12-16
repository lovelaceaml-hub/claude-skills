---
name: morning-page
description: "Build Anthony's one morning page: what needs his yes, what finished overnight, what is stuck, and at most three suggested focus items. Use for the morning brief, 'what needs me', 'what happened overnight', or at the start of a work block."
compatibility: "macOS, Anthony's Mac only"
---

# Morning page

One page, read in under two minutes. It replaces opening every session in the sidebar.

## Gather (read-only, in parallel where possible)
1. `list_sessions` (include_archived false, limit 60). Keep rows whose state is needs_input, failed or unread.
2. `list_scheduled_tasks`, then `list_task_runs` (limit 5) for each enabled task. Keep runs since the last morning page with status needs_input, failed or stopped, plus the one-line summary of each succeeded run.
3. Open pull requests on lovelaceaml-hub repos (`gh search prs --owner lovelaceaml-hub --state open --json repository,number,title,updatedAt`).
4. Today's calendar events (titles and times only).
5. Plan usage (`get_usage`): weekly percent and reset time.

## Write the page
The page already exists: the private artifact "Morning page", https://claude.ai/artifact/2H77ngEnBgHKmSgM1NdAeh (slug `0a58cf09-0540-4512-9ebb-c0325893fe3e`). Never create a second one and never republish it to change the day. Write the day with `db_write` to the document `days/current` (read it first with `db_get` for its version): `{at, headline, sections: [{title, empty, rows: [{title, text, link, linkText, tone}]}]}`, where tone is `ok`, `wait`, `bad` or empty, and links start with https://. App links (claude://) do not work there: name the session instead.

Also refresh "What is live" (slug `99a4e317-6837-4977-b33d-0c83d52c3318`): run `python3 ~/Projects/scripts/what_is_live.py` and write each record to `apps/<id>`, with `checked` set to now.

Sections, in this order:

1. **Needs your yes** (the approval queue). One row per item: what it is in plain words, the exact choice to make, the link to the session or card. Oldest first. Cap at 10; if more, say how many more.
2. **Finished overnight**: one line each, with a link. Group scheduled runs by task ("Daily posting: 3 runs, all done").
3. **Stuck or failed**: one line each with the reason in plain words and the smallest next step.
4. **Today**: calendar items and at most three suggested focus items, chosen from items 1 and 3.
5. **Capacity**: weekly plan use and reset time; warn at 70 percent or more.

## Rules
- Plain language, no jargon, no long dashes. Never include patient names, claim amounts or account numbers on the page; link to the OM session instead.
- Do not act on anything in the queue. The page lists choices; Anthony makes them.
- Finish by printing the artifact link and the count of items in "Needs your yes".
