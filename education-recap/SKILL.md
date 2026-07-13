---
name: education-recap
description: Turn a long, continuously-recorded, auto-transcribed audio file (WMSCOG / WATV church educations, meetings, sermons, or any transcript Anthony provides) into clean, usable documents. The outputs are NOT a fixed set — they depend on what the recording actually contains. Always produce a clean, de-garbled Markdown transcript, one file per unrelated section (however many that is). Then, for each section, produce whatever fits it: a plain Meeting/Review summary (Word) for report/business portions, an Education "polished manuscript" (Word, 100% of the teaching retained) for teaching portions, or nothing extra for sections that are only fellowship. Use whenever Anthony has a transcript (from ~/Documents/Video Transcripts/, edulms.watv.org, wm.watv.org, the video-transcriber tool, or a file in ~/Downloads) and wants it cleaned up, sectioned, summarized, or turned into a readable manuscript. Handles the garbled auto-transcription (product=gospel, pricing=preaching, customer=attendance, food/breathing=member care).
---

# Transcript Processing (Clean Transcript · Review Summary · Education Manuscript · …)

Anthony records long audio sessions (church educations, meetings, more) and gets rough
auto-speech-recognition transcripts. He does this continuously and wants a repeatable pipeline.

**The outputs are determined by the content, not by a fixed count.** Do not force "three
files." A recording might hold one section or six; it might be all teaching, all meeting, all
fellowship, or a mix. So:
- The number of clean-transcript files = the number of unrelated sections found (Step 1).
- Whether a section also gets a Review summary and/or an Education manuscript depends on what
  that section is. Zero, one, or several of each is all fine.
- If a section is a kind not covered below (e.g. a full sermon, a testimony collection, a
  planning meeting with action items), give it the treatment that best fits — reuse the
  nearest pattern (manuscript for teaching/sermon, summary with action items for planning) or
  ask Anthony. The four steps below are the common toolkit, not a mandatory sequence.

## The two hard problems

1. **The transcript is garbled.** Auto-transcription mishears church vocabulary as
   business/tech/cooking words. De-garble BEFORE anything else. See `references/asr-glossary.md`.
2. **One recording holds several unrelated sections.** Because Anthony records continuously,
   a single file may contain a meeting, then an education, then after-session fellowship. These
   must be separated (see Step 1).

## Inputs

- Anthony may hand you a path (`.txt` or `.docx`). Default search: `~/Documents/Video
  Transcripts/<site>/<lesson>/`; also check `~/Downloads/*-transcript.txt`.
- Reading: prefer the `.txt`. If only `.docx` exists, `pandoc` is NOT installed here; use
  `textutil -convert txt -output /tmp/t.txt "<file>.docx"` then read the txt.

## The pipeline

### Step 0 — De-garble (always first)
Hold `references/asr-glossary.md` in mind while reading. Reconstruct the intended church
meaning throughout. Never let a mangled word ("product", "pricing", "customer",
"food/breathing", "immunoglobulin", "milliliter", etc.) reach any output. Where a passage is
genuinely unrecoverable, mark `[unclear in recording]` rather than invent content.

### Step 1 — Segment into unrelated sections
Detect distinct activities/topics. **Merge across breaks when the topic continues** — one
education stays a single section even if interrupted by a break. **Split when the activity
changes** — a meeting/review, a teaching/education, and after-session fellowship are separate
sections. Each unrelated section becomes its own clean-transcript file.

### Step 2 — Clean transcript per section (ALWAYS produced) → Markdown
For each section write one `.md` file:
- De-garbled, in **readable paragraph format** (no timestamps, no "Speaker 4" lines).
- **Main speaker unlabeled**, flowing as normal paragraphs. **Other participants labeled**
  with a bold name lead-in at the start of their turn: `**Sister Mercy:** …`. Use names where
  the transcript gives them; otherwise `**A brother:**` / `**A sister:**`.
- Faithful and complete: keep all substance (do NOT summarize), but drop pure filler, false
  starts, stutters, and dead-air chatter so it reads cleanly. Keep even the after-session
  fellowship section (just cleaned) — Anthony wants that as its own file too.
- Begin with an H1 title and a one-line note of what the section is and its rough time range.
- Save to `~/Documents/Church & Ministry/Cleaned Transcripts/<recording name>/`, numbered in
  order, e.g. `2026-07-12 — 1. First-Half Review (clean transcript).md`. (Location can differ
  for non-church inputs; ask if unclear.)

### Step 3 — Meeting / Review summary (when a review/business/strategy section exists) → Word
Clear, plain, organized voice. NOT sermon-y; no forced "Let us…" closers, no heavy lexicon.
Structure:
- A short purpose line (what the meeting was and when).
- **Numbers at a Glance** — bullets or a small table of the key metrics.
- **What the Data Tells Us** — bullets / short paragraphs.
- **Attention** callouts for the two or three key insights.
- **Direction / Decisions** — bullets. Include action items (owner / task / due) if any.
This mode SUMMARIZES and is concise by design.

### Step 4 — Education polished manuscript (when a teaching section exists) → Word
Act as an expert theological editor and scribe. Produce a highly readable manuscript that
**retains 100% of the original teaching, stories, and examples**, removing only conversational
clutter. Rules:
- **Scripture:** when a verse is referenced (or a lead-in like "Let us read…" appears), drop
  the lead-in and insert the formatted verse as a **blockquote** with the **reference in
  bold**, then the verse text. Default **NIV, unlabeled**; if the speaker names another
  version (KJV/ESV), use it and label in parentheses at the end.
- **Surgical cleanup:** fix grammar, stutters, false starts, and fillers. **Do not
  summarize** — every argument, story, analogy, and theological point is preserved.
- **Speakers:** the main speaker (the teacher) is **unlabeled**, flowing as body paragraphs.
  Other participants' substantive contributions go in a **blockquote labeled with their name**.
  Remove isolated phatic interjections ("Amen," "God bless you," "Hallelujah") unless part of a
  larger sentence.
- **Smart formatting:** H2 for major topic shifts, H3 for sub-topics, bullets for lists/steps,
  clear paragraph breaks (no walls of text). Use **Attention / Key Point** callouts where a
  takeaway deserves emphasis.
- **Sensitive passages:** keep them, faithfully cleaned. Do not remove or soften (Anthony's
  standing choice) unless he says otherwise for a given transcript.

## Voice

Be **faithful to the speaker** in every mode. Do NOT rewrite transcript content into WATV
sermon prose. The `watv-voice` skill is not a rewriter here; consult it only for correct church
terminology or a light optional intro line. Faithfulness beats stylistic polish.

## Word-doc formatting (via the `docx` skill / docx-js — no `npm install`)

Run the generator with `NODE_PATH` pointing at an existing docx install (e.g.
`/Users/anthony/Projects/website-to-word/node_modules`). Patterns:
- US-Letter page: `page: { size: { width: 12240, height: 15840 } }`. One `Paragraph` per line
  (never `\n`). Bullets via `bullet: { level: 0 }`.
- Clear H2/H3 heading styles (bold, sized, colored).
- **Scripture blockquote:** indented paragraph with a left border and light shading; first run
  bold (the reference), then the verse text.
- **Attention callout:** a light-shaded box paragraph beginning with a bold "Attention:" /
  "Key Point:" lead-in.
- **Participant quote:** indented blockquote with a bold "Name:" lead-in.
Save Word docs to `~/Documents/Church & Ministry/Recaps/`.

## Verify before handing off

- Render QuickLook thumbnails: `qlmanage -t -s 1400 -o <dir> file.docx` (LibreOffice/poppler
  are NOT installed on this Mac). Read the PNGs to check layout.
- Extract text: `textutil -convert txt -stdout file.docx` and grep for leaked garble
  (product/pricing/customer/breathing/food/immunoglobulin/milliliter) — expect none.
- Confirm 100% retention for the manuscript by spot-checking each teaching point/story against
  the transcript.

## Backup

Documents are saved under `~/Documents/Church & Ministry/`, which is NOT a git repo (personal,
iCloud-synced). Do not git-init a Documents subfolder. This skill itself lives in the
git-backed `claude-skills` repo and is version-controlled there.

## How Anthony uses this (plain language)

Anthony is not a programmer. He just says things like:
- "Clean up this transcript" (and points at a file or drops one in Downloads),
- "Give me the clean transcript, split by section," or
- "Make the review summary and the education manuscript."
Then this skill de-garbles the transcript, splits it into sections, writes a clean Markdown
transcript for each, and — when there is a meeting or a teaching — a Word summary and/or a
polished Word manuscript, saving them into his Church & Ministry folders and showing them to
him. He never touches the transcript or any code.
