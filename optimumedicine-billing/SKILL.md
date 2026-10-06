---
name: optimumedicine-billing
description: Anthony's medical-billing day job, NEW work lives in "~/Projects/NEW OPTIMUMEDICINE" (fresh start July 28, 2026; the old ~/Projects/OptimuMedicine is history-only and must not be read for new reporting work). Covers the confidentiality/PHI boundaries, the approved reports-automation plan, orientation to the billing systems, and document-building conventions. Use before ANY OptimuMedicine work, and for anything touching Advanced Claims (AC) reports, the billing mastersheet, or billing-department deliverables.
compatibility: "macOS, Anthony's Mac only"
---

# OptimuMedicine (Anthony's day job)

This is Anthony's **job**, not a hobby project: he is the incoming Revenue Cycle Manager over the billing department of an air + ground ambulance company (~$1.2M/month). Everything in it is work data; the source material contains PHI (HIPAA-protected patient information) and confidential company detail.

## FRESH START, July 28, 2026 (Anthony's explicit instruction)

- **The working folder is `~/Projects/NEW OPTIMUMEDICINE`** (curated: Reference Documents, Reports Project, Notes Repository, Company Documents). It is PHI-bearing. **It IS a git repo** with the private remote `github.com/lovelaceaml-hub/new-optimumedicine` (Anthony's explicit call, recorded 2026-08-19 with the confidentiality risk named and accepted): the allow-list `.gitignore` tracks ONLY the root guidance, `Reports Project/{docs,scripts,output}`, and the team-facing SOP travel set; everything PHI-bearing (`Reference Documents/`, `Company Documents/`, `SOP Project/Manager/`, `SOP Project/working/`, real reports) stays ignored. Commit+push at every step boundary is the rollback mechanism. Never `git add -f`, never weaken the `.gitignore`.
- **Do NOT read or reuse the old `~/Projects/OptimuMedicine` for new work.** Anthony: "I don't want you to view that old project at all. I want you to start fresh." That includes its Section1.m, mastersheet, AC-REPORTING-STANDARD.md, and report_pipeline scripts. The old-project sections further down in this skill are retained for historical context of the old repo only.
- **Reports plan of record (v2, hardened by a 4-reviewer adversarial counter-review + grill interview on July 29, 2026):** `NEW OPTIMUMEDICINE/Reports Project/docs/REPORTS-AUTOMATION-PLAN.md`, with `BENCHMARKS.md`, `MPCLOUD-SUPPORT-EMAIL.md`, and the review log `PLAN-REVIEW-2026-07-29.md` beside it. Summary: 8 scheduled AdvanceReporting email exports (one many-per-claim family each; reports 2/8 are EVENT HISTORIES needing latest-row-per-claim dedup + distinct-claims=rows assertions) auto-filed by Power Automate + daily bank pull (CSV capability unverified) + weekly ESO export → OneDrive `RCM Data Drop` → working workbook + values-only published snapshot (no patient names/notes) for leadership+billers; 21 AR Codes in 5 queues replace Notes2. Key verified facts: HRS §431:13-108 = 15/30 days from payer receipt, **15% interest**, covers HMSA (mutual benefit society), excludes ERISA self-funded/government; VA = 4 programs (VetRide 30d, community care 90d, VCA 180d); Med-QUEST plans incl. UnitedHealthcare Community Plan, NOT UHA; the scheduler has TWO timezone pickers (UTC + Eastern defaults) and defaults to ONE agency selected; the vendor field list on disk is incomplete, Week 0 verifies every field live before anything is built. **Track A (Mac side) is BUILT and independently verified (July 29, 2026)**: `Reports Project/{scripts,output}`: 92 .pq queries → `output/BuildWorkbook.bas` (run `BuildAll` on Windows), reference workbooks (production + TEST), 115-file synthetic suite + independent answer key, PHI-stripping publisher. **Track B runs on the WORK laptop, driven by a Claude Code session there: its entry point is `Reports Project/docs/WORK-PC-BRIEFING.md`, its transport is the staged PHI-free `Reports Project/output/take-to-work/` folder.** Grill-2 locked: permission probe first; MP Cloud email committed 2026-07-30; backfill = 2 billers + Anthony; cutover gate #8 = named backup does one supervised publish run; leadership sees results first. On the Mac, `docs/REPORT-SPECS.md` is the schema authority, Week-0 captures update it FIRST, then everything regenerates.

## SOP Project (planned August 7, 2026, Steps build, plan approved)

- **Plan of record:** the original Claude plan file (`~/.claude/plans/i-have-added-all-steady-waffle.md`) no longer exists; read `/Users/anthony/Projects/NEW OPTIMUMEDICINE/docs/PLAN-SOP-CONTROLLED-LIBRARY.md` and `docs/PLAN-SOP-FLAG-RESOLUTION.md` before ANY SOP Project work. The original plan held 17 grilled decisions, the three Explore content maps of the whole source corpus (39 transcripts + received notes + ops manual + MP Help Center + AdvanceReporting), the ~58-file inventory, writer/verifier pipeline, and verification rubric.
- Deliverable: `NEW OPTIMUMEDICINE/SOP Project/`: lifecycle SOPs + payer playbooks distilled from `Reference Documents/`. Team-facing and travel-ready for work OneDrive EXCEPT `Manager/` and `working/`, which never travel. Internal staff appear as roles only; external payer contacts stay, confined to "External contacts" blocks.
- Non-negotiables from the grill: practice wins with the official MP way noted; uncertain/garbled facts included with ⚠️ VERIFY flags mirrored in VERIFY-REGISTER.md; a canonical glossary because transcripts garble names (ability→Availity, Edna Texas→Aetna Texas, CEPBA→VA Community Care portal); reporting SOPs document the current system AS THE NOTES DESCRIBE IT, never Anthony's Reports Project builds, with "Future improvement" pointers to REPORTS-AUTOMATION-PLAN.md.
- Build = one Step per fresh chat; session state lives in `SOP Project/working/BUILD-STATE.md`.

## Pulling new Plaud work transcripts (recipe, verified 2026-08-19)

The transcript corpus is `NEW OPTIMUMEDICINE/Reference Documents/Transcripts/` (PHI-bearing, gitignored, never goes to GitHub; OneDrive2-OptimuMedicine or Google Drive are allowed since 2026-09-22). New work recordings arrive in Personal Plaud; the exporter is `~/Projects/personal-plaud/scripts/export_optimumedicine_notes.py` (its `DEST_DIR` points at Transcripts/ since 2026-08-19).

1. `cd ~/Projects/personal-plaud && .venv/bin/python3 scripts/export_optimumedicine_notes.py --scan` (read-only; writes `data/optimumedicine_scan.{md,json}`). Snapshot the JSON into the session's working folder immediately.
2. **Filename-dedupe gate:** compute each candidate's target filename (the target recording's title through `export.filename`; a not-yet-split section child renders as `<parent date> - <section title>`) and EXCLUDE every candidate whose file already exists in Transcripts/. Old `-pN` split children reappear in every scan with no export keys, that residue is expected, not an error, and naive auto-approval would duplicate them.
3. Auto-approve unambiguous work candidates (billing title AND keywords, no church vocab). **Anthony picks** mixed-recording sections and weak-keyword candidates, his call is required, every time.
4. `--apply --ids <approved,comma-separated>`: never `--all`, never `--force-reexport`, and no re-scan between review and apply (apply reads the saved scan JSON).
5. **Verify against DISK, not scan flags:** every approved id has an `optimumedicine.exported.<id>` settings key AND a file in Transcripts/; filenames carry `YYYY-MM-DD - ` prefixes; church-vocab grep on ALL new files (hits are fine only in sections Anthony knowingly approved as mixed); mixed parents keep all their sections in the Plaud DB; old + new file count reconciles exactly.
6. A work recording with ZERO billing-keyword matches is not a scan candidate and cannot go through `--apply`; export it with the exporter's own mechanics (`_refile_and_reclean` → `_export_one` → set the export key) and log the deviation.

## Real data always, when it exists (standing rule, updated August 27, 2026)

Anthony's words (2026-08-27): *"I need real data to always be used when available."* This SUPERSEDES the July 29 mock-first rule for reporting deliverables.

- **When real Advanced Claims exports exist, resolved through `NEW OPTIMUMEDICINE/New Reports/_Control/REPORT-MANIFEST.csv` (canonical_path column), they ARE the data source for any reporting deliverable.** Never build a deliverable on synthetic data when a real export covers it; a synthetic deliverable presented where real data existed is a defect (this happened once, 2026-08-26/27, and required a full rebuild).
- Mock data remains correct ONLY for: (a) anything committed to Git or shown outside the PHI boundary (the demo fixture `Billing-AR-Workbook.xlsx` and its answer keys stay synthetic); (b) work where no real export exists yet; (c) when Anthony explicitly asks for mock.
- Real-data outputs live only under gitignored paths (`Reports Project/workbooks/`) or Anthony-approved work OneDrive locations, mode 0600 locally.
- The real Billing & AR workbook: builder `Reports Project/scripts/build_real_billing_ar_workbook.py`, independent 50-gate verifier `verify_real_billing_ar_workbook.py`, doc `Reports Project/docs/RCM-REAL-AR-WORKBOOK.md`.

The original July 29 rule text (retained for the cases above where mock still applies): *"never wait for or look for real spreadsheets or reports unless I specifically say it. Instead create them with mock information based on the fields and measures in AC reports."*

- **Do not block on, hunt for, or ask him to fetch a real AC export, spreadsheet, or report.** The only exception is when he explicitly names a real file to use in that request.
- Instead, **generate mock data yourself** in the **same format as the real AC reports**: identical column names (including the quirks: repeated header row, `Primary Payer  Class` with two spaces), same field order, same measures, same value domains (CARC codes, HCPCS, payer classes, workflow tags, aging buckets). `Reports Project/docs/REPORT-SPECS.md` is the schema authority; `Reports Project/scripts/make_test_data.py` already generates a conforming synthetic suite, reuse it rather than inventing a new generator.
- **Mock patient identifiers only, no real PHI, ever.** Synthetic claim numbers, patient IDs, names, DOBs, and dates of service. This is what keeps the work HIPAA-safe.
- **Before generating, ask him two things:** (1) what **date range** the data should cover, and (2) **how many rows / patients / claims** (plus any other scale or mix he wants, payer split, denial rate, agency count). Questions, clarifications, and "let me see this file" requests are always fine.
- Applies in **both Claude and Codex**, every time, without being re-asked.

## The one rule that protects the job, verify before EVERY commit

The repo pushes to the private GitHub remote `lovelaceaml-hub/OptimuMedicine`, and its `.gitignore` is an **allow-list**: `*` ignores everything, then un-ignores ONLY `.gitignore`, `docs/`, `output/`, and `scripts/`.

- **Only `docs/`, `output/`, `scripts/` reach GitHub. Nothing with PHI, patient identifiers, or real employee names may ever be placed in those three folders.** Anonymize first.
- Confidential-and-local **by design** (ignored, leave them that way): the root meeting transcripts, `transcript-clean.md`, `Notes/`, `Provided Documents/`, `Reports/` (real AC exports live here), `Management/` (the real-names team deliverables), `working/`, `qa/`.
- **Never `git add -f`** anything here. Before committing, run `git status --porcelain` and read the staged paths; when in doubt, `git diff --cached --stat`.
- Keep this project isolated from church, personal, and monetization work, no shared examples, data, or cross-references in either direction. The Room already treats OptimuMedicine as a sensitive project requiring typed confirmation.

## Orientation

- Claims pipeline: **Implicit (dispatch) → Microsoft Lists (flights) → ESO (clinical) → Advanced Claims ("AC", the billing system)**. Stripe and QuickBooks are disconnected satellites. ESO→AC silent drops mean unbilled revenue, that risk motivates the missed-claim tracker.
- Team: three billers heading to two + Anthony. Real names, per-person duties, and coverage risks live **locally only** in `Management/Billing-Team-Responsibility-and-Workflow-Map.docx` (built by `Management/build_map.py`) and in the auto-memory note `optimumedicine-billing`. Keep names out of this skill and out of the pushed folders.
- Reporting doc of record: **`docs/AC-REPORTING-STANDARD.md`** (July 28, 2026, it replaces `AC-REPORT-CATALOG.md`, which was written from one sample export). Read the standard's §3 before building any report. Pipeline architecture: `docs/REPORTS-PIPELINE-GUIDE.md`.

## The AC reports pipeline (live)

- System: work-OneDrive folder `Billing Reports/{Drop,Archive}` + `OptimuMedicine-Mastersheet.xlsx`, whose **embedded Power Query** rebuilds its tabs on open from the newest exports in `Drop`, classified by header signature. The M source of truth is `scripts/report_pipeline/queries/Section1.m`; the builder/injector scripts live in `scripts/report_pipeline/`.
- AC CSV quirks: the header row repeats mid-file; rows fan out once per claim workflow tag; the column literally named `Primary Payer  Class` has TWO spaces.
- **Mac Excel cannot complete a scripted Power Query refresh** (the fill needs an interactive consent click, proven with Microsoft's own template). Fill-verification happens on Windows. `Billing Reports/Setup/import_queries.ps1` has Windows Excel re-author all queries natively via COM, the cannot-fail path, safe to rerun.
- Correctness check: `scripts/report_pipeline/expected_kpis.py` against the synthetic data in `Reports/Samples/synthetic/` (snapshot: `expected_kpis_snapshot.txt`).
- Mac Excel gotchas: fully kill Excel between failed opens or `open -a` silently no-ops; `a1`/`a2` are reserved words in Excel AppleScript; Anthony has declined Excel screen access twice, do not re-ask.

## Building documents here

- `python-docx` 1.2.0 IS installed; there is NO pandoc and NO LibreOffice, do not try to install them. Preview a built docx via `textutil` → HTML, or headless Chrome for HTML→PNG.
- The anonymized handbook is built by `scripts/build_handbook.py`; reuse its helpers for new deliverables. For the compiled-report workflow (subagent split + verification), see the `docx-reports` skill.
