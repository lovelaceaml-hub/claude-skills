---
name: education-recap
description: Turn a long, continuously-recorded, auto-transcribed audio file (WMSCOG / WATV church educations, meetings, sermons, or any transcript Anthony provides) into clean, usable documents. The outputs are NOT a fixed set, they depend on what the recording actually contains. Always produce a clean, de-garbled Markdown transcript, one file per unrelated section (however many that is). Then, for each section, produce whatever fits it: a plain Meeting/Review summary (Word) for report/business portions, an Education "polished manuscript" (Word, 100% of the teaching retained) for teaching portions, or nothing extra for sections that are only fellowship. Use whenever Anthony has a transcript (from his Plaud recorder, the Video Transcripts folders in Google Drive (Anthony Mac Storage), edulms.watv.org, wm.watv.org, the video-transcriber tool, or a file in ~/Downloads) and wants it cleaned up, sectioned, summarized, or turned into a readable manuscript. This includes when Anthony says things like "write up / recap my latest Plaud recording" or names a Plaud recording, its audio is auto-downloaded and transcribed locally, so a raw transcript already exists in his Plaud transcripts folder (see Inputs). Handles the garbled auto-transcription (product=gospel, pricing=preaching, customer=attendance, food/breathing=member care).
compatibility: "macOS, Anthony's Mac only"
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
  planning meeting with action items), give it the treatment that best fits, reuse the
  nearest pattern (manuscript for teaching/sermon, summary with action items for planning) or
  ask Anthony. The four steps below are the common toolkit, not a mandatory sequence.

## The two hard problems

1. **The transcript is garbled.** Auto-transcription mishears church vocabulary as
   business/tech/cooking words. De-garble BEFORE anything else. See `references/asr-glossary.md`.
2. **One recording holds several unrelated sections.** Because Anthony records continuously,
   a single file may contain a meeting, then an education, then after-session fellowship. These
   must be separated (see Step 1).

## Inputs

- Anthony may hand you a path (`.txt` or `.docx`). Default search (Google Drive, moved off the
  Mac in September 2026): `/Users/anthony/Library/CloudStorage/GoogleDrive-lovelace.aml@gmail.com/My Drive/Anthony Mac Storage/Media/Video Transcripts/`
  and `.../Anthony Mac Storage/Browser Shield/Video Transcripts/`; also check
  `~/Downloads/*-transcript.txt`.
- Reading: prefer the `.txt`. If only `.docx` exists, `pandoc` is NOT installed here; use
  `textutil -convert txt -output /tmp/t.txt "<file>.docx"` then read the txt.

### Plaud recordings, Anthony records on a **Plaud Note Pro**

Transcription is always **local** (mlx-whisper, no paid Plaud transcription). There are two ways
the audio arrives; both end at a local `transcript.txt` that runs through the normal pipeline.

**Primary, official Plaud MCP (`plaud` server).** When Anthony says "write up / recap my latest
Plaud recording" (or names one), pull it directly, no manual export needed:
1. `mcp__plaud__list_files` (supports `query`, `date_from`, `date_to`) → pick the one he means
   ("latest" = most recent). If several are plausible, show the short list + file IDs and confirm.
2. `mcp__plaud__get_file` with the file ID → use its **`presigned_url`** (a 24h audio download link).
   Download that audio into `~/Plaud Inbox/<name>.<ext>`.
3. Transcribe locally: run the one-shot watcher so it processes the inbox now, `/Library/Frameworks/Python.framework/Versions/3.13/bin/python3 ~/Projects/plaud-workflow/watch-and-transcribe.py`
   → produces `~/Plaud Transcripts/<name>/transcript.txt`.
   (Do NOT use `mcp__plaud__get_transcript` unless Anthony explicitly wants Plaud's own cloud
   transcript, it uses his metered Plaud transcription; local is his default.)
4. If a tool returns `Not authenticated` / `401`, call `mcp__plaud__login` (opens his browser for
   Google sign-in) and retry.

**Fallback, audio-inbox auto-pipeline (no MCP / offline).** Anthony exports audio from the Plaud
app; a Finder Folder Action moves plaud.ai downloads into `~/Plaud Inbox`, and the LaunchAgent
`com.anthony.plaud-transcribe` transcribes them automatically. Either way the transcript lands at
`~/Plaud Transcripts/<name>/transcript.txt`.

**Then (both paths):** run the normal pipeline from **Step 0** on that transcript, Whisper still
mishears church vocabulary (e.g. Ahnsahnghong→"Ansonhong"), so de-garbling applies in full; speaker
labels map to the Step 2 rules. Save finished docs to `~/Projects/education-recaps/recaps/`.

Setup/details live in `~/Projects/plaud-workflow/` (see its `docs/`).

## The pipeline

**Before starting, read `~/Projects/education-recaps/docs/RECAP-PLAYBOOK.md`**, the hard-won
raw-transcript → final-document recipe from the July 2026 project (do's/don'ts, verification
checklist, the standard four-document set for a review-plus-teaching recording). Its core rules:
- **Precedence order:** Anthony's hand-edited Word finals > his session corrections canon > his
  in-room notes > official video transcript > raw auto-transcription.
- **Reconcile every number, name, and definition against the notes/video BEFORE writing it**, don't just hold the glossary in mind.
- **Scope every correction to the one place it belongs**, never search-and-replace a fix into
  passages about something else (the Elohim-Academy-vs-EduLMS trap).
- **No invented structure or polish:** no checklists/tables/recap boxes not in the teaching, no
  business jargon, keep every tangent and anecdote in manuscripts.
- **Neutral descriptive titles only**, never invent event codenames.
- **The sign-off loop is expected:** Anthony hand-edits the Word finals; his edits become top
  authority; re-sync the Markdown and any generator to his edits before ever regenerating.

### Step 0, De-garble (always first)
Hold `references/asr-glossary.md` in mind while reading. Also load
`~/Projects/education-recaps/references/CHURCH-VOCABULARY.md`, the master vocabulary and
closed session rulings; if it and this skill disagree, CHURCH-VOCABULARY.md is newer. Reconstruct
the intended church meaning throughout. Never let a mangled word ("product", "pricing",
"customer", "food/breathing", "immunoglobulin", "milliliter", etc.) reach any output. Where a
passage is genuinely unrecoverable, mark `[unclear in recording]` rather than invent content.

**Anthony's own notes are ground truth.** If he provides notes he took in the room (often
incomplete), reconcile the transcript against them and **prefer his notes** for church specifics,
numbers, and names. Example: his July 12 notes corrected the transcript's "seven days of
self-evaluation" to **Elohim Academy, finishing the 70 subjects**. Fold his additions in even
where the transcript was thin.

### Step 1, Segment into unrelated sections
Detect distinct activities/topics. **Merge across breaks when the topic continues**, one
education stays a single section even if interrupted by a break. **Split when the activity
changes**, a meeting/review, a teaching/education, and after-session fellowship are separate
sections. Each unrelated section becomes its own clean-transcript file.

### Step 2, Clean transcript per section (ALWAYS produced) → Markdown
For each section write one `.md` file:
- De-garbled, in **readable paragraph format** (no timestamps, no "Speaker 4" lines).
- **Main speaker unlabeled**, flowing as normal paragraphs. **Other participants labeled**
  with a bold name lead-in at the start of their turn: `**Sister Mercy:** …`. Use names where
  the transcript gives them; otherwise `**A brother:**` / `**A sister:**`.
- Faithful and complete: keep all substance (do NOT summarize), but drop pure filler, false
  starts, stutters, and dead-air chatter so it reads cleanly. Keep even the after-session
  fellowship section (just cleaned), Anthony wants that as its own file too.
- Begin with an H1 title and a one-line note of what the section is and its rough time range.
- Save to `~/Projects/education-recaps/transcripts/<recording name>/`, numbered in
  order, e.g. `2026-07-12, 1. First-Half Review (clean transcript).md`. (Location can differ
  for non-church inputs; ask if unclear.)

### Step 3, Meeting / Review summary (when a review/business/strategy section exists) → Word
Clear, plain, organized voice. NOT sermon-y; no forced "Let us…" closers, no heavy lexicon.
Structure:
- A short purpose line (what the meeting was and when).
- **Numbers at a Glance**, bullets or a small table of the key metrics.
- **What the Data Tells Us**, bullets / short paragraphs.
- **Attention** callouts for the two or three key insights.
- **Direction / Decisions**, bullets. Include action items (owner / task / due) if any.
This mode SUMMARIZES and is concise by design.

**But if Anthony says a summary is "missing information," deliver that section more fully**, closer to a manuscript, rebuilt from the clean transcript, while keeping good delivery (table for
numbers, bulleted insights, the unit-leader path as a numbered list, participant Q&A preserved as
quotes, recap box for the direction). Faithful completeness beats brevity when he asks for it.

### Step 4, Education polished manuscript (when a teaching section exists) → Word
Act as an expert theological editor and scribe. Produce a highly readable manuscript that
**retains 100% of the original teaching, stories, and examples**, removing only conversational
clutter. Rules:
- **Scripture:** when a verse is referenced (or a lead-in like "Let us read…" appears), drop
  the lead-in and insert the formatted verse as a **blockquote** with the **reference in
  bold**, then the verse text. Default **NIV, unlabeled**; if the speaker names another
  version (KJV/ESV), use it and label in parentheses at the end.
- **Surgical cleanup:** fix grammar, stutters, false starts, and fillers. **Do not
  summarize**, every argument, story, analogy, and theological point is preserved.
- **Speakers:** the main speaker (the teacher) is **unlabeled**, flowing as body paragraphs.
  Other participants' substantive contributions go in a **blockquote labeled with their name**.
  Remove isolated phatic interjections ("Amen," "God bless you," "Hallelujah") unless part of a
  larger sentence.
- **Deliver by content shape, do NOT leave it wall-to-wall prose.** Retaining 100% of the
  teaching does **not** mean everything becomes a paragraph. Match each passage to its natural
  form (this is about *delivery*, not *content*, same words, better shape):
  - Something the speaker enumerates ("first… second…", the two marks, three missions, four
    roles, eight competencies) → a **numbered or bulleted list**, not a run-on sentence.
  - Parallel points or steps → **bullets**; a cluster of metrics → a small **table**.
  - Stories, arguments, analogies → **paragraphs** (H2 for topic shifts, H3 for sub-topics; break
    up walls of text).
  - A key takeaway → an **Attention / Key Point** callout; a big section's gist → a **recap box**
    ("In short / Key points"), an addition that keeps everything, never a cut.
  Hand-author the manuscript for this. A mechanical Markdown→Word conversion of a prose transcript
  yields prose-only output (the mistake in the first July 12 draft); choose a delivery per passage.
- **Sensitive passages:** keep them, faithfully cleaned. Do not remove or soften (Anthony's
  standing choice) unless he says otherwise for a given transcript.

### Combine into one document (on request)
By default each section is its own file. But Anthony may ask for the **whole session in one
document**, e.g. a Review then an Education, in the order they happened. Assemble them into a
single Word file with **Part dividers** ("Part One / Part Two"), chronological, each part
delivered by content shape. Keep the clean transcripts as separate `.md` files regardless.

## Voice

Be **faithful to the speaker** in every mode. Do NOT rewrite transcript content into WATV
sermon prose. The `watv-voice` skill is not a rewriter here; consult it only for correct church
terminology or a light optional intro line. Faithfulness beats stylistic polish.

## Word-doc formatting (Python generators with python-docx)

The generators are Python (`~/Projects/education-recaps/generators/*.py`, shared styling in
`generators/word-helpers.py`). Run them with a Python that has python-docx, for example
`/Library/Frameworks/Python.framework/Versions/3.13/bin/python3 generators/<generator>.py` from
the project folder (the plain `/usr/bin/python3` has no python-docx). The old docx-js route
(`NODE_PATH` into `website-to-word/node_modules`) is retired; that folder no longer exists. The
layout rules below describe the look the Python helpers reproduce; the twips and `TableLayoutType`
notes are from the old JS builder and apply only as layout intent.

**The durable generators, the reusable builder set, worked examples, and plain-language guides
live in the git-backed project `~/Projects/education-recaps/`** (see its `docs/` and
`generators/`). Reuse that builder set, do NOT re-author styling from scratch, and never leave a
generator in `/private/tmp` (it's volatile). Builders and patterns:

- US-Letter page: `page: { size: { width: 12240, height: 15840 } }`, 1-inch margins. One
  `Paragraph` per line (never `\n`). Sizes are half-points (`size: 22` = 11pt). Colours defined
  once: `INK` body, `ACCENT` navy, `MUTED` grey, `SCRIP` scripture-blue.
- **Headings:** `h2` (navy) topic shifts, `h3` (blue) sub-topics; `title/subtitle/tagline/note`
  for the shell; `rule()` divider.
- **Part divider** `part(kicker, heading, sub)`: gold ALL-CAPS kicker + large navy heading + thick
  navy bottom rule. Use **text colour + border, NOT a filled band with white text** (a full-width
  shaded band renders white-on-white / vanishes in QuickLook).
- **Lists:** `bullet` / `bulletLead` (`bullet: { level: 0 }`); **numbered lists are manual**, `num(n, text)` / `numLead(n, lead, rest)` write "1." "2." as bold runs with a hanging indent, so
  each list restarts cleanly at 1 (Word's auto-numbering continues across separate lists).
- **Metrics table** `metricsTable(rows)`: 2-col (Measure | value), navy header, alternating fill.
  **Gotcha:** set `columnWidths` in twips **and** `layout: TableLayoutType.FIXED`, with each
  cell's width in DXA, percentage-only widths collapse columns to one character. Content width on
  US-Letter/1-inch = `12240 − 1440 − 1440 = 9360` twips.
- **Scripture blockquote** `scripture(ref, verse)`: indented, left border, pale-blue fill; bold
  ref then verse.
- **Participant quote** `quote(name, text)`: indented, grey left bar, bold "Name:" lead-in.
- **Attention / Key Point callout** `attention(label, text)`: gold-bordered, cream fill.
- **Recap box** `recap(heading, items[])`: blue-grey fill, navy left bar, a boxed "In short / Key
  points" summary, visually distinct from the gold callout.

Save Word docs to `~/Projects/education-recaps/recaps/`. When rebuilding an existing recap, move
the old file to `recaps/Superseded/` first (never delete). **Finalized documents in `recaps/` may
be hand-edited Word files** (Anthony opens and edits the `.docx` directly), never mechanically
regenerate over a hand-edited final without first re-syncing the generator/source content to match
his edits, or you will silently discard his corrections.

## Verify before handing off

- **Layout, whole document:** QuickLook (`qlmanage -t -s 1400 -o <dir> file.docx`) only renders
  **page one** and skips full-width paragraph shading, so also convert to HTML
  (`textutil -convert html -output preview.html file.docx`) and view it (serve on localhost and
  open in the browser pane, `file://` is blocked). Confirm tables, numbered/bulleted lists,
  callouts, and recap boxes all render, with no walls of text. (LibreOffice/poppler are NOT
  installed on this Mac.)
- **No garble leaked:** `textutil -convert txt -stdout file.docx` and grep for
  product/pricing/customer/breathing/food/immunoglobulin/milliliter, expect none (watch for
  false positives like "productive").
- **Completeness & retention:** spot-check each teaching point, story, and scripture against the
  transcript **and Anthony's notes**, especially any section he said was "missing information."

## Backup

Two homes, on purpose (since 2026-07-14 everything for a recording lives in the project):
- **Everything for the recordings**, transcripts, notes + per-session corrections canon,
  generators, official reference transcripts, and the finished Word docs (`recaps/`, with
  `recaps/Superseded/` for replaced versions, these finals are often hand-edited by Anthony, so
  don't regenerate over one without re-syncing first, see Step 4 note above) →
  `~/Projects/education-recaps/` (private GitHub repo; commit & push as you work). Do NOT save
  into `~/Documents/Church & Ministry/` anymore, pointer notes there redirect here.
- **This skill (the reusable recipe + glossary)** → the git-backed `claude-skills` repo.

When an education was taught from an official EduLMS video, keep that video's transcript in
`references/` and treat it as authoritative for slide content (definitions, numbered lists,
scriptures); Anthony's in-room notes stay authoritative for live-session facts.

## How Anthony uses this (plain language)

Anthony is not a programmer. He just says things like:
- "Clean up this transcript" (and points at a file or drops one in Downloads),
- "Give me the clean transcript, split by section," or
- "Make the review summary and the education manuscript."
Then this skill de-garbles the transcript, splits it into sections, writes a clean Markdown
transcript for each, and, when there is a meeting or a teaching, a Word summary and/or a
polished Word manuscript, saving them into his Church & Ministry folders and showing them to
him. He never touches the transcript or any code.
