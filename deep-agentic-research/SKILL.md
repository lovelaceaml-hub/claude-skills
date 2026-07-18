---
name: deep-agentic-research
description: Conduct deep, current, evidence-backed research with independent agent lanes, primary sources, skeptical cross-review, disagreement reconciliation, confidence, and direct citations. Use when Anthony asks for deep research, agentic research, several researchers, multiple perspectives, researchers reviewing each other, a comprehensive comparison, or an important decision brief.
---

# Deep Agentic Research

## Frame the decision

1. Restate the decision or outcome the research must support.
2. Identify the audience, time horizon, constraints, and what would make the answer unusable.
3. Inspect supplied files and connected sources before asking discoverable questions.
4. Define independent research lanes that can run without sharing intermediate conclusions.

## Run independent lanes

- Spawn parallel researchers when the environment supports subagents. This skill explicitly authorizes bounded research delegation for this workflow.
- Assign one focused question per researcher. Include the decision, scope, source rules, date requirement, and expected evidence format.
- Treat research as material when it informs substantial time or money, affects safety or other people, combines several unstable claims or source domains, or requires choosing among genuinely competing approaches. Include at least these roles for material research:
  - Primary-source researcher: official documentation, laws, filings, standards, research papers, or first-party data.
  - Practical-pattern researcher: implementation practices, operational tradeoffs, and real failure modes, preferring reputable primary evidence.
  - Skeptical reviewer: omissions, contradictions, outdated claims, weak evidence, and risks.
- Keep writes with one lead agent. Researchers return distilled findings, dates, direct links, caveats, and unresolved questions.
- Do not use extra agents for a simple lookup or a linear question where delegation adds no independent value.

## Evidence rules

- Browse whenever facts may have changed, the topic is high stakes, or the user requested current research.
- Prefer primary and official sources. Use secondary sources only when they add experience or analysis that primary sources cannot provide.
- Separate documented facts, source-backed interpretation, and the final integrator's inference.
- Record the date of time-sensitive facts and link the page supporting each material claim.
- Do not treat search snippets, model memory, or a repeated claim as proof.
- Quote minimally and respect source limits; synthesize in original language.

## Cross-review

1. Give each reviewer the other lane's conclusions and sources, not the intended final answer.
2. Ask reviewers to identify unsupported claims, missed evidence, contradictions, scope drift, and recommendations that do not follow from the evidence.
3. Require a concrete reason and source for each disagreement.
4. Have the lead resolve disagreements explicitly. Do not average incompatible conclusions or hide uncertainty.

## Synthesize

Return a plain-language result organized around the user's decision:

- Executive conclusion.
- Best-supported practices or options.
- Important tradeoffs and failure modes.
- Disagreements and how they were resolved.
- Recommended system or action plan.
- Confidence by major conclusion.
- Unresolved gaps and what would resolve them.
- Direct source links near the claims they support.

If creating files, store the final report and source ledger inside the owning project's `docs/` folder, then use `finish-and-verify` before handoff.
