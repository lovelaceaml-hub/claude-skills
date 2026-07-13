---
name: education-recap
description: Turn a long auto-generated transcript of a WMSCOG (World Mission Society Church of God / WATV) church education, sermon, or leadership/strategy meeting into a concise, clear, member-facing recap in WATV voice, so brothers and sisters who could not attend still receive the teaching. Use whenever Anthony has a transcript (from ~/Documents/Video Transcripts/, edulms.watv.org, wm.watv.org, the video-transcriber tool, or a file in ~/Downloads) and wants an education recap, meeting recap, sermon summary, or "notes to share with members who missed it." Produces Word documents. Handles the garbled auto-transcription (product=gospel, pricing=preaching, customer=attendance, food/breathing=member care).
---

# Church Education Recap

Convert a raw meeting/education transcript into a polished, concise recap that members who
missed the education can read and receive the same teaching. This is a task Anthony does
consistently, so follow the same repeatable pipeline every time.

## The two hard problems this skill solves

1. **The transcript is garbled.** It comes from auto-speech-recognition that mishears church
   vocabulary as business/tech/cooking words. You MUST de-garble before summarizing. See
   `references/asr-glossary.md`.
2. **The transcript is long and messy.** A single session runs 2–3 hours and includes
   greetings, break gaps, opening/closing prayers, and after-session small talk. A recap is
   **concise** — it distills the teaching, it does not retell the whole meeting.

## Inputs — where transcripts come from

- Anthony may hand you a path directly. Accept `.txt` or `.docx`.
- Default place to look: `~/Documents/Video Transcripts/<site>/<lesson>/` (produced by the
  `video-transcriber` project — each lesson lands as both `.docx` and `.txt`). Sites include
  `edulms.watv.org` (lessons) and `wm.watv.org` (meetings).
- Also check `~/Downloads/` for a freshly dropped `*-transcript.txt`.

**Reading the file:**
- Prefer the `.txt` twin — read it directly.
- If only a `.docx` exists, `pandoc` is NOT installed on this Mac. Use macOS `textutil`:
  `textutil -convert txt -output /tmp/transcript.txt "<path>.docx"` then read the txt.

## The pipeline

### Step 1 — De-garble the ASR
Read `references/asr-glossary.md` and hold it in mind while reading the transcript. Reconstruct
the intended church meaning. Never let a mangled word ("product", "pricing", "customer",
"food/breathing", "immunoglobulin", etc.) appear in the finished recap.

### Step 2 — Segment and strip
Drop or condense the non-teaching material: greetings, "how are you," break announcements,
gaps of small talk between speakers, opening and closing prayers, and after-session chatter.
You MAY keep one short testimony highlight if it genuinely reinforces the teaching. Then trace
the teaching arc — most church educations move: report/diagnosis → the core lesson → concrete
direction → scriptural mission/qualities → exhortation.

### Step 3 — Choose the recap type(s)
- **balanced** (default) — teaching + direction woven together. ~600–900 words, ~1–2 pages.
- **direction** — a strategy brief: goals and what members should do. ~1 page.
- **message** — a phone-friendly short version for GroupMe/KakaoTalk (offer when useful).

Produce more than one type in a single run when asked (e.g. "balanced and direction").

### Step 4 — Write in WATV voice
Invoke the **`watv-voice`** skill and follow it. This is an "Event recap" that closes like a
sermon. Non-negotiable house rules:
- **No em dashes.** Use commas, colons, or periods.
- Scripture cited as `Mt 24:14`, `Lk 19:10`, `Mt 28:19–20` (abbreviated, no period in body).
- Address the reader as **brothers and sisters**; write from inside the household of faith,
  never as a neutral journalist.
- Warm, declarative, pastoral. Rhetorical questions get answered immediately.
- Close with a **"Let us…"** exhortation tied to Heavenly Father and Heavenly Mother.
- Keep it CONCISE. A recap distills; it does not re-teach every point.

### Step 5 — Produce the Word document(s)
Use the **`docx`** skill (docx-js, already installed — no `npm install`). Remember its gotchas:
US-Letter page size `page: { size: { width: 12240, height: 15840 } }`; one `Paragraph` per
line (never `\n` inside a paragraph); use a `numbering` config for bullet lists; set a
readable base font and clear heading styles.

Save to `~/Documents/Church & Ministry/Recaps/` (create the folder if missing) with filename:
`YYYY-MM-DD <Short Title> — Recap (<Type>).docx`
Example: `2026-07-12 Evangelism Quality & Campus Mission — Recap (Balanced).docx`

Then verify: convert to PDF with the docx skill's
`scripts/office/soffice.py --headless --convert-to pdf <file>.docx`, rasterize, and view it to
confirm layout and that no garbled words leaked in.

## Recap templates

### Balanced recap
1. **Header** — title, date, and a one-line "A recap for our brothers and sisters who could
   not attend this education."
2. **Opening** (short) — the season and why this education matters.
3. **The Heart of the Message** — the one central lesson in 2–3 sentences.
4. **The report, read honestly** — the key numbers and the diagnosis they point to.
5. **What the numbers really mean** — the deeper reading (e.g. reporting vs. real growth,
   care gaps).
6. **Our focus for this season** — the concrete direction and goals.
7. **Practical strategy** — the how (analogies, methods the speaker taught).
8. **Mission and qualities** — the scriptural backbone and the character being called for.
9. **"Let us…" closer** — exhortation tied to Heavenly Father and Heavenly Mother.

Adapt the middle sections to the actual teaching arc — the headings above are a scaffold, not
a fixed form.

### Direction-focused recap
1. **Header** + one-line opening.
2. **Our goal this season** — the top-line targets.
3. **What we are doing** — 4–6 concise action areas.
4. **What each of us can do now** — a few member-level, practical calls.
5. **Short "Let us…" closer.**

## Backup

Recaps are saved under `~/Documents/Church & Ministry/`, which is NOT a git repository (it is
personal, iCloud-synced). Do not git-init a Documents subfolder. The `.docx` files are the
deliverable; iCloud handles their backup. (This skill itself lives in the git-backed
`claude-skills` repo and is version-controlled there.)

## How Anthony uses this (plain language)

Anthony is not a programmer. He just says something like:
- "Recap this transcript" (and points at a file or drops one in Downloads), or
- "Make a recap of the latest education — balanced and direction."

Then this skill does the rest: cleans up the garbled transcript, writes a clear, church-voice
recap as a Word document, saves it into his `Church & Ministry/Recaps` folder, and shows it to
him. He never has to touch the transcript or any code.
