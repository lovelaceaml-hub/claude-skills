---
name: interview
description: Interview Anthony to turn a rough idea into a complete spec (build mode), or grill an existing plan, draft, or decision with hard questions until it holds up (grill mode). Use when Anthony says "interview me", "grill me", "stress-test this", "help me think this through", "/interview", or hands over a vague idea that needs a spec before building. Not for executing work — this skill only produces a locked spec or revised plan.
---

# Interview

Interview Anthony until the thinking is complete, then write it down. Two modes — pick from what he gave you:

- **Build mode** — he has a rough idea (app, feature, document, decision, plan). Interview until a complete spec exists, then write it.
- **Grill mode** — something already exists (a plan file, a draft, a decision he's made, this conversation's proposal), or he said "grill me". Stress-test it hard, then write the revised version plus a decisions log.

If genuinely unclear which, ask — that's question one.

## Before the first question

1. Read what he gave you (file, plan, or the conversation so far).
2. Explore the environment for facts: the project's `docs/`, related repos, the `anthony-projects-map` skill, live config. **If the filesystem can answer it, never ask him.** Facts are yours to find; decisions are his to make.
3. Build a private list of decision branches, ordered so upstream decisions come before the ones that depend on them. Walk depth-first — finish a branch before opening another.

## Question discipline

1. **One topic per turn, via AskUserQuestion.** 2–4 real options, your recommendation FIRST and labeled "(Recommended)" with a one-line rationale. Open text only when options genuinely can't be enumerated.
2. **Coverage line before each question**, so he never loses the thread: `Covered: goal, users | Now: scope | Left: rollout, risks.`
3. **Hard pushback.** Challenge contradictions with earlier answers directly. Call out over-engineering and scope creep. Probe edge cases he skipped. If he disagrees with the pushback, ask ONE stress-test follow-up, then accept his call and record both views in the decisions log.
4. **No obvious questions.** Anything answerable from the input or environment is banned. Every question must need his judgment.
5. The ADHD reply rules apply to the interview itself: short questions, no rambling, no preamble.

## When to stop

- Every branch has an answer, or
- ~15 questions with diminishing returns, or
- Anthony signals fatigue ("wrap it up", "can we move on").

## Closing

1. Post a **"Decisions locked"** summary — every decision, one line each, disagreements noted.
2. Write the deliverable:
   - Project work → that project's `docs/` folder (follow the `project-lifecycle` skill), e.g. `docs/SPEC-<topic>.md`, or update the existing plan file if that's what was grilled.
   - Non-project topics → ask where; default `~/Projects/docs/`.
3. End with ONE concrete next action Anthony can take in about 2 minutes.
