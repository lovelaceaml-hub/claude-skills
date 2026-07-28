---
name: docx-reports
description: Anthony's standing pattern for producing compiled Word documents and reports (survey → report, meeting data → deliverable, records → formatted handbook) — delegate mechanical prep to a Haiku subagent and judgment/assembly to a Sonnet subagent, then independently re-verify in the main thread — plus this Mac's docx toolchain facts (python-docx 1.2.0, no pandoc). Use whenever building a polished .docx or formatted report from source data.
---

# Building compiled Word reports for Anthony

Standing preference, explicitly requested and confirmed across many revision rounds: when the task is "take messy source data and produce a polished formatted document," do NOT build it directly in the main thread. Split it.

## The two-subagent split

- **Haiku subagent — mechanical steps only**: parsing/cleaning source data, computing stats, extracting/reformatting fields into an intermediate file (CSV/JSON/MD), sorting, stripping honorifics. Nothing requiring judgment.
- **Sonnet subagent — judgment and assembly**: writing prose in the required voice, deriving and ranking theme/suggestion lists from free text, and building the actual `.docx` (tables, landscape sections, TOC fields) with python-docx.
- **Main thread — independent re-verification** against the source data before anything goes to Anthony: recompute the headline numbers, check row/response counts, spot-check verbatim quotes. Never accept a subagent's self-report as proof.

## Toolchain facts for this Mac

- `python-docx` **1.2.0 is installed**. There is **no pandoc and no LibreOffice** — don't attempt to install them.
- Visual check of a built docx: `textutil -convert html` on the file, or headless Chrome for HTML→PNG rendering.
- Church-voiced content should go through the `watv-voice` skill; generic docx mechanics (tracked changes, templates) through the bundled `docx` skill. This skill is about Anthony's workflow, not the file format.

## Conventions

- Plain, professional language — the deliverable should be forwardable by Anthony without edits.
- When audiences differ, produce **named and anonymized versions** (worked example: `~/Projects/passover-exhibition-survey`, which shipped both).
- Reuse existing helpers before writing new docx code: `~/Projects/OptimuMedicine/scripts/build_handbook.py` and `Management/build_map.py` share a proven helper set (mind that project's confidentiality rules — see the `optimumedicine-billing` skill).
- Conclude owned-project deliverables with the `finish-and-verify` skill.
