---
name: excel-workbooks
description: Professional Excel (.xlsx, .xlsm) workbook creation, reading, editing, data analysis, formatting, formulas, and chart generation using Python openpyxl and xlsxwriter. Use whenever Anthony or a task requires creating spreadsheets, analyzing Excel data, adding formulas, styling financial or operations workbooks, or inspecting workbook sheets.
---

# Excel Workbooks & Spreadsheets

Comprehensive skill for creating, reading, editing, and formatting professional Excel workbooks (`.xlsx`, `.xlsm`) on macOS using Python (`openpyxl` and `xlsxwriter`).

## Core Toolchain on This Mac

- **`openpyxl` (3.1.5)**: Default for reading, inspecting, and modifying existing workbooks or preserving formulas/styles.
- **`xlsxwriter` (3.2.9)**: Best for creating brand-new, highly styled workbooks, complex charts, and conditional formatting from scratch with high performance.
- Python 3 is available at `python3`.

---

## Key Workflows

### 1. Inspecting / Reading Workbooks
Always inspect sheet names, dimensions, and headers before modifying:

```python
import openpyxl

wb = openpyxl.load_workbook("/path/to/file.xlsx", data_only=True)
print("Sheets:", wb.sheetnames)
ws = wb.active
for row in ws.iter_rows(values_only=True, max_row=5):
    print(row)
```

> **Tip:** Use `data_only=True` to read calculated formula results, or `data_only=False` (default) to read formula strings like `=SUM(B2:B10)`.

### 2. Creating New Workbooks with Clean Formatting
When building a new report or spreadsheet, apply standard professional formatting:

- Bold header rows with clear fill colors (e.g., navy, charcoal, or slate) and white text.
- Formatted numbers (currency `$#,##0.00`, percentages `0.0%`, integers `#,##0`, dates `YYYY-MM-DD`).
- Freeze panes on header rows (`ws.freeze_panes = "A2"` in openpyxl).
- Auto-adjusted column widths based on maximum content length.
- Explicit formula definitions using uppercase standard formulas (`SUM`, `AVERAGE`, `VLOOKUP`, `XLOOKUP`, `COUNTIF`, `IF`).

#### Example: Building a Polished Table (`openpyxl`)
```python
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Summary"

# Header setup
headers = ["Category", "Q1 Actual", "Q2 Budget", "Variance", "% Target"]
ws.append(headers)

header_fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
thin_border = Border(
    left=Side(style='thin', color='D9D9D9'),
    right=Side(style='thin', color='D9D9D9'),
    top=Side(style='thin', color='D9D9D9'),
    bottom=Side(style='thin', color='D9D9D9')
)

for col_idx, cell in enumerate(ws[1], start=1):
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal="center", vertical="center")

# Sample data with formulas
data = [
    ["Operations", 12500, 15000],
    ["Marketing", 8400, 8000],
    ["Engineering", 32000, 30000]
]

for r_idx, row in enumerate(data, start=2):
    ws.cell(row=r_idx, column=1, value=row[0])
    ws.cell(row=r_idx, column=2, value=row[1]).number_format = '$#,##0'
    ws.cell(row=r_idx, column=3, value=row[2]).number_format = '$#,##0'
    # Variance = Budget - Actual
    ws.cell(row=r_idx, column=4, value=f"=C{r_idx}-B{r_idx}").number_format = '$#,##0'
    # % Target = Actual / Budget
    ws.cell(row=r_idx, column=5, value=f"=B{r_idx}/C{r_idx}").number_format = '0.0%'

# Auto-adjust column widths
for col in ws.columns:
    max_len = max(len(str(cell.value or '')) for cell in col)
    col_letter = get_column_letter(col[0].column)
    ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

ws.freeze_panes = "A2"
wb.save("output_report.xlsx")
```

### 3. Editing Existing Workbooks Safely
- Always load without `data_only` if formulas should be preserved.
- Target specific ranges or append rows explicitly.
- Verify file existence before overwriting.

---

## Best Practices & Gotchas

1. **Excel is 1-indexed**: Row 1 and Column 1 correspond to cell `A1`.
2. **Formula Syntax**: Always prefix formulas with `=` and use English uppercase names (`SUM`, `IFERROR`, `INDEX`, `MATCH`).
3. **Date Handling**: Insert Python `datetime.date` or `datetime.datetime` objects directly rather than raw strings for correct Excel date filtering and formatting.
4. **Column Auto-Fit**: Add padding (+3 characters) so numbers don't show up as `###`.
5. **Multi-Tab Organization**: Use clean sheet names (max 31 characters, no `/ \ ? * : [ ]`).
