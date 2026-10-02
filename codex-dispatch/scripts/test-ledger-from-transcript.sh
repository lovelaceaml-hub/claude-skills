#!/bin/bash
# test-ledger-from-transcript.sh -- behaviour tests for ledger-from-transcript.py's
# --agent selector and --latest live-transcript refusal (Workflow Prune 2, Lane 3).
#
# These are behaviour tests, not source-text regexes: every case invokes the
# real script against fixture transcripts and checks its exit code and
# output/ledger row, never greps the script's own source.
#
# Every case runs in its own mktemp directory tree so the real transcript
# directory (~/.claude/projects) and the live ledger CSV are never touched:
# LEDGER_TRANSCRIPT_ROOT points the script at a fixture root, LEDGER_PATH
# points ledger-append.sh at a scratch CSV, and QUOTA_STATUS_FILE points at a
# path that does not exist so both baseline and new runs read "unavailable"
# deterministically instead of racing the real quota collector.
#
# Written for macOS's default bash/date/touch (this is a Mac-only harness,
# matching ledger-append.sh's own note); `date -v` is BSD date.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$SCRIPT_DIR/ledger-from-transcript.py"
APPEND="$SCRIPT_DIR/ledger-append.sh"
FIXTURES="$SCRIPT_DIR/fixtures/ledger-from-transcript"

PASS_COUNT=0
FAIL_COUNT=0

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  echo "PASS: $1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  echo "FAIL: $1"
}

SCRATCH_ROOT="$(mktemp -d)"
# Canonicalize: macOS's TMPDIR is under /var, a symlink to /private/var, and
# Python's os.getcwd() (used by the script's project_dir_for) always returns
# the resolved physical path. Resolving once here keeps the bash-computed
# project-dir name and the script's own computed name identical.
SCRATCH_ROOT="$(cd "$SCRATCH_ROOT" && pwd -P)"
trap 'rm -rf "$SCRATCH_ROOT"' EXIT

new_case_dir() {
  mktemp -d "$SCRATCH_ROOT/case.XXXXXX"
}

# The real ledger is shared and append-only: fingerprint it now and prove
# at the end that no case touched it.
REAL_LEDGER="/Users/anthony/Projects/docs/orchestrator-ledger.csv"
fingerprint() {
  if [ -f "$1" ]; then stat -f '%z:%m' "$1"; else echo missing; fi
}
REAL_LEDGER_BEFORE="$(fingerprint "$REAL_LEDGER")"

# Prints one column of the LAST row of a ledger CSV (real CSV parsing, so
# quoted commas in notes never shift columns).
csv_last() {
  python3 -c '
import csv, sys
rows = list(csv.DictReader(open(sys.argv[1], newline="")))
print(rows[-1].get(sys.argv[2], "") if rows else "")
' "$1" "$2"
}

# Runs the script on one fixture (positional path) into a fresh scratch
# ledger and prints that ledger's path.
run_positional() {
  local fixture="$1"; shift
  local case_dir ledger
  case_dir="$(new_case_dir)"
  ledger="$case_dir/ledger.csv"
  LEDGER_PATH="$ledger" QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" "$FIXTURES/$fixture" project=test role=executor outcome=pass \
      timestamp_utc=2020-01-01T00:00:00Z "$@" >"$case_dir/out.txt" 2>&1 || true
  printf '%s' "$ledger"
}

# The script computes its project dir as <root>/<cwd with "/" -> "-">; this
# mirrors that so fixtures land where the script will look for them.
project_dir_name() {
  printf '%s' "$1" | sed 's#/#-#g'
}

# Build <root>/<project-dir-for-workdir>/session1/subagents/ and return it.
setup_session_dir() {
  local root="$1" workdir="$2"
  local pname
  pname="$(project_dir_name "$workdir")"
  local subdir="$root/$pname/session1/subagents"
  mkdir -p "$subdir" "$workdir"
  printf '%s' "$subdir"
}

# ---------------------------------------------------------------------------
# Case 1: --agent finds the right fixture (by file name).
# ---------------------------------------------------------------------------
test_agent_found() {
  local case_dir root workdir subdir ledger out rc
  case_dir="$(new_case_dir)"
  root="$case_dir/transcripts-root"
  workdir="$case_dir/workdir"
  subdir="$(setup_session_dir "$root" "$workdir")"
  cp "$FIXTURES/agent-a1111111111111111.jsonl" "$subdir/"
  cp "$FIXTURES/agent-a2222222222222222.jsonl" "$subdir/"

  ledger="$case_dir/ledger.csv"
  out="$(cd "$workdir" && LEDGER_TRANSCRIPT_ROOT="$root" LEDGER_PATH="$ledger" \
    QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" --agent a2222222222222222 \
      project=test section=agent-found role=executor outcome=pass \
      timestamp_utc=2020-01-01T00:00:00Z 2>&1)"
  rc=$?

  if [ "$rc" -ne 0 ]; then
    fail "--agent finds the right fixture (exit $rc): $out"
    return
  fi
  if grep -q "a2222222222222222" "$ledger" 2>/dev/null; then
    pass "--agent finds the right fixture and writes its thread_id"
  else
    fail "--agent finds the right fixture: ledger row missing thread_id a2222222222222222 ($out)"
  fi
}

# ---------------------------------------------------------------------------
# Case 2: --agent with an unknown id exits non-zero with a clear message.
# ---------------------------------------------------------------------------
test_agent_unknown() {
  local case_dir root workdir subdir ledger out rc
  case_dir="$(new_case_dir)"
  root="$case_dir/transcripts-root"
  workdir="$case_dir/workdir"
  subdir="$(setup_session_dir "$root" "$workdir")"
  cp "$FIXTURES/agent-a1111111111111111.jsonl" "$subdir/"

  ledger="$case_dir/ledger.csv"
  out="$(cd "$workdir" && LEDGER_TRANSCRIPT_ROOT="$root" LEDGER_PATH="$ledger" \
    QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" --agent doesnotexist999 \
      project=test section=agent-unknown role=executor outcome=pass 2>&1)"
  rc=$?

  if [ "$rc" -eq 0 ]; then
    fail "--agent with an unknown id exits non-zero (got exit 0): $out"
    return
  fi
  if echo "$out" | grep -qi "doesnotexist999"; then
    pass "--agent with an unknown id exits non-zero ($rc) naming the id"
  else
    fail "--agent unknown-id message does not name the id: $out"
  fi
}

# ---------------------------------------------------------------------------
# Case 2b: --agent resolves a transcript through the first-line fallback in
# find_by_agent_id() when the file name does not carry the agent id (only
# the transcript's own first-line "agentId" field does).
# ---------------------------------------------------------------------------
test_agent_found_by_first_line_fallback() {
  local case_dir root workdir subdir ledger out rc
  case_dir="$(new_case_dir)"
  root="$case_dir/transcripts-root"
  workdir="$case_dir/workdir"
  subdir="$(setup_session_dir "$root" "$workdir")"
  # agent-a1111111111111111.jsonl: file name carries a different id, so a
  # match here would prove the file-name check alone, not the fallback.
  cp "$FIXTURES/agent-a1111111111111111.jsonl" "$subdir/"
  # agent-renamed-fixture.jsonl: file name carries no agent id at all;
  # only its first line's "agentId" field is a4444444444444444.
  cp "$FIXTURES/agent-renamed-fixture.jsonl" "$subdir/"

  ledger="$case_dir/ledger.csv"
  out="$(cd "$workdir" && LEDGER_TRANSCRIPT_ROOT="$root" LEDGER_PATH="$ledger" \
    QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" --agent a4444444444444444 \
      project=test section=agent-first-line-fallback role=executor outcome=pass \
      timestamp_utc=2020-01-01T00:00:00Z 2>&1)"
  rc=$?

  if [ "$rc" -ne 0 ]; then
    fail "--agent resolves via the first-line fallback (exit $rc): $out"
    return
  fi
  if grep -q "a4444444444444444" "$ledger" 2>/dev/null; then
    pass "--agent resolves agent-renamed-fixture.jsonl via the first-line agentId fallback"
  else
    fail "--agent first-line fallback: ledger row missing thread_id a4444444444444444 ($out)"
  fi
}

# ---------------------------------------------------------------------------
# Case 3: --latest refuses while two fixtures are "live" (modified inside
# the 120s window).
# ---------------------------------------------------------------------------
test_latest_two_live() {
  local case_dir root workdir subdir ledger out rc
  case_dir="$(new_case_dir)"
  root="$case_dir/transcripts-root"
  workdir="$case_dir/workdir"
  subdir="$(setup_session_dir "$root" "$workdir")"
  cp "$FIXTURES/agent-a1111111111111111.jsonl" "$subdir/"
  cp "$FIXTURES/agent-a2222222222222222.jsonl" "$subdir/"
  cp "$FIXTURES/agent-a3333333333333333.jsonl" "$subdir/"

  # a1: 10 minutes old, well outside the 120s live window.
  touch -t "$(date -v-600S +%Y%m%d%H%M.%S)" "$subdir/agent-a1111111111111111.jsonl"
  # a2 and a3: modified seconds ago -- two live transcripts at once.
  touch -t "$(date -v-30S +%Y%m%d%H%M.%S)" "$subdir/agent-a2222222222222222.jsonl"
  touch -t "$(date -v-10S +%Y%m%d%H%M.%S)" "$subdir/agent-a3333333333333333.jsonl"

  ledger="$case_dir/ledger.csv"
  out="$(cd "$workdir" && LEDGER_TRANSCRIPT_ROOT="$root" LEDGER_PATH="$ledger" \
    QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" --latest \
      project=test section=latest-two-live role=executor outcome=pass 2>&1)"
  rc=$?

  if [ "$rc" -ne 2 ]; then
    fail "--latest refuses while two fixtures are live (got exit $rc, want 2): $out"
    return
  fi
  if echo "$out" | grep -q "a2222222222222222" && echo "$out" | grep -q "a3333333333333333"; then
    pass "--latest refuses (exit 2) while two fixtures are live, naming both"
  else
    fail "--latest refusal message does not name both live transcripts: $out"
  fi
}

# ---------------------------------------------------------------------------
# Case 4: --latest works when only one of three fixtures is still live.
# ---------------------------------------------------------------------------
test_latest_one_live() {
  local case_dir root workdir subdir ledger out rc
  case_dir="$(new_case_dir)"
  root="$case_dir/transcripts-root"
  workdir="$case_dir/workdir"
  subdir="$(setup_session_dir "$root" "$workdir")"
  cp "$FIXTURES/agent-a1111111111111111.jsonl" "$subdir/"
  cp "$FIXTURES/agent-a2222222222222222.jsonl" "$subdir/"
  cp "$FIXTURES/agent-a3333333333333333.jsonl" "$subdir/"

  # a1 and a2: old. a3: modified seconds ago -- the only live transcript,
  # and also the most recently modified, so --latest should pick it.
  touch -t "$(date -v-600S +%Y%m%d%H%M.%S)" "$subdir/agent-a1111111111111111.jsonl"
  touch -t "$(date -v-500S +%Y%m%d%H%M.%S)" "$subdir/agent-a2222222222222222.jsonl"
  touch -t "$(date -v-10S +%Y%m%d%H%M.%S)" "$subdir/agent-a3333333333333333.jsonl"

  ledger="$case_dir/ledger.csv"
  out="$(cd "$workdir" && LEDGER_TRANSCRIPT_ROOT="$root" LEDGER_PATH="$ledger" \
    QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" --latest \
      project=test section=latest-one-live role=executor outcome=pass 2>&1)"
  rc=$?

  if [ "$rc" -ne 0 ]; then
    fail "--latest works with one live fixture (exit $rc): $out"
    return
  fi
  if grep -q "a3333333333333333" "$ledger" 2>/dev/null; then
    pass "--latest works with one live fixture and selects the most recent transcript"
  else
    fail "--latest with one live fixture did not select the most recent transcript: $(cat "$ledger" 2>/dev/null)"
  fi
}

# ---------------------------------------------------------------------------
# Case 5: positional path usage produces the same CSV row as before the
# change, proved against the baseline script via `git show`.
# ---------------------------------------------------------------------------
test_positional_unchanged() {
  local case_dir baseline args ledger_old ledger_new out_old out_new rc_old rc_new
  case_dir="$(new_case_dir)"
  baseline="$case_dir/baseline-ledger-from-transcript.py"

  if ! git -C "$SCRIPT_DIR" show HEAD:codex-dispatch/scripts/ledger-from-transcript.py \
      > "$baseline" 2>"$case_dir/git-show.err"; then
    fail "positional path usage unchanged: could not read baseline via git show ($(cat "$case_dir/git-show.err"))"
    return
  fi
  # The baseline script resolves ledger-append.sh next to itself; give it one.
  ln -s "$APPEND" "$case_dir/ledger-append.sh"

  args=(project=test section=positional-parity role=executor outcome=pass
        timestamp_utc=2020-01-01T00:00:00Z attempt=1 effort=high
        sandbox=agent-tool network=false notes=parity-check)

  ledger_old="$case_dir/ledger-old.csv"
  ledger_new="$case_dir/ledger-new.csv"

  out_old="$(LEDGER_PATH="$ledger_old" QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$baseline" "$FIXTURES/agent-a1111111111111111.jsonl" "${args[@]}" 2>&1)"
  rc_old=$?
  out_new="$(LEDGER_PATH="$ledger_new" QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    python3 "$SCRIPT" "$FIXTURES/agent-a1111111111111111.jsonl" "${args[@]}" 2>&1)"
  rc_new=$?

  if [ "$rc_old" -ne 0 ] || [ "$rc_new" -ne 0 ]; then
    fail "positional path usage unchanged: baseline exit=$rc_old new exit=$rc_new (baseline: $out_old) (new: $out_new)"
    return
  fi
  if diff -u "$ledger_old" "$ledger_new" > "$case_dir/row.diff" 2>&1; then
    pass "positional path usage produces the same CSV row as before the change"
  else
    fail "positional path usage differs from baseline: $(cat "$case_dir/row.diff")"
  fi
}

# ---------------------------------------------------------------------------
# Case 6: no em dash or en dash in any file this lane wrote.
#
# Not `grep -P`: this Mac's /usr/bin/grep is BSD grep (2.6.0-FreeBSD, no
# Perl regex support), so `-P` fails with "invalid option -- P" on that
# binary; whichever `grep` a given shell resolves to is not something this
# script should depend on. A short Python scan for the two literal
# characters is portable and does not care which grep is on PATH.
# ---------------------------------------------------------------------------
test_no_em_en_dash() {
  local hits rc targets
  targets=("$SCRIPT" "$APPEND" "$SCRIPT_DIR/test-ledger-from-transcript.sh")
  while IFS= read -r -d '' f; do targets+=("$f"); done \
    < <(find "$FIXTURES" -type f -print0)

  hits="$(python3 - "${targets[@]}" <<'PY'
import sys
# Built from code points, never written as the literal characters, so this
# file itself never contains an em dash or en dash byte.
em = chr(8212)
en = chr(8211)
hit = False
for path in sys.argv[1:]:
    try:
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
    except OSError:
        continue
    if em in text or en in text:
        print(path)
        hit = True
sys.exit(1 if hit else 0)
PY
)"
  rc=$?
  if [ "$rc" -eq 0 ]; then
    pass "no em dash or en dash in any file this lane wrote"
  else
    fail "em dash or en dash found in: $hits"
  fi
}

# ---------------------------------------------------------------------------
# Effort (Results tab plan, Lane 5): recorded from the transcript when it
# carries it, the caller's value when it does not, else "not-recorded".
# ---------------------------------------------------------------------------
test_effort_from_transcript() {
  local ledger got
  ledger="$(run_positional agent-a5555555555555555.jsonl section=effort-from-transcript)"
  got="$(csv_last "$ledger" effort 2>/dev/null)"
  if [ "$got" = "xhigh" ]; then
    pass "effort is read from the transcript when the caller passes none (xhigh)"
  else
    fail "effort from transcript: want xhigh, got '$got'"
  fi
}

test_effort_transcript_wins_and_mix_noted() {
  local ledger got notes
  ledger="$(run_positional agent-a6666666666666666.jsonl section=effort-wins effort=low)"
  got="$(csv_last "$ledger" effort 2>/dev/null)"
  notes="$(csv_last "$ledger" notes 2>/dev/null)"
  if [ "$got" = "high" ] && echo "$notes" | grep -q "effort-mix=high:2,medium:1" && echo "$notes" | grep -q "caller-effort=low"; then
    pass "transcript effort wins over a differing caller value; the mix and the caller value are noted"
  else
    fail "effort precedence: want high with mix and caller notes, got effort='$got' notes='$notes'"
  fi
}

test_effort_caller_fallback() {
  local ledger got
  ledger="$(run_positional agent-a1111111111111111.jsonl section=effort-caller effort=max)"
  got="$(csv_last "$ledger" effort 2>/dev/null)"
  if [ "$got" = "max" ]; then
    pass "the caller's effort is used when the transcript carries none"
  else
    fail "caller effort fallback: want max, got '$got'"
  fi
}

test_effort_not_recorded() {
  local ledger got
  ledger="$(run_positional agent-a1111111111111111.jsonl section=effort-none)"
  got="$(csv_last "$ledger" effort 2>/dev/null)"
  if [ "$got" = "not-recorded" ]; then
    pass "effort records not-recorded (never blank) when neither the transcript nor the caller has one"
  else
    fail "effort not-recorded: want not-recorded, got '$got'"
  fi
}

# ---------------------------------------------------------------------------
# One API request repeated on several lines (one per content block, same
# usage) is counted once: request A spans 4 lines keyed by requestId,
# request B spans 2 lines keyed by message.id only, and B's last usage
# (output 7) wins over its first (output 5).
# ---------------------------------------------------------------------------
test_request_counted_once() {
  local ledger got
  ledger="$(run_positional agent-a7777777777777777.jsonl section=request-dedupe)"
  got="$(csv_last "$ledger" input_tokens 2>/dev/null)/$(csv_last "$ledger" cached_input_tokens 2>/dev/null)/$(csv_last "$ledger" output_tokens 2>/dev/null)/$(csv_last "$ledger" total_tokens 2>/dev/null)"
  if [ "$got" = "130/1200/57/1387" ] && csv_last "$ledger" notes | grep -q "2 assistant turns"; then
    pass "each request is counted once (4 repeated lines and a message.id fallback), last usage wins"
  else
    fail "request dedupe: want input/cached/output/total 130/1200/57/1387 and 2 turns, got '$got' notes='$(csv_last "$ledger" notes)'"
  fi
}

# ---------------------------------------------------------------------------
# ledger-append.sh writes only where LEDGER_PATH points.
# ---------------------------------------------------------------------------
test_ledger_append_respects_ledger_path() {
  local case_dir ledger rows
  case_dir="$(new_case_dir)"
  ledger="$case_dir/sub/ledger.csv"
  LEDGER_PATH="$ledger" QUOTA_STATUS_FILE="$case_dir/no-such-quota-status.json" \
    bash "$APPEND" dispatch_id=t1 project=test section=append-path role=executor \
      model=gemini-3.8-flash-high effort=high outcome=landed total_tokens=15 >/dev/null 2>&1
  rows="$(python3 -c 'import csv,sys; print(len(list(csv.DictReader(open(sys.argv[1])))))' "$ledger" 2>/dev/null)"
  if [ "$rows" = "1" ] && [ "$(csv_last "$ledger" outcome)" = "landed" ] && [ "$(csv_last "$ledger" quota_freshness)" = "unavailable" ]; then
    pass "ledger-append.sh writes one row (header created) to the LEDGER_PATH file"
  else
    fail "ledger-append.sh LEDGER_PATH: want 1 landed row, got rows='$rows'"
  fi
}

test_real_ledger_untouched() {
  local after
  after="$(fingerprint "$REAL_LEDGER")"
  if [ "$after" = "$REAL_LEDGER_BEFORE" ]; then
    pass "the real ledger was not touched by any test case"
  else
    fail "the real ledger changed during the tests ($REAL_LEDGER_BEFORE -> $after)"
  fi
}

test_agent_found
test_agent_unknown
test_agent_found_by_first_line_fallback
test_latest_two_live
test_latest_one_live
test_positional_unchanged
test_effort_from_transcript
test_effort_transcript_wins_and_mix_noted
test_effort_caller_fallback
test_effort_not_recorded
test_request_counted_once
test_ledger_append_respects_ledger_path
test_no_em_en_dash
test_real_ledger_untouched

echo "----"
echo "ledger-from-transcript tests: $PASS_COUNT passed, $FAIL_COUNT failed"
if [ "$FAIL_COUNT" -ne 0 ]; then
  exit 1
fi
exit 0
