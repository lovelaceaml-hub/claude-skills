---
name: interview
description: Interview Anthony to turn a rough idea into a complete spec (build mode), or grill an existing plan, draft, or decision with hard questions until it holds up (grill mode), including planning sessions that must end in a locked, attacked plan before implementation starts. Use when Anthony says "interview me", "grill me", "stress-test this", "help me think this through", "/interview", hands over a vague idea that needs a spec before building, or starts a planning session that needs to produce a plan file. Not for executing work, this skill only produces a locked spec or revised plan.
compatibility: "Cloud-safe: Claude Code on the Mac, cloud sessions, routines and claude.ai. Steps that need the Mac are marked and skipped in the cloud."
---

# Interview

**Where you are running.** On Anthony's Mac, `$PROJECTS_ROOT` is `$HOME/Projects`, and the `$HOME/.claude`, `$HOME/.codex` and `$HOME/.agents` paths in this skill exist. If `$HOME/Projects` does not exist, you are in a cloud session or a routine: `$PROJECTS_ROOT` means the cloned repository (the projects-index clone for index files), use repository-relative paths, skip any step that needs the Mac (`$HOME/.claude` scripts, Codex, Antigravity, the Keychain, launchd, local dashboards), and say what you skipped.

Interview Anthony until the thinking is complete, write it down, and attack it before calling it done. Two modes, pick from what he gave you:

- **Build mode**, he has a rough idea (app, feature, document, decision, plan). Interview until a complete spec exists, then write it.
- **Grill mode**, something already exists (a plan file, a draft, a decision he's made, this conversation's proposal), or he said "grill me". Stress-test it hard, then write the revised version plus a decisions log.

If genuinely unclear which, ask, that's question one.

Both modes run the same four stages: **ground → educate → decide → grill**. Grill runs throughout decide and intensifies before closing. In grill mode, ground and educate compress, the artifact already carries most of the context, and grill dominates from the start (see "Grill mode specifics" below).

**Material, defined:** a decision is material if it changes what Anthony receives, what it costs, what it risks (money, privacy, data loss, publicity), or how hard it is to undo. Everything else is mechanical and may be defaulted, but list the defaults.

## Ground

**What it is:** read what Anthony gave you (file, plan, or the conversation so far). Explore the environment for facts: the project's `docs/`, related repos, the `anthony-projects-map` skill, live config. **If the filesystem can answer it, never ask him.** Facts are yours to find; decisions are his to make.

**What it produces:** a list of decision branches, ordered so upstream decisions come before the ones that depend on them (walk depth-first, finish a branch before opening another). It isn't just held privately: it surfaces through the coverage lines used in decide and the full checklist at the gate.

**Done when:** every branch Anthony must decide is named and visible through those surfaces, and every fact the environment can supply is already in hand.

## Educate

A **first-class stage**, not an aside. Before asking Anthony to decide anything material, teach him what he needs to decide well: the 2 to 4 realistic options, what each costs or gets him in plain language, and what already exists in his environment that's similar. Education comes BEFORE the question that needs it, never after or instead of it. Never assume he knows a technology, pattern, or tradeoff; never lecture on what he's demonstrably already shown he knows (check prior answers and the branch list first).

**What it produces:** for each material branch, a short plain-language briefing.

**Done when:** the briefing has actually been posted to Anthony before its question, a drafted-but-unsent briefing does not count as ready.

## Decide

Question discipline, the part worth keeping unchanged:

1. **One topic per turn, via AskUserQuestion** where the runtime has it. 2 to 4 real options, your recommendation FIRST and labeled "(Recommended)" with a one-line rationale. Open text only when options genuinely can't be enumerated.
2. **Coverage line before each question**, so he never loses the thread: `Covered: goal, users | Now: scope | Left: rollout, risks.`
3. **No obvious questions.** Anything answerable from the input or environment is banned. Every question must need his judgment.
4. Anthony's reply rules in the shared instructions (`$HOME/.claude/INSTRUCTIONS.md` on the Mac, `.claude/rules/anthony-policy.md` in a cloud session) apply to the interview itself: short questions, no rambling, no preamble.

**What it produces:** an answer, or an explicit deferral, for every branch.

**Done when:** every branch has an answer or an explicitly flagged open item.

## Grill

Runs throughout decide; intensifies before closing.

- **Concrete pushback only.** Name the specific failure, cost, or contradiction, "this breaks X because Y", never a vague "are you sure?"
- **Contradictions with earlier answers are challenged directly**, quoting both statements.
- **No silent defaults on material decisions.** If Anthony hasn't decided something material, ask or flag it, never quietly pick for him and move on. When he delegates ("whatever you recommend"), name the recommendation explicitly and record it as his delegated choice, delegation is a decision, not a default.
- **If he overrules a pushback:** one stress-test follow-up, then accept his call and record both views in the decisions log.

## The ready-to-plan gate

Covers ANY deliverable artifact this skill produces, plan, spec, or revised draft, not only full plans. No draft is written up as final until Anthony explicitly says **"I'm ready to plan"** or an unmistakable equivalent ("write it up", "lock it in"), record the actual phrase he used. Before inviting that phrase, present the full **coverage checklist**: every decision branch with its status, decided / defaulted-immaterial / open. Open material items block the invitation.

If Anthony says the phrase while material items are still open: name them and ask him to either decide now or explicitly accept the gap. His explicit acceptance unblocks the gate, record the accepted gap in the decisions log.

Any request to draft that is NOT the gate phrase ("just draft it", "I trust you", "you decide") gets the same treatment: refuse, show the checklist, keep interviewing.

## Plan-attack step

The draft exists. In every mode this step is launched alongside the
first implementation unit, never before the plan is presented as done:
Parallel mode launches it alongside the first lanes, with objections
resolved by the integration lane; Steps and Full project mode launch it
alongside the first section's chat, with objections resolved before the
completion review in the last section. Attackers are still required with
the same mandate as always, and Anthony's decision D2 holds regardless of
mode: the attack never runs before that first implementation unit
launches.

**Owner of the attacker unit: the plan, not the interview.** This step's
job here, in the planning chat, is to write the attacker(s) into the plan
as a bounded unit of their own, a read-only critic lane with no
dependencies, the same Lane 0 pattern any other plan lane follows, and to
put that unit's plan path or section id in the kickoff prompt's Critique
line (see Closing step 4). Launching that unit is not the interview's job:
whichever chat actually receives the plan and starts implementation is the
one that launches it, together with the first lanes in Parallel mode or
with the first section's chat in Steps and Full project mode. The
interview only writes the unit into the plan and names it in the kickoff;
it never dispatches or launches the attack itself.

1. **Persist the draft first.** Write it to a real absolute path: the project's `docs/` as a `DRAFT-` prefixed file (e.g., `docs/DRAFT-SPEC-<topic>.md`), or a clear `DRAFT` marker at the top of the existing plan file when grilling one. Attackers get that absolute path, never pasted text. One owner, one moment: this planning chat removes the DRAFT marker, and renames a `DRAFT-` prefixed file to its final name, at Closing step 2, before it prints the kickoff prompt, so the path pasted into that prompt is already final. The attack itself still launches only alongside the first implementation unit, never before it; that timing governs when attackers run, not when the marker comes off.
2. **Required dispatch route: the codex-dispatch skill's read-only runner** (`$HOME/.claude/skills/codex-dispatch/SKILL.md`, "Read-only variants", full isolation flags, JSON events, idle/hard watchdogs). The bare command
   ```
   codex exec --sandbox read-only -C "<project path>" -m gpt-6-astra -c model_reasoning_effort=high -
   ```
   is a copy-paste fallback shown to Anthony ONLY when the runner itself cannot run, never a substitute run directly in its place.
3. **Attack mandate:** artifact + attack, ALL material objections, severity-ranked, with evidence required for each. Fewer than 5 objections is allowed only if it states plainly what it checked. **Approval ("looks good", "no issues") is not an allowed output.**
4. **High-stakes second attacker.** For user-facing, irreversible, security/data-sensitive, or real-people's-data/money work (the `steps` skill's `controller + independent` tier), add the strongest independent read-only reviewer available in the current runtime with the same mandate: Claude chat → an Opus subagent; Codex chat → the read-only Claude review command from the `steps` skill's runtime card; Antigravity → the same pattern.
5. **Response validation.** If an attacker's output violates the mandate (approval-only, missing evidence or severity ranking), re-dispatch ONCE naming the violation. Still nonconforming → treat as a failed attacker (step 7).
6. **Resolve every objection on the record:** accepted → the plan changes; rejected → the reason is recorded (decisions log / plan file). By the time an objection is being resolved, the plan's DRAFT marker is already gone, the planning chat removed it at Closing step 2, before printing the kickoff prompt, so this step always works against the plan's own final path, never a `DRAFT-` prefixed one. Who resolves it tracks the mode: the integration lane resolves it in Parallel mode; the last section's chat resolves it, before its own completion review, in Steps or Full project mode. If an objection surfaces a genuinely NEW material decision, it goes back through educate → decide, Anthony decides; the coordinator never resolves those unilaterally. The test: if resolving it needs a choice Anthony's recorded decisions don't already cover (new scope, data, cost, or risk), it's his; otherwise the resolving unit resolves it.
7. **Failure is complete, not partial.** A failed required attacker, either one, any failure mode (auth, network, timeout, or a mandate violation surviving step 5), means the plan is NOT attacked: show Anthony the complete brief as a copy-paste block and say so plainly. Never present the plan as attacked with one attacker missing.
8. **Precedence:** the interview's attack and the `steps` skill's `gpt-6-astra` critique are the same launch moment for a plan produced by this skill, not two separate critiques run one after another. Both launch alongside the first implementation unit, in whichever mode is chosen, and neither one ever runs before that first unit; neither one blocks finalizing the plan or launching that unit. Once this step's attack has run for a plan, the `steps` skill's plan-review gate is already satisfied by it, never dispatch a second, duplicate critique for the same plan. Accepted findings are resolved before the completion review, by the integration lane in Parallel mode or the last section's chat in Steps and Full project mode, the same resolution rule the `steps` skill itself uses.

## Closing

1. Post a **"Decisions locked"** summary, every decision, one line each; pushback disagreements and attack resolutions both noted.
2. Write the deliverable. This planning chat is the one owner of the DRAFT marker, and this is the one moment it comes off: for every deliverable, a grilled decision, document, or prose draft, or an implementable plan or spec, remove the DRAFT marker (and rename a `DRAFT-` prefixed file to its final name) now, before step 4 prints any kickoff prompt, so the path Anthony receives is already final. The Plan-attack step's attack still launches only alongside the first implementation unit and never before it; that timing is about when attackers run, never about who removes the marker or when.
   - Project work → that project's `docs/` folder (follow the `project-lifecycle` skill), e.g. `docs/SPEC-<topic>.md`, or update the existing plan file if that's what was grilled.
   - Non-project topics → ask where; default `$PROJECTS_ROOT/docs/`.
3. The decisions log is one combined record: grill-stage disagreements AND plan-attack resolutions, not two separate files. The plan's DRAFT marker is already gone by this point, removed in step 2, before any kickoff prompt, so the log and the plan it describes always share the same final path. Since the attack resolves after handoff, the resolving unit, the integration lane in Parallel or the last section's chat in Steps or Full project, appends its resolutions to that same log when they land, rather than the interview waiting for them before closing.
4. Hand off per the `steps` skill ONLY when the deliverable is an implementable plan or spec. Ask, in the `steps` skill's own canonical wording, which this skill only decides when to invoke, never restates differently: "Do you want to implement this as **Parallel** (all independent lanes at once from one kickoff), **Steps** (one section per fresh chat), or **Full project** (all sections in one fresh chat)?" with Parallel listed first and recommended when the plan has two or more independent lanes. The Parallel kickoff line is `Run the <Project Name> plan in parallel at <full path to plan file>`. The kickoff also carries a Critique line naming the attacker unit's path or section id in the plan (for example `Critique: Lane 0, <full path to plan file>`), per the Plan-attack step, so whichever chat receives the kickoff launches that unit together with the first lanes or the first section. A grilled decision, document, or prose draft closes with the decisions log and the next action below, with no Steps handoff.
5. End with ONE concrete next action Anthony can take in about 2 minutes.

## When to stop

- Every branch has an answer or an explicitly accepted gap, or
- ~15 questions with diminishing returns, or
- Anthony signals fatigue ("wrap it up", "can we move on").

If stopping early with material items still open: write a status file (branch list + open items + answers so far) to the same DRAFT path used in the plan-attack step, tell Anthony plainly that no plan or spec was drafted, and stop, it's resumable later. The gate still holds; nothing gets presented as done.

## Grill mode specifics

Ground = read the artifact plus its context (not a rough idea). Educate compresses to only what's missing, assumed, or unjustified in the artifact, skipping briefings on choices it already explains well. Decide focuses on the artifact's actual gaps and weak joints, not a from-scratch spec walk. Grill dominates from the start rather than building up to it. The same ready-to-plan gate applies. The same one owner, one moment rule for the DRAFT marker holds too: this planning chat removes it at Closing step 2, before printing any kickoff prompt, exactly as in build mode. The same plan-attack step runs alongside the first implementation unit for whichever mode is chosen, never before the revised version is presented as done, and that timing is unrelated to when the marker already came off.
