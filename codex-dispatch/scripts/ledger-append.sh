#!/bin/bash
# ledger-append.sh: append one CSV row to the orchestrator ledger.
#
# Written for macOS's default /bin/bash (3.2: no associative arrays, no
# `[[ -v ]]`), so it uses plain named variables and a case statement instead.
#
# Usage: ledger-append.sh key=value [key=value ...]
#
# Recognized keys (all optional; unknown keys are warned about and ignored):
#   timestamp_utc dispatch_id attempt project section role model effort
#   sandbox network timed_out canary_ok allowlist_ok thread_id exit_status
#   duration_s input_tokens cached_input_tokens output_tokens total_tokens
#   concurrency_note outcome notes routed_model
#
# DERIVED, not accepted from the caller:
#   followed_table = true/false/unknown, from routed_model vs model. Pass
#   routed_model (what the routing table prescribes for this job) and the
#   comparison is made here -- a dispatch cannot assert its own compliance.
#
# MEASURED, not accepted from the caller:
#   claude_5h_pct codex_week_pct quota_freshness quota_source
# These are read from the collector's status file at append time. Passing
# them is harmless but ignored, with a notice on stderr. quota_freshness is
# `fresh@<generatedAt>` / `stale@<generatedAt>` / `unavailable`, so every row
# carries the age of the reading it was written against. An expired or
# missing window records EMPTY, never 0.
#
# timestamp_utc is auto-filled (UTC ISO-8601) if not passed.
# Ledger path defaults to /Users/anthony/Projects/docs/orchestrator-ledger.csv,
# override with LEDGER_PATH. Tests and smoke runs must always set LEDGER_PATH
# to a scratch file: the real ledger is shared and append-only.
#
# Controlled vocabularies (empty is allowed for any column; these are the
# values worth relying on for filtering/reporting):
#   role    = executor | critic | independent-reviewer | document-fact-reviewer |
#             explorer | doc-writer | stub | none
#   `independent-reviewer` remains valid for historical rows; new
#   document/fact reviews use `document-fact-reviewer`.
#   outcome = pass | fail | blocked | expected-timeout | setup | landed
#   `landed` is what lane-launch.mjs --collect records for an agy lane that
#     finished with a real reply (not yet reviewed); the Results tab counts
#     it as a pass. An agy lane that did nothing records `blocked`.
#   effort  = the reasoning effort used, or `not-recorded` when the source
#     carries none (ledger-from-transcript.py, lane-launch.mjs); blank only
#     on rows written before 2026-10.
#   dispatch_id is unique per `codex exec` invocation. A resumed follow-up
#     within the SAME attempt reuses the id with a `-r<N>` suffix (e.g.
#     `abc123-r1` for the first resume) rather than minting a new id.
#
# Example:
#   /Users/anthony/.claude/skills/codex-dispatch/scripts/ledger-append.sh \
#     dispatch_id=abc123 attempt=1 project="Claude-Codex Orchestrator" \
#     section="Section 1" role=executor model=gpt-6-luna effort=max \
#     sandbox=workspace-write network=false timed_out=false canary_ok=true \
#     allowlist_ok=true thread_id=thr_xyz exit_status=0 duration_s=42.3 \
#     input_tokens=1200 cached_input_tokens=300 output_tokens=800 total_tokens=2000 \
#     routed_model=gpt-6-luna \
#     concurrency_note="one writer" outcome=pass notes="smoke test"

set -euo pipefail

LEDGER_PATH="${LEDGER_PATH:-/Users/anthony/Projects/docs/orchestrator-ledger.csv}"

# Fixed column order: the exact order the header line and every row use.
COLUMNS="timestamp_utc dispatch_id attempt project section role model effort sandbox network timed_out canary_ok allowlist_ok thread_id exit_status duration_s input_tokens cached_input_tokens output_tokens total_tokens claude_5h_pct codex_week_pct quota_freshness quota_source concurrency_note outcome notes routed_model followed_table"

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
v_routed_model=""
v_followed_table=""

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
    routed_model) v_routed_model="$val" ;;
    followed_table)
      echo "ledger-append.sh: warning: followed_table is derived from routed_model vs model, ignoring" >&2
      ;;
    *)
      echo "ledger-append.sh: warning: unrecognized key '$key', ignoring" >&2
      ;;
  esac
done

if [ -z "$v_timestamp_utc" ]; then
  v_timestamp_utc="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
fi

# --- Role vocabulary (enforced, not merely documented) ---------------------
# Reviewed 2026-09-01: rows written between 2026-08-15 and 2026-08-21 carry a
# MODEL name in the role column instead of a role because the vocabulary
# above was documentation only and nothing rejected a bad value. 69 of the
# first 102 rows lost their role that way, and it is not recoverable after the
# fact: the notes do not reliably separate "the reviewer model reviewed this"
# from "the coordinator reviewed that model's output". Practice corrected itself after
# 2026-08-21, so this check exists to stop a regression, not to fix history.
case "$v_role" in
  ""|executor|critic|independent-reviewer|document-fact-reviewer|explorer|doc-writer|stub|none)
    ;;
  *)
    echo "ledger-append.sh: error: role='$v_role' is not in the controlled vocabulary." >&2
    echo "  Valid: executor critic independent-reviewer document-fact-reviewer explorer doc-writer stub none" >&2
    echo "  A model name is not a role. The model belongs in model=, the job in role=." >&2
    exit 2
    ;;
esac

# --- Routing compliance (derived, never asserted) --------------------------
# Decision 13 (2026-08-21): the ledger must record whether a dispatch followed
# the routing table, so drift becomes a number in the weekly report instead of
# something discovered months later. The previous lane rule ("Codex is the
# default") was ignored for months precisely because nothing measured it.
#
# The caller supplies routed_model -- what the routing table prescribes for
# this job. Whether that was FOLLOWED is computed here by comparing it to the
# model actually used, so a dispatch cannot simply claim compliance.
if [ -z "$v_routed_model" ]; then
  v_followed_table="unknown"
elif [ -z "$v_model" ]; then
  v_followed_table="unknown"
elif [ "$v_routed_model" = "$v_model" ]; then
  v_followed_table="true"
else
  v_followed_table="false"
fi

# --- Quota autofill (measured, never caller-supplied) ----------------------
# These four columns used to be plain key=value strings, which meant the
# dispatching model typed the numbers in itself. Verified 2026-08-21: every
# historical row was hand-entered, and identical readings repeat across
# batches spanning hours (rows 62-73 all carry 23/0 over 2h23m, while the
# Claude 5-hour window is a ROLLING window that cannot hold still that long).
# Two separate analyses then reached opposite conclusions from those numbers.
# They are now measured here instead, from the collector's own status file.
#
# A window that is missing or expired records EMPTY, never 0, so "unknown" and
# "plenty of headroom" must never be indistinguishable.
QUOTA_STATUS_FILE="${QUOTA_STATUS_FILE:-/Users/anthony/Projects/ai-usage-dashboard/data/status.json}"

_caller_claude="$v_claude_5h_pct"
_caller_codex="$v_codex_week_pct"

_quota_line="$(/usr/bin/python3 - "$QUOTA_STATUS_FILE" <<'PY' 2>/dev/null || true
import datetime, json, sys

try:
    doc = json.load(open(sys.argv[1]))
except Exception:
    print("\t\tunavailable")
    sys.exit(0)

providers = doc.get("providers") or {}

def util(provider, key):
    """Utilization as an integer string; empty when unknown, missing, or expired."""
    for window in (providers.get(provider) or {}).get("windows") or []:
        if window.get("key") == key:
            if window.get("expired"):
                return ""
            value = window.get("utilization")
            return "" if value is None else str(int(round(float(value))))
    return ""

generated = doc.get("generatedAt") or ""
freshness = "unavailable"
if generated:
    try:
        stamped = datetime.datetime.fromisoformat(generated.replace("Z", "+00:00"))
        age = (datetime.datetime.now(datetime.timezone.utc) - stamped).total_seconds()
        watched = ("claude", "codex")
        ok = all((providers.get(name) or {}).get("ok", True) for name in watched)
        stale = any((providers.get(name) or {}).get("stale", False) for name in watched)
        healthy = age <= 600 and ok and not stale
        freshness = ("fresh" if healthy else "stale") + "@" + generated
    except Exception:
        freshness = "unavailable"

print("\t".join([util("claude", "five_hour"), util("codex", "primary"), freshness]))
PY
)"

if [ -n "$_quota_line" ]; then
  v_claude_5h_pct="$(printf '%s' "$_quota_line" | cut -f1)"
  v_codex_week_pct="$(printf '%s' "$_quota_line" | cut -f2)"
  v_quota_freshness="$(printf '%s' "$_quota_line" | cut -f3)"
  v_quota_source="$QUOTA_STATUS_FILE"
else
  v_claude_5h_pct=""
  v_codex_week_pct=""
  v_quota_freshness="unavailable"
  v_quota_source="$QUOTA_STATUS_FILE"
fi

for _pair in "claude:$_caller_claude:$v_claude_5h_pct" "codex:$_caller_codex:$v_codex_week_pct"; do
  _who="${_pair%%:*}"; _rest="${_pair#*:}"
  _passed="${_rest%%:*}"; _measured="${_rest#*:}"
  if [ -n "$_passed" ] && [ "$_passed" != "$_measured" ]; then
    echo "ledger-append.sh: notice: ignoring caller-supplied ${_who} quota '${_passed}'; measured '${_measured}'" >&2
  fi
done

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
