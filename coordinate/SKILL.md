---
name: coordinate
description: "Run a big job as a coordinator: split it into independent lanes, start each lane in its own cloud session (or local session when it needs this Mac), track them, and report only what needs Anthony. Use when Anthony says run in parallel, use multiple agents, you're the coordinator, or hands over a multi-part plan."
compatibility: "macOS, Anthony's Mac only (start_session and list_sessions are desktop-app tools)"
---

# Coordinate

The coordinator plans and checks; it does not do lane work itself.

## Steps
1. Split the job into lanes that do not edit the same files. For each lane write: goal, files or area, done-when, and whether it needs this Mac (Chrome profiles, OneDrive, Keychain, simulators). Show the lane list in five lines or fewer.
2. Start lanes. Cloud by default (`start_session` with a cloud target); local only when the lane needs this Mac. At most 4 local lanes at once on this 16 GB Mac; queue the rest.
3. Give every lane the same closing rules: test only what it changed, show the result (finish-and-show), open a PR, leave merging and deploying to the coordinator, never send messages to people.
4. Check lanes with `list_sessions` (linked true) when notified, not on a timer loop. Answer lane questions yourself when the answer is in the plan; pass to Anthony only choices that change the outcome or need his authority.
5. When every lane is done: one report with a table (lane, result link, PR, needs Anthony?), then archive the finished lane sessions.
