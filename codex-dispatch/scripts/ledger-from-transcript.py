#!/usr/bin/env python3
"""Append a ledger row for a Claude subagent run, read from its transcript.

Why this exists (decision 2026-09-10): the ledger only ever recorded
codex-dispatch runs. Agent-tool subagents (Sonnet and Opus reviewers,
Sonnet writers) and Antigravity lanes never wrote a row, so in Wave 3 the
ledger held 23 rows for about 46 agent runs and the writing and reviewing
phases, most of the spend, were invisible. Claude Code keeps a transcript
per subagent under
  ~/.claude/projects/<project-dir>/<session-id>/subagents/agent-<id>.jsonl
with per-message token usage and the model name, so the row is derived
from that file after the run, not from anything the subagent claims.

Usage:
  ledger-from-transcript.py <transcript.jsonl> project=... section=...
      role=<executor|critic|independent-reviewer|document-fact-reviewer|explorer|doc-writer>
      outcome=<pass|fail|blocked> [notes=...] [routed_model=...] [concurrency_note=...]

  ledger-from-transcript.py --latest [N] ...   # the N most recent subagent
      transcripts of the newest session for the current project dir (default 1).
      Refuses (exit 2) when more than one subagent transcript under that
      session's subagents/ directory was modified in the last 120 seconds --
      a second subagent is still writing, and picking "the latest" would
      race it. Naming a still-live transcript in the message lets the caller
      wait and retry rather than get a row from a half-written transcript.
      The 120 second window is a heuristic, not proof of a live writer: when
      more than one subagent is alive, pass the transcript path instead.

  ledger-from-transcript.py --agent <agent-id> ...   # resolve the transcript
      whose file name (agent-<agent-id>.jsonl) or first line's "agentId"
      field carries that id, searched under the transcript root. An unknown
      id exits 2 naming the id and the root searched.

  ledger-from-transcript.py --help   # print this usage text and exit 0

Everything after the transcript path (or --latest/--agent selector) is
passed through to ledger-append.sh, which enforces the role vocabulary.
Token columns (each API request counted once: a request spans several
transcript lines, one per content block, all repeating the same usage, so
lines are grouped by requestId, else message.id, and the last usage seen
for each group is summed; "assistant turns" in the notes counts requests):
  input_tokens         = input_tokens + cache_creation_input_tokens
  cached_input_tokens  = cache_read_input_tokens
  output_tokens        = output_tokens
  total_tokens         = the sum of those three
duration_s is last timestamp minus first timestamp. model is the model
named in the transcript; if a transcript mixes models the most frequent
one is used and the mix is noted.
effort: read from the transcript's assistant records ("effort", else
"perTurnEffort"), the most frequent value when they differ, with the mix
noted. The transcript is measured, so it wins over a caller-passed
effort=...; a differing caller value is kept in the notes. When the
transcript carries no effort, the caller's effort=... is used, and when
neither has one the column records "not-recorded", never blank.
Antigravity runs have no transcript here; lane-launch.mjs --collect
records those from agy's JSON reply.

Transcript root: defaults to ~/.claude/projects (the real transcript
directory), override with the LEDGER_TRANSCRIPT_ROOT environment variable.
Tests point this at a fixture directory so the live transcript tree is
never read by the test suite.
"""
import glob
import json
import os
import subprocess
import sys
import time
from collections import Counter
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
APPEND = os.path.join(HERE, "ledger-append.sh")

# A subagent transcript modified more recently than this is still "live":
# the subagent may still be writing to it.
LIVE_WINDOW_SECONDS = 120


def die(msg):
    sys.stderr.write(f"ledger-from-transcript.py: {msg}\n")
    sys.exit(2)


def transcript_root():
    return os.environ.get("LEDGER_TRANSCRIPT_ROOT") or os.path.expanduser("~/.claude/projects")


def project_dir_for(cwd):
    return os.path.join(transcript_root(), cwd.replace("/", "-"))


def live_transcripts(subagents_dir):
    """Subagent transcripts in subagents_dir modified within the live window."""
    now = time.time()
    live = []
    for path in sorted(glob.glob(os.path.join(subagents_dir, "agent-*.jsonl"))):
        try:
            age = now - os.path.getmtime(path)
        except OSError:
            continue
        if age < LIVE_WINDOW_SECONDS:
            live.append(path)
    return live


def latest_transcripts(n):
    pdir = project_dir_for(os.getcwd())
    sessions = sorted(glob.glob(os.path.join(pdir, "*", "subagents")), key=os.path.getmtime, reverse=True)
    if not sessions:
        die(f"no subagent transcripts under {pdir}")
    subagents_dir = sessions[0]
    live = live_transcripts(subagents_dir)
    if len(live) > 1:
        names = ", ".join(os.path.basename(p) for p in live)
        die(
            f"--latest refuses: {len(live)} subagent transcripts in {subagents_dir} "
            f"were modified in the last {LIVE_WINDOW_SECONDS}s (still live): {names}. "
            "Wait for the other subagent to finish, or use --agent <id> to name one explicitly."
        )
    files = sorted(glob.glob(os.path.join(subagents_dir, "agent-*.jsonl")), key=os.path.getmtime, reverse=True)
    return files[:n]


def first_line_agent_id(path):
    try:
        with open(path) as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                try:
                    rec = json.loads(line)
                except json.JSONDecodeError:
                    return None
                return rec.get("agentId")
    except OSError:
        return None
    return None


def find_by_agent_id(agent_id):
    root = transcript_root()
    pattern = os.path.join(root, "**", "subagents", "agent-*.jsonl")
    matches = []
    for path in glob.glob(pattern, recursive=True):
        if os.path.basename(path) == f"agent-{agent_id}.jsonl":
            matches.append(path)
            continue
        if first_line_agent_id(path) == agent_id:
            matches.append(path)
    if not matches:
        die(
            f"--agent {agent_id}: no subagent transcript found under {root} "
            f"(matched by file name agent-{agent_id}.jsonl or the transcript's own agentId field)"
        )
    matches.sort(key=os.path.getmtime, reverse=True)
    return matches[0]


def parse_ts(s):
    return datetime.strptime(s.replace("Z", "+0000"), "%Y-%m-%dT%H:%M:%S.%f%z")


def summarize(path):
    models = Counter()
    efforts = Counter()
    requests = {}
    order = []
    inp = cache_create = cache_read = out = 0
    first = last = None
    agent_id = None
    with open(path) as fh:
        for line_no, line in enumerate(fh):
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue
            ts = rec.get("timestamp")
            if ts:
                t = parse_ts(ts)
                first = t if first is None or t < first else first
                last = t if last is None or t > last else last
            agent_id = agent_id or rec.get("agentId")
            msg = rec.get("message") or {}
            usage = msg.get("usage")
            if rec.get("type") == "assistant":
                effort = rec.get("effort") or rec.get("perTurnEffort")
                if isinstance(effort, str) and effort.strip():
                    efforts[effort.strip()] += 1
            if rec.get("type") == "assistant" and usage:
                # One API request is written as several transcript lines (one
                # per content block), each repeating the same usage. Count
                # each request once: key by requestId, else message.id, else
                # the line itself; the last usage seen for a key wins.
                key = rec.get("requestId") or msg.get("id") or f"line-{line_no}"
                if key not in requests:
                    order.append(key)
                requests[key] = (msg.get("model", "unknown"), usage)
    for key in order:
        model_name, usage = requests[key]
        models[model_name] += 1
        inp += int(usage.get("input_tokens", 0) or 0)
        cache_create += int(usage.get("cache_creation_input_tokens", 0) or 0)
        cache_read += int(usage.get("cache_read_input_tokens", 0) or 0)
        out += int(usage.get("output_tokens", 0) or 0)
    if not models:
        die(f"no assistant usage records in {path}")
    model, _ = models.most_common(1)[0]
    mix = "" if len(models) == 1 else " model-mix=" + ",".join(f"{m}:{c}" for m, c in models.most_common())
    duration = (last - first).total_seconds() if first and last else 0
    effort = efforts.most_common(1)[0][0] if efforts else ""
    effort_mix = "" if len(efforts) <= 1 else " effort-mix=" + ",".join(f"{e}:{c}" for e, c in efforts.most_common())
    return {
        "effort": effort,
        "effort_mix": effort_mix,
        "dispatch_id": f"agent-{agent_id or os.path.basename(path)[6:-6]}",
        "thread_id": agent_id or "",
        "model": model,
        "input_tokens": inp + cache_create,
        "cached_input_tokens": cache_read,
        "output_tokens": out,
        "total_tokens": inp + cache_create + cache_read + out,
        "duration_s": f"{duration:.1f}",
        "mix": mix,
        "turns": sum(models.values()),
    }


def main(argv):
    if not argv:
        die(__doc__)
    if argv[0] in ("--help", "-h"):
        print(__doc__)
        return 0
    if argv[0] == "--agent":
        if len(argv) < 2:
            die("--agent requires an id, e.g. --agent a1b2c3d4e5f6a7b8c")
        agent_id = argv[1]
        rest = argv[2:]
        paths = [find_by_agent_id(agent_id)]
    elif argv[0] == "--latest":
        n = 1
        rest = argv[1:]
        if rest and rest[0].isdigit():
            n = int(rest[0])
            rest = rest[1:]
        paths = latest_transcripts(n)
    else:
        paths = [argv[0]]
        rest = argv[1:]
    passthrough = dict(kv.split("=", 1) for kv in rest if "=" in kv)
    for key in ("project", "section", "role", "outcome"):
        if key not in passthrough:
            die(f"missing {key}=...")
    rc = 0
    for path in paths:
        s = summarize(path)
        caller_effort = passthrough.get("effort", "").strip()
        effort = s["effort"] or caller_effort or "not-recorded"
        effort_note = s["effort_mix"]
        if s["effort"] and caller_effort and caller_effort != s["effort"]:
            effort_note += f" caller-effort={caller_effort}"
        notes = passthrough.get("notes", "")
        notes = (notes + f" [from transcript: {s['turns']} assistant turns{s['mix']}{effort_note}]").strip()
        args = [
            APPEND,
            f"dispatch_id={s['dispatch_id']}",
            "attempt=" + passthrough.get("attempt", "1"),
            f"thread_id={s['thread_id']}",
            f"model={s['model']}",
            f"effort={effort}",
            "sandbox=" + passthrough.get("sandbox", "agent-tool"),
            "network=" + passthrough.get("network", ""),
            "timed_out=false",
            "canary_ok=n/a",
            "allowlist_ok=n/a",
            "exit_status=0",
            f"duration_s={s['duration_s']}",
            f"input_tokens={s['input_tokens']}",
            f"cached_input_tokens={s['cached_input_tokens']}",
            f"output_tokens={s['output_tokens']}",
            f"total_tokens={s['total_tokens']}",
            f"notes={notes}",
        ]
        for k, v in passthrough.items():
            if k not in ("attempt", "effort", "sandbox", "network", "notes"):
                args.append(f"{k}={v}")
        r = subprocess.run(args)
        if r.returncode != 0:
            rc = r.returncode
        else:
            print(f"ledger row: {s['dispatch_id']} {s['model']} {s['total_tokens']:,} tokens {s['duration_s']}s -> {passthrough['section']}")
    return rc


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
