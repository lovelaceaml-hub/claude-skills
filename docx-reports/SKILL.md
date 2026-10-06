---
name: docx-reports
description: Anthony's standing pattern for producing compiled Word documents and reports (survey to report, meeting data to deliverable, records to formatted handbook), dispatched through codex-dispatch with independent re-verification in the main thread, plus this Mac's docx toolchain facts (python-docx 1.2.0, no pandoc). Use whenever building a polished .docx or formatted report from source data.
compatibility: "macOS, Anthony's Mac only"
---

# Building compiled Word reports for Anthony

Standing preference, explicitly requested and confirmed across many revision rounds: when the task is "take messy source data and produce a polished formatted document," do NOT build it directly in the main thread. Split it.

## The dispatch pattern

- **Dispatch through `codex-dispatch`, one writer**: send both the mechanical prep (parsing/cleaning source data, computing stats, extracting/reformatting fields into an intermediate file such as CSV, JSON or MD, sorting, stripping honorifics) and the judgment/assembly stage (writing prose in the required voice, deriving and ranking theme/suggestion lists from free text, building the actual `.docx` with python-docx: tables, landscape sections, TOC fields) as one work order to the executor. Keep the two stages as ordered steps inside that one dispatch rather than as two separate subagents.
- **Main thread, the coordinator, verifies**: independently re-check the dispatched result against the source data before anything goes to Anthony. Recompute the headline numbers, check row/response counts, spot-check verbatim quotes. Never accept the executor's self-report as proof.

## Toolchain facts for this Mac

- `python-docx` **1.2.0 is installed**. There is **no pandoc and no LibreOffice**, don't attempt to install them.
- Visual check of a built docx: `textutil -convert html` on the file, or headless Chrome for HTML to PNG rendering.
- Church-voiced content should go through the `watv-voice` skill; generic docx mechanics (tracked changes, templates) through the bundled `docx` skill. This skill is about Anthony's workflow, not the file format.

## Conventions

- Plain, professional language: the deliverable should be forwardable by Anthony without edits.
- When audiences differ, produce **named and anonymized versions** (worked example: `~/Projects/Archive/passover-exhibition-survey`, which shipped both).
- Conclude owned-project deliverables with the `finish-and-verify` skill.
