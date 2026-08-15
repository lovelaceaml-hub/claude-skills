#!/bin/bash
# ledger-append.sh — append one CSV row to the orchestrator ledger.
#
# Written for macOS's default /bin/bash (3.2 — no associative arrays, no
# `[[ -v ]]`), so it uses plain named variables and a case statement instead.
#
# Usage: ledger-append.sh key=value [key=value ...]
#
# Recognized keys (all optional; unknown keys are warned about and ignored):
#   timestamp_utc dispatch_id attempt project section role model effort
#   sandbox network timed_out canary_ok allowlist_ok thread_id exit_status
#   duration_s input_tokens cached_input_tokens output_tokens total_tokens
#   claude_5h_pct codex_week_pct quota_freshness quota_source
#   concurrency_note outcome notes
#
# timestamp_utc is auto-filled (UTC ISO-8601) if not passed.
# Ledger path defaults to /Users/anthony/Projects/docs/orchestrator-ledger.csv,
# override with LEDGER_PATH.
#
# Controlled vocabularies (empty is allowed for any column; these are the
# values worth relying on for filtering/reporting):
#   role    = executor | critic | independent-reviewer | stub | none
#   outcome = pass | fail | blocked | expected-timeout | setup
#   dispatch_id is unique per `codex exec` invocation. A resumed follow-up
#     within the SAME attempt reuses the id with a `-r<N>` suffix (e.g.
#     `abc123-r1` for the first resume) rather than minting a new id.
#
# Example:
#   /Users/anthony/.claude/skills/codex-dispatch/scripts/ledger-append.sh \
#     dispatch_id=abc123 attempt=1 project="Claude-Codex Orchestrator" \
#     section="Section 1" role=luna model=gpt-5.6-luna effort=max \
#     sandbox=workspace-write network=false timed_out=false canary_ok=true \
#     allowlist_ok=true thread_id=thr_xyz exit_status=0 duration_s=42.3 \
#     input_tokens=1200 cached_input_tokens=300 output_tokens=800 total_tokens=2000 \
#     claude_5h_pct=12 codex_week_pct=34 quota_freshness=fresh \
#     quota_source=/Users/anthony/Projects/ai-usage-dashboard/data/status.json \
#     concurrency_note="one writer" outcome=pass notes="smoke test"

set -euo pipefail

LEDGER_PATH="${LEDGER_PATH:-/Users/anthony/Projects/docs/orchestrator-ledger.csv}"

# Fixed column order — the exact order the header line and every row use.
COLUMNS="timestamp_utc dispatch_id attempt project section role model effort sandbox network timed_out canary_ok allowlist_ok thread_id exit_status duration_s input_tokens cached_input_tokens output_tokens total_tokens claude_5h_pct codex_week_pct quota_freshness quota_source concurrency_note outcome notes"

# One variable per column, all starting empty. bash 3.2 (macOS default) has
# no associative arrays and no `[[ -v ]]`, so plain named variables + a case
# statement stand in for a dict.
v_timestamp_utc=""
v_dispatch_id=""
v_attempt=""
v_project=""
v_section=""
v_role=""
v_model=""
v_effort=""
v_sandbox=""
v_network=""
v_timed_out=""
v_canary_ok=""
v_allowlist_ok=""
v_thread_id=""
v_exit_status=""
v_duration_s=""
v_input_tokens=""
v_cached_input_tokens=""
v_output_tokens=""
v_total_tokens=""
v_claude_5h_pct=""
v_codex_week_pct=""
v_quota_freshness=""
v_quota_source=""
v_concurrency_note=""
v_outcome=""
v_notes=""

for arg in "$@"; do
  key="${arg%%=*}"
  val="${arg#*=}"
  case "$key" in
    timestamp_utc) v_timestamp_utc="$val" ;;
    dispatch_id) v_dispatch_id="$val" ;;
    attempt) v_attempt="$val" ;;
    project) v_project="$val" ;;
    section) v_section="$val" ;;
    role) v_role="$val" ;;
    model) v_model="$val" ;;
    effort) v_effort="$val" ;;
    sandbox) v_sandbox="$val" ;;
    network) v_network="$val" ;;
    timed_out) v_timed_out="$val" ;;
    canary_ok) v_canary_ok="$val" ;;
    allowlist_ok) v_allowlist_ok="$val" ;;
    thread_id) v_thread_id="$val" ;;
    exit_status) v_exit_status="$val" ;;
    duration_s) v_duration_s="$val" ;;
    input_tokens) v_input_tokens="$val" ;;
    cached_input_tokens) v_cached_input_tokens="$val" ;;
    output_tokens) v_output_tokens="$val" ;;
    total_tokens) v_total_tokens="$val" ;;
    claude_5h_pct) v_claude_5h_pct="$val" ;;
    codex_week_pct) v_codex_week_pct="$val" ;;
    quota_freshness) v_quota_freshness="$val" ;;
    quota_source) v_quota_source="$val" ;;
    concurrency_note) v_concurrency_note="$val" ;;
    outcome) v_outcome="$val" ;;
    notes) v_notes="$val" ;;
    *)
      echo "ledger-append.sh: warning: unrecognized key '$key', ignoring" >&2
      ;;
  esac
done

if [ -z "$v_timestamp_utc" ]; then
  v_timestamp_utc="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
fi

# CSV-quote one field: wrap in double quotes, doubling any embedded quotes.
csv_quote() {
  local s="$1"
  s="${s//\"/\"\"}"
  printf '"%s"' "$s"
}

mkdir -p "$(dirname "$LEDGER_PATH")"

if [ ! -f "$LEDGER_PATH" ]; then
  header=""
  for col in $COLUMNS; do
    if [ -z "$header" ]; then
      header="$col"
    else
      header="$header,$col"
    fi
  done
  echo "$header" > "$LEDGER_PATH"
fi

row=""
for col in $COLUMNS; do
  var="v_$col"
  quoted="$(csv_quote "${!var}")"
  if [ -z "$row" ]; then
    row="$quoted"
  else
    row="$row,$quoted"
  fi
done

echo "$row" >> "$LEDGER_PATH"
