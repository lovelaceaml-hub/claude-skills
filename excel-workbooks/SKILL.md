---
name: excel-workbooks
description: This Mac's Excel toolchain facts (openpyxl and xlsxwriter versions, python3 path) and workbook gotchas. Use whenever Anthony or a task requires creating spreadsheets, analyzing Excel data, adding formulas, styling financial or operations workbooks, or inspecting workbook sheets; the bundled xlsx skill covers the actual workflows and code patterns.
compatibility: "macOS, Anthony's Mac only"
---

# Excel Workbooks & Spreadsheets

For workflows, code patterns, and formatting recipes, use the bundled `xlsx` skill. This skill covers only what's specific to this Mac.

## Core Toolchain on This Mac

- **`openpyxl` (3.1.5)**: Default for reading, inspecting, and modifying existing workbooks or preserving formulas/styles.
- **`xlsxwriter` (3.2.9)**: Best for creating brand-new, highly styled workbooks, complex charts, and conditional formatting from scratch with high performance.
- Python 3 is available at `python3`.

## Gotchas

1. **Excel is 1-indexed**: Row 1 and Column 1 correspond to cell `A1`.
2. **Formula Syntax**: Always prefix formulas with `=` and use English uppercase names (`SUM`, `IFERROR`, `INDEX`, `MATCH`).
3. **Date Handling**: Insert Python `datetime.date` or `datetime.datetime` objects directly rather than raw strings for correct Excel date filtering and formatting.
4. **Column Auto-Fit**: Add padding (+3 characters) so numbers don't show up as `###`.
5. **Multi-Tab Organization**: Use clean sheet names (max 31 characters, no `/ \ ? * : [ ]`).

The bundled `xlsx` skill is a Claude Code plugin skill and is not available to Codex or Antigravity; in those runtimes use openpyxl directly (the pre-prune samples are on the `archive/2026-09-10-pre-prune` branch of claude-skills if a worked example is needed).
