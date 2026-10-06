---
name: quiz-doc
description: Solve, verify, format, and save church education and LMS quizzes (WATV Edu LMS, WMC Academy, Evangelist training, Unit Leader training, Bible studies). Generates a complete study guide with exact answer keys, full options, and transcript-backed evidence, then automatically builds and saves a styled Word (.docx) document into Google Drive under Edu LMS/Quizzes. Trigger whenever Anthony shares a quiz, asks to solve/verify quiz questions, types /quiz-doc, or asks for quiz answers formatted with evidence and saved to Drive.
compatibility: "macOS, Anthony's Mac only"
---

# Quiz Study Guide & Word Document Pipeline (/quiz-doc)

This skill automates the complete lifecycle of solving, verifying, formatting, and archiving church education and LMS quizzes (WATV Edu LMS, WMC Academy, Evangelist training, Unit Leader training).

## Core Responsibilities

1. **Verify Exact Answers Against Source Transcripts**: Cross-reference question text and options with official video transcripts in Google Drive (`~/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/Anthony Mac Storage/Media/Video Transcripts/edulms.watv.org/` and `~/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/World Mission Society Church of God/WMC Academy/`).
2. **Deliver Standard Chat Output**: Provide the exact standardized layout with a Quick Answer Key and detailed Q&A Guide containing all options and quoted evidence.
3. **Generate Styled Word Document (.docx)**: Automatically compile the full quiz guide into a clean, professional `.docx` document using Python `python-docx`.
4. **Save to Google Drive**: Store the document in the dedicated `Edu LMS/Quizzes` folders in Google Drive.
5. **Enforce Formatting Rules**: Never use em dashes or en dashes. Always provide direct clickable file links in the first line of the reply.

---

## Step 1: Analyze & Ground Answers

1. Parse the quiz title, course subtitle (e.g. `Education for Evangelist II_18 2026.06.01~`), questions, and multiple choice options.
2. Search local video transcripts in:
   - `/Users/anthony/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/Anthony Mac Storage/Media/Video Transcripts/edulms.watv.org/`
   - `/Users/anthony/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/World Mission Society Church of God/WMC Academy/`
3. Identify the exact answer for every question and extract verbatim quotes from the lecture or truth text for the evidence block.

---

## Step 2: Format Chat Output

The chat response MUST follow this exact structure:

```markdown
The study guide and answer key for this quiz have been saved as a Word document in your Google Drive:

* [<Clean Title>.docx](file:///Users/anthony/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My%20Drive/Anthony%20Mac%20Storage/Media/Video%20Transcripts/edulms.watv.org/Edu%20LMS/Quizzes/<Clean%20Title>.docx)

---

### [Quiz] <Title> (<Course/Step Date>)

### Quick Answer Key
1. **<Option #>. <Exact Option Text>**
2. **<Option #>. <Exact Option Text>**
...

---

### Q&A Guide

#### 1. <Full Question Text>
* ① <Option 1>
* ② <Option 2>
* ③ <Option 3>
* ④ <Option 4>
* **Answer:** <Option #>. <Exact Option Text>
* **Evidence:** Transcript quote: "<Direct quote from lecture or text>" <Clear explanation of why this is correct/wrong>.

#### 2. <Full Question Text>
...
```

---

## Step 3: Build & Save Word Document (.docx)

Use Python with `python-docx` to generate the file.

### Target Save Paths
- **Primary:** `/Users/anthony/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/Anthony Mac Storage/Media/Video Transcripts/edulms.watv.org/Edu LMS/Quizzes/<Clean Title>.docx`
- **Mirror:** `/Users/anthony/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/Anthony Mac Storage/Documents/Church & Ministry/Edu LMS/Quizzes/<Clean Title>.docx`

### Python Generator Pattern
```python
import os
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill_hex)
    tcPr.append(shd)

def create_quiz_docx(title, subtitle, answers, qa_data, output_paths):
    doc = Document()
    
    # 1-inch margins
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        
    # Title & Subtitle
    tp = doc.add_paragraph()
    tr = tp.add_run(title)
    tr.font.name = 'Calibri'
    tr.font.size = Pt(18)
    tr.font.bold = True
    tr.font.color.rgb = RGBColor(31, 78, 121) # Deep Navy
    
    sp = doc.add_paragraph()
    sr = sp.add_run(subtitle)
    sr.font.name = 'Calibri'
    sr.font.size = Pt(12)
    sr.font.italic = True
    sr.font.color.rgb = RGBColor(89, 89, 89)
    
    doc.add_paragraph()
    
    # Quick Answer Key Table
    h1 = doc.add_heading(level=1)
    h1_r = h1.add_run("Quick Answer Key")
    h1_r.font.name = 'Calibri'
    h1_r.font.size = Pt(14)
    h1_r.font.bold = True
    h1_r.font.color.rgb = RGBColor(31, 78, 121)
    
    table = doc.add_table(rows=1, cols=2)
    table.autofit = False
    
    hdr = table.rows[0].cells
    hdr[0].text = "No."
    hdr[1].text = "Exact Answer"
    set_cell_background(hdr[0], "1F4E79")
    set_cell_background(hdr[1], "1F4E79")
    for cell in hdr:
        for p in cell.paragraphs:
            for r in p.runs:
                r.font.name = 'Calibri'
                r.font.bold = True
                r.font.color.rgb = RGBColor(255, 255, 255)
                r.font.size = Pt(11)
    hdr[0].width = Inches(0.8)
    hdr[1].width = Inches(5.7)
    
    for idx, (num, ans) in enumerate(answers):
        row = table.add_row().cells
        row[0].text = str(num)
        row[1].text = ans
        row[0].width = Inches(0.8)
        row[1].width = Inches(5.7)
        bg = "F2F4F7" if idx % 2 == 1 else "FFFFFF"
        set_cell_background(row[0], bg)
        set_cell_background(row[1], bg)
        for cell in row:
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.name = 'Calibri'
                    r.font.size = Pt(10.5)
                    
    doc.add_paragraph()
    
    # Q&A Guide Section
    h2 = doc.add_heading(level=1)
    h2_r = h2.add_run("Q&A Guide with Full Options and Evidence")
    h2_r.font.name = 'Calibri'
    h2_r.font.size = Pt(14)
    h2_r.font.bold = True
    h2_r.font.color.rgb = RGBColor(31, 78, 121)
    
    for item in qa_data:
        qp = doc.add_paragraph()
        qr = qp.add_run(f"{item['num']}. {item['q']}")
        qr.font.name = 'Calibri'
        qr.font.size = Pt(11)
        qr.font.bold = True
        qr.font.color.rgb = RGBColor(38, 38, 38)
        
        for opt in item['options']:
            opt_p = doc.add_paragraph()
            opt_p.paragraph_format.left_indent = Inches(0.25)
            opt_r = opt_p.add_run(opt)
            opt_r.font.name = 'Calibri'
            opt_r.font.size = Pt(10)
            opt_r.font.color.rgb = RGBColor(89, 89, 89)
            
        ap = doc.add_paragraph()
        ap.paragraph_format.left_indent = Inches(0.25)
        al = ap.add_run("Answer: ")
        al.font.name = 'Calibri'
        al.font.size = Pt(10.5)
        al.font.bold = True
        al.font.color.rgb = RGBColor(31, 78, 121)
        
        av = ap.add_run(item['ans'])
        av.font.name = 'Calibri'
        av.font.size = Pt(10.5)
        av.font.bold = True
        
        ep = doc.add_paragraph()
        ep.paragraph_format.left_indent = Inches(0.25)
        el = ep.add_run("Evidence: ")
        el.font.name = 'Calibri'
        el.font.size = Pt(10.5)
        el.font.bold = True
        el.font.color.rgb = RGBColor(89, 89, 89)
        
        ev = ep.add_run(item['evidence'])
        ev.font.name = 'Calibri'
        ev.font.size = Pt(10.5)
        
        doc.add_paragraph()
        
    for out_path in output_paths:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        doc.save(out_path)
```

---

## Critical Rules

- **Zero Em Dashes and En Dashes**: Never use em dashes or en dashes anywhere in chat responses, code strings, or generated Word documents. Use commas, colons, or parentheses.
- **Clickable File Links**: Always link directly to the created `.docx` file using `file://` markdown link syntax in the very first line of the reply.
- **Complete Options List**: Never omit or truncate multiple choice options in the guide or document.
