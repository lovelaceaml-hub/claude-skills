#!/usr/bin/env node
// @ts-check
/**
 * codex-dispatch runner — spawns `codex exec` as a background, non-interactive
 * child process and prints exactly one JSON summary line on stdout when it's
 * done (or when it refuses to start). Zero dependencies.
 *
 * Ports the process-management semantics of
 * /Users/anthony/Projects/the-room/orchestrator/lib/child.js (clean env,
 * detached process-group spawn, SIGTERM->SIGKILL, capped tails, hard + idle
 * timeouts) and the JSONL event handling of
 * /Users/anthony/Projects/the-room/orchestrator/adapters/codex.js
 * (thread.started / item.completed / turn.completed / turn.failed), adapted
 * for a one-shot dispatch instead of a long-lived chat seat.
 *
 * Usage:
 *   node dispatch.mjs --cwd <projectRoot> --order <work-order.md>
 *     [--model gpt-6-luna] [--effort max] [--sandbox workspace-write|read-only]
 *     [--resume <thread_id>] [--timeout-s 3600] [--idle-timeout-s 420]
 *     [--events <events.jsonl>] [--last-message <file>] [--allow-network]
 *     [--codex-bin <path>] [--notify-label "<project> — <section>"]
 *     [--notify-dry-run]
 *
 * Always prints exactly one JSON line to stdout and exits 0 if that line's
 * `ok` is true, nonzero otherwise — including on a pre-flight refusal (not a
 * git repo root, missing binary) so a caller only ever needs to parse one
 * line of stdout regardless of how the run ended. This is a deliberate
 * addition beyond "print one line on close": pre-flight refusals reuse the
 * exact same schema so a caller never has to special-case them.
 *
 * When `--notify-label` is set, a summary with `ok:false` triggers a
 * best-effort, generic-only `failure` phone ping via
 * /Users/anthony/Projects/scripts/orchestrator_notify.sh before the summary
 * line is written (see maybeNotifyFailure). `--notify-dry-run` passes
 * `--dry-run` through to that script for tests. Usage errors (argv mistakes
 * caught before the label is parsed) never ping.
 */

import { spawn, execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TAIL_MAX = 64 * 1024; // rolling stdout/stderr tail kept in memory
const STDERR_SUMMARY_CAP = 2000; // stderr_tail cap in the printed summary
const LAST_MESSAGE_CAP = 4000; // last_message cap in the printed summary
const EVENTS_MAX_BYTES = 50 * 1024 * 1024; // cap on the --events JSONL file
const NOTIFY_SCRIPT = '/Users/anthony/Projects/scripts/orchestrator_notify.sh';

// Error classification (critic finding 20 / Opus finding 4): ported from the-room's adapter so a
// caller can branch on `error_kind` instead of grepping error_message text.
const AUTH_RE =
  /not logged in|please (?:run |sign)|log ?in|unauthor|token (?:has )?expired|session expired|credential|oauth/i;
const RATE_RE = /rate.?limit|429|too many requests|quota|usage limit/i;

const FIXED_PATH_DIRS = [
  // User-level installs first: on this Mac the codex CLI lives at
  // ~/.local/bin/codex (a symlink into ~/.codex/packages/standalone).
  path.join(os.homedir(), '.local', 'bin'),
  '/opt/homebrew/bin',
  '/usr/local/bin',
  '/usr/bin',
  '/bin',
  '/usr/sbin',
  '/sbin',
];

/**
 * @typedef {{
 *   cwd: string|null, order: string|null, model: string, effort: string,
 *   sandbox: 'workspace-write'|'read-only', resume: string|null,
 *   timeoutS: number, idleTimeoutS: number, events: string|null,
 *   lastMessage: string|null, allowNetwork: boolean, codexBin: string|null,
 *   notifyLabel: string|null, notifyDryRun: boolean
 * }} Options
 */

/**
 * @param {string[]} argv
 * @returns {Options}
 */
function parseArgs(argv) {
  /** @type {Options} */
  const opts = {
    cwd: null,
    order: null,
    model: 'gpt-6-luna',
    effort: 'max',
    sandbox: 'workspace-write',
    resume: null,
    timeoutS: 3600,
    idleTimeoutS: 420,
    events: null,
    lastMessage: null,
    allowNetwork: false,
    codexBin: null,
    notifyLabel: null,
    notifyDryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case '--cwd':
        opts.cwd = next();
        break;
      case '--order':
        opts.order = next();
        break;
      case '--model':
        opts.model = String(next());
        break;
      case '--effort':
        opts.effort = String(next());
        break;
      case '--sandbox': {
        const v = next();
        if (v !== 'workspace-write' && v !== 'read-only') {
          fail(`--sandbox must be "workspace-write" or "read-only", got: ${v}`);
        }
        opts.sandbox = /** @type {'workspace-write'|'read-only'} */ (v);
        break;
      }
      case '--resume':
        opts.resume = next();
        break;
      case '--timeout-s': {
        const v = Number(next());
        if (!Number.isFinite(v) || v < 0) fail(`--timeout-s must be a finite number >= 0, got: ${v}`);
        opts.timeoutS = v;
        break;
      }
      case '--idle-timeout-s': {
        const v = Number(next());
        if (!Number.isFinite(v) || v < 0) fail(`--idle-timeout-s must be a finite number >= 0, got: ${v}`);
        opts.idleTimeoutS = v;
        break;
      }
      case '--events':
        opts.events = next();
        break;
      case '--last-message':
        opts.lastMessage = next();
        break;
      case '--allow-network':
        opts.allowNetwork = true;
        break;
      case '--codex-bin':
        opts.codexBin = next();
        break;
      case '--notify-label':
        opts.notifyLabel = next();
        break;
      case '--notify-dry-run':
        opts.notifyDryRun = true;
        break;
      default:
        fail(`unrecognized argument: ${a}`);
    }
  }
  if (!opts.cwd) fail('--cwd is required');
  if (!opts.order) fail('--order is required');
  return opts;
}

/**
 * Usage-error exit path (critic finding 16). Emits the same one-line JSON summary shape
 * as every other exit path instead of plain stderr text, so a caller never
 * has to special-case an argv mistake. Called from parseArgs before some
 * module-level setup runs, so it stays self-contained: baseSummary() is a
 * hoisted function declaration and is safe to call here regardless of
 * source-file position.
 * @param {string} msg
 */
function fail(msg) {
  process.stdout.write(`${JSON.stringify(baseSummary({ error_message: `usage error: ${msg}` }))}\n`);
  process.exit(2);
}

/**
 * Emit the one-and-only JSON summary line, then exit with the matching code.
 * Every exit path in this script — pre-flight refusal or a completed/killed
 * child — funnels through here so a caller only ever parses one stdout line.
 * When `summary.ok` is false and a `--notify-label` was parsed, fires a
 * best-effort `failure` phone ping (maybeNotifyFailure) BEFORE the summary
 * line is written, and records whether it landed in `summary.notified`. A
 * usage error (fail(), called before notifyLabel is set in main()) never
 * pings — notifyLabel is still null at that point.
 * @param {Record<string, any>} summary
 */
function emitAndExit(summary) {
  if (!summary.ok && notifyLabel) {
    summary.notified = maybeNotifyFailure(summary);
  }
  process.stdout.write(`${JSON.stringify(summary)}\n`);
  process.exit(summary.ok ? 0 : 1);
}

/**
 * @param {string} field
 */
function baseSummary(field = {}) {
  return {
    ok: false,
    exit_code: null,
    signal: null,
    timed_out: false,
    idle_timed_out: false,
    thread_id: null,
    usage: null,
    turn_failed: false,
    duration_s: 0,
    last_message: '',
    error_message: null,
    error_kind: null,
    stderr_tail: '',
    network: false,
    notified: false,
    ...field,
  };
}

// Module-level notify settings (critic finding 20 follow-up): fail() and emitAndExit
// run before/without access to parsed `opts` on some paths, so the label and
// dry-run flag are staged here and set in main() right after parseArgs
// succeeds. Left null/false, a usage-error refusal (fail()) never pings —
// that is intended, not a bug: parseArgs hasn't succeeded yet at that point.
let notifyLabel = null;
let notifyDryRun = false;

/**
 * Best-effort phone ping for a failing dispatch. Runs synchronously via
 * `bash <NOTIFY_SCRIPT> failure ...` and NEVER changes the summary content,
 * stdout line, or exit code — any failure (missing script, non-zero exit,
 * thrown error) is swallowed here and only surfaces as `notified:false`.
 * The message body is GENERIC ONLY: error_kind/exit_code/timed_out/
 * turn_failed. It must never include last_message, stderr_tail,
 * error_message text, thread ids, or file contents — those can carry
 * project detail and this ping leaves the Mac.
 * @param {Record<string, any>} summary
 * @returns {boolean} true only when a ping was attempted and the notify
 *   script exited 0.
 */
function maybeNotifyFailure(summary) {
  try {
    const msg =
      `error_kind=${summary.error_kind ?? 'unknown'}; ` +
      `exit=${summary.exit_code ?? 'n/a'}; ` +
      `timed_out=${Boolean(summary.timed_out)}; ` +
      `turn_failed=${Boolean(summary.turn_failed)}`;
    const args = [
      NOTIFY_SCRIPT,
      'failure',
      '--title',
      `${notifyLabel}: dispatch failed`,
      '--message',
      msg,
      ...(notifyDryRun ? ['--dry-run'] : []),
    ];
    const res = spawnSync('bash', args, { stdio: 'ignore', timeout: 20000 });
    return res.status === 0;
  } catch {
    return false;
  }
}

/**
 * Classify a failure into a stable machine-checkable bucket (critic finding 20 / Opus finding 4).
 * Priority: either timeout kind wins outright (nothing else about the run is
 * trustworthy once it was killed) → auth/rate patterns in the collected
 * text → empty reply → generic CLI failure → null when everything looks ok.
 * @param {{
 *   timedOut: boolean, idleTimedOut: boolean, turnFailed: boolean,
 *   turnErrorMessage: string|null, lastErrorMsg: string, stderrTail: string,
 *   exitCode: number|null, emptyMessage: boolean
 * }} ctx
 * @returns {string|null}
 */
function classifyErrorKind(ctx) {
  if (ctx.timedOut || ctx.idleTimedOut) return 'timeout';
  const haystack = [ctx.turnErrorMessage, ctx.lastErrorMsg, ctx.stderrTail].filter(Boolean).join('\n');
  if (AUTH_RE.test(haystack)) return 'auth';
  if (RATE_RE.test(haystack)) return 'rate_limit';
  if (ctx.emptyMessage) return 'empty';
  if (ctx.exitCode !== 0 || ctx.turnFailed) return 'cli';
  return null;
}

/**
 * Clean child environment — starts empty, copies only an explicit allowlist
 * from the parent, forces the rest. Mirrors the-room's buildChildEnv lesson:
 * a Claude session's env carries ANTHROPIC_API_KEY/OPENAI_API_KEY/CLAUDE_*
 * that make a spawned CLI authenticate the wrong way if inherited wholesale.
 * @param {string} codexBinPath resolved absolute path to the codex binary
 * @returns {Record<string,string>}
 */
function buildChildEnv(codexBinPath) {
  /** @type {Record<string,string>} */
  const env = {};
  for (const key of ['HOME', 'USER', 'LOGNAME', 'TMPDIR']) {
    const v = process.env[key];
    if (v != null && v !== '') env[key] = v;
  }
  env.HOME = env.HOME || os.homedir();
  env.LANG = process.env.LANG || 'en_US.UTF-8';
  env.TERM = 'dumb';
  env.SHELL = '/bin/zsh';

  const codexDir = path.dirname(codexBinPath);
  const pathDirs = FIXED_PATH_DIRS.includes(codexDir)
    ? FIXED_PATH_DIRS
    : [...FIXED_PATH_DIRS, codexDir];
  env.PATH = pathDirs.join(':');

  return env;
}

/**
 * Resolve the absolute path to the codex binary: explicit --codex-bin wins,
 * otherwise search the fixed PATH dir list.
 * @param {string|null} explicit
 * @returns {string|null}
 */
function resolveCodexBin(explicit) {
  if (explicit) {
    try {
      fs.accessSync(explicit, fs.constants.X_OK);
      return explicit;
    } catch {
      return null;
    }
  }
  for (const dir of FIXED_PATH_DIRS) {
    const cand = path.join(dir, 'codex');
    try {
      fs.accessSync(cand, fs.constants.X_OK);
      return cand;
    } catch {
      // keep searching
    }
  }
  return null;
}

/**
 * Confirm `cwd` is a git repo TOP-LEVEL directory (`git -C cwd rev-parse
 * --show-toplevel` must equal the resolved cwd). Skipped for read-only
 * sandbox dispatches (critic and document/fact reviews may run against a non-repo path).
 * @param {string} cwd
 * @param {'workspace-write'|'read-only'} sandbox
 * @returns {{ok:boolean, detail:string}}
 */
function checkGitRoot(cwd, sandbox) {
  // `cwd` must already be symlink-resolved (fs.realpathSync) by the caller —
  // macOS symlinks whole mount points (e.g. /tmp -> /private/tmp), and `git
  // rev-parse --show-toplevel` always returns the realpath, so comparing a
  // non-realpath'd cwd against it produces false refusals.
  if (sandbox === 'read-only') {
    return { ok: true, detail: 'skipped (read-only sandbox)' };
  }
  let out;
  try {
    out = execFileSync('git', ['-C', cwd, 'rev-parse', '--show-toplevel'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (err) {
    return { ok: false, detail: `git rev-parse failed: ${(err && err.message) || err}` };
  }
  if (out !== cwd) {
    return {
      ok: false,
      detail: `--cwd (${cwd}) is not the git repo root (repo root is ${out})`,
    };
  }
  return { ok: true, detail: cwd };
}

/**
 * Confirm an optional output path (--events / --last-message) is both
 * absolute and OUTSIDE the resolved --cwd (critic finding 10) — a runner output file
 * written into the dispatch repo would contaminate the diff-vs-baseline
 * review. Returns an error string, or null when the path is fine (including
 * when `p` itself is null/absent — these flags are optional).
 * @param {string|null} p
 * @param {string} label
 * @param {string} cwd already resolved + realpath'd
 * @returns {string|null}
 */
function validateOutsideCwd(p, label, cwd) {
  if (!p) return null;
  if (!path.isAbsolute(p)) return `${label} must be an absolute path: ${p}`;
  const resolved = path.resolve(p);
  const rel = path.relative(cwd, resolved);
  const inside = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  if (inside) return `${label} must lie outside --cwd (${cwd}): ${resolved}`;
  return null;
}

/**
 * Build the codex argv (everything after the binary) per the locked dispatch
 * command shape.
 * @param {Options} opts
 * @param {string} cwd already resolved + realpath'd
 * @returns {string[]}
 */
function buildArgs(opts, cwd) {
  const args = ['exec', '-s', opts.sandbox, '--json', '--ignore-user-config'];
  // Isolation hardening (critic findings 1/2/6) — `--ignore-user-config` alone only skips
  // $CODEX_HOME/config.toml; these close the rest of the gap so the work
  // order stays the ONLY instruction source for the run:
  args.push('--ignore-rules'); // no project execpolicy .rules files
  args.push('-c', 'features.hooks=false'); // hooks off
  args.push('-c', 'web_search=disabled'); // no web search
  // AGENTS.md never loaded as instructions — the work order stays the only
  // instruction source:
  args.push('-c', 'project_doc_max_bytes=0');
  // model shell commands can't source ~/.zshrc and repopulate the cleaned env:
  args.push('-c', 'allow_login_shell=false');
  args.push('-c', 'approval_policy=never');
  if (opts.sandbox === 'workspace-write') {
    args.push('-c', `sandbox_workspace_write.network_access=${opts.allowNetwork ? 'true' : 'false'}`);
  }
  if (opts.sandbox === 'read-only') {
    // Matches the-room's adapter: a read-only critique target may not be a
    // git repo at all (e.g. a standalone plan file).
    args.push('--skip-git-repo-check');
  }
  args.push('-C', cwd);
  args.push('-m', opts.model);
  args.push('-c', `model_reasoning_effort=${opts.effort}`);
  if (opts.resume) args.push('resume', opts.resume);
  args.push('-');
  return args;
}

/**
 * @param {string} existing
 * @param {string} chunk
 * @returns {string}
 */
function appendTail(existing, chunk) {
  const combined = existing + chunk;
  return combined.length > TAIL_MAX ? combined.slice(combined.length - TAIL_MAX) : combined;
}

/**
 * Line-splitting helper: invokes `cb` per complete line.
 * @param {(line:string)=>void} cb
 */
function makeLineReader(cb) {
  let buf = '';
  return {
    /** @param {string} chunk */
    push(chunk) {
      buf += chunk;
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).replace(/\r$/, '');
        buf = buf.slice(idx + 1);
        try {
          cb(line);
        } catch {
          // a callback throwing must never break stream processing
        }
      }
    },
    flush() {
      if (buf.length) {
        try {
          cb(buf.replace(/\r$/, ''));
        } catch {
          // ignore
        }
      }
      buf = '';
    },
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  // Stage the module-level notify settings now that parseArgs has succeeded
  // (critic finding 20 follow-up) — fail() runs earlier than this and must never ping.
  notifyLabel = opts.notifyLabel;
  notifyDryRun = opts.notifyDryRun;
  const startedAt = Date.now();

  let cwd = path.resolve(String(opts.cwd));
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    emitAndExit(baseSummary({ error_message: `--cwd does not exist or is not a directory: ${cwd}` }));
    return;
  }
  // Resolve symlinks before any comparison — macOS symlinks whole mount
  // points (/tmp -> /private/tmp) and `git rev-parse --show-toplevel`
  // always returns the realpath.
  cwd = fs.realpathSync(cwd);

  const gitCheck = checkGitRoot(cwd, opts.sandbox);
  if (!gitCheck.ok) {
    emitAndExit(baseSummary({ error_message: `refused: ${gitCheck.detail}` }));
    return;
  }

  const eventsPathErr = validateOutsideCwd(opts.events, '--events', cwd);
  if (eventsPathErr) {
    emitAndExit(baseSummary({ error_message: `refused: ${eventsPathErr}` }));
    return;
  }
  const lastMessagePathErr = validateOutsideCwd(opts.lastMessage, '--last-message', cwd);
  if (lastMessagePathErr) {
    emitAndExit(baseSummary({ error_message: `refused: ${lastMessagePathErr}` }));
    return;
  }

  let orderText;
  try {
    orderText = fs.readFileSync(String(opts.order), 'utf8');
  } catch (err) {
    emitAndExit(baseSummary({ error_message: `could not read --order file: ${(err && err.message) || err}` }));
    return;
  }

  const codexBin = resolveCodexBin(opts.codexBin);
  if (!codexBin) {
    emitAndExit(
      baseSummary({
        error_message: opts.codexBin
          ? `--codex-bin is not executable: ${opts.codexBin}`
          : `codex binary not found on the fixed PATH list (${FIXED_PATH_DIRS.join(':')})`,
      })
    );
    return;
  }

  const env = buildChildEnv(codexBin);
  const args = buildArgs(opts, cwd);

  let eventsFd = null;
  if (opts.events) {
    try {
      eventsFd = fs.openSync(String(opts.events), 'a');
    } catch (err) {
      emitAndExit(baseSummary({ error_message: `could not open --events file: ${(err && err.message) || err}` }));
      return;
    }
  }

  /** @type {{threadId:string|null, usage:any, turnFailed:boolean, turnCompleted:boolean, turnErrorMessage:string|null, messages:string[], lastErrorMsg:string}} */
  const state = {
    threadId: opts.resume || null,
    usage: null,
    turnFailed: false,
    turnCompleted: false,
    turnErrorMessage: null,
    messages: [],
    lastErrorMsg: '',
  };
  let eventsBytesWritten = 0;
  let eventsTruncated = false;

  /** @param {string} line */
  function handleEventLine(line) {
    if (eventsFd != null && !eventsTruncated) {
      const buf = Buffer.from(`${line}\n`, 'utf8');
      if (eventsBytesWritten + buf.length > EVENTS_MAX_BYTES) {
        // Cap hit (critic finding 17): stop appending but keep parsing events below —
        // the summary/ok computation must not depend on the events file.
        eventsTruncated = true;
        try {
          fs.writeSync(eventsFd, `${JSON.stringify({ type: 'dispatch.events_truncated' })}\n`);
        } catch {
          // best-effort event log; never let a write failure break the dispatch
        }
      } else {
        try {
          fs.writeSync(eventsFd, buf);
          eventsBytesWritten += buf.length;
        } catch {
          // best-effort event log; never let a write failure break the dispatch
        }
      }
    }
    const t = line.trim();
    if (!t || t[0] !== '{') return;
    /** @type {any} */
    let evt;
    try {
      evt = JSON.parse(t);
    } catch {
      return; // tolerate a partial/garbled JSONL line
    }
    if (!evt || typeof evt !== 'object') return;

    if (evt.type === 'thread.started' && evt.thread_id) {
      state.threadId = String(evt.thread_id);
      return;
    }
    if (evt.type === 'turn.completed') {
      state.turnCompleted = true;
      if (evt.usage) state.usage = evt.usage;
      return;
    }
    if (evt.type === 'turn.failed') {
      state.turnFailed = true;
      const msg = (evt.error && (evt.error.message || evt.error)) || evt.message;
      if (typeof msg === 'string') state.turnErrorMessage = msg;
      return;
    }
    if (evt.type !== 'item.completed' || !evt.item || typeof evt.item !== 'object') return;
    const item = evt.item;
    if (
      item.type === 'agent_message' &&
      typeof item.text === 'string' &&
      !item.agent_id &&
      !item.subagent_id &&
      !item.parent_agent_id
    ) {
      // Keep only the LAST top-level agent message (Opus 7): a message
      // carrying agent_id/subagent_id/parent_agent_id belongs to a sub-agent
      // spawned inside the run, not the executor's own final reply, and must
      // not be mistaken for it (matches the-room's adapter). The canary rule
      // ("final message must begin with CANARY <token>") is checked against
      // the executor's final message, and a preamble message would otherwise
      // bury it (observed live 2026-08-15). Intermediate messages remain in
      // the --events JSONL.
      state.messages.length = 0;
      state.messages.push(item.text);
    } else if (item.type === 'error' && typeof item.message === 'string') {
      state.lastErrorMsg = item.message;
    }
  }

  const child = spawn(codexBin, args, {
    cwd,
    env,
    detached: true,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stdoutTail = '';
  let stderrTail = '';
  /** @type {NodeJS.Timeout|null} */
  let killTimer = null;
  // Orphan-descendant guard (critic finding 7): once kill() has been initiated, the
  // close handler takes one more best-effort swing at the process group even
  // though the direct child's stdio fd already closed and cleared the 2s
  // SIGKILL timer — a descendant that survived the group SIGTERM otherwise
  // lingers.
  let killInitiated = false;

  function kill() {
    killInitiated = true;
    const pid = child.pid;
    try {
      if (pid) process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        child.kill('SIGTERM');
      } catch {
        // already gone
      }
    }
    if (killTimer) return;
    killTimer = setTimeout(() => {
      try {
        if (pid) process.kill(-pid, 'SIGKILL');
      } catch {
        try {
          child.kill('SIGKILL');
        } catch {
          // already gone
        }
      }
    }, 2000);
    if (typeof killTimer.unref === 'function') killTimer.unref();
  }

  const result = await new Promise((resolve, reject) => {
    let timedOut = false;
    let idleTimedOut = false;
    /** @type {NodeJS.Timeout|null} */
    let hardTimer = null;
    /** @type {NodeJS.Timeout|null} */
    let idleTimer = null;

    const timeoutMs = Math.max(0, Number(opts.timeoutS) || 0) * 1000;
    const idleTimeoutMs = Math.max(0, Number(opts.idleTimeoutS) || 0) * 1000;

    // Activity watchdog: any output resets the countdown; only sustained
    // silence kills. The clock starts at spawn — a child that never speaks
    // is idle from the very first tick.
    const resetIdle = () => {
      if (!idleTimeoutMs) return;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        idleTimedOut = true;
        timedOut = true;
        kill();
      }, idleTimeoutMs);
      if (typeof idleTimer.unref === 'function') idleTimer.unref();
    };

    const outReader = makeLineReader((line) => {
      handleEventLine(line);
    });
    const errReader = makeLineReader(() => {});

    if (child.stdout) {
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (d) => {
        stdoutTail = appendTail(stdoutTail, d);
        resetIdle();
        outReader.push(d);
      });
    }
    if (child.stderr) {
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (d) => {
        stderrTail = appendTail(stderrTail, d);
        resetIdle();
        errReader.push(d);
      });
    }

    if (timeoutMs > 0) {
      hardTimer = setTimeout(() => {
        timedOut = true;
        kill();
      }, timeoutMs);
      if (typeof hardTimer.unref === 'function') hardTimer.unref();
    }
    resetIdle();

    const clearTimers = () => {
      if (hardTimer) clearTimeout(hardTimer);
      if (idleTimer) clearTimeout(idleTimer);
      if (killTimer) clearTimeout(killTimer);
    };

    child.on('error', (err) => {
      clearTimers();
      reject(err);
    });

    child.on('close', (code, signal) => {
      clearTimers();
      if (killInitiated) {
        try {
          if (child.pid) process.kill(-child.pid, 'SIGKILL');
        } catch {
          // best-effort; the child is already exiting and there's nothing
          // else to do here
        }
      }
      outReader.flush();
      errReader.flush();
      resolve({ code, signal: signal || null, timedOut, idleTimedOut });
    });

    if (child.stdin) {
      try {
        child.stdin.write(orderText);
        child.stdin.end();
      } catch {
        // stdin may already be closed if the child exited immediately
      }
    }
  }).catch((err) => ({ spawnError: err }));

  if (eventsFd != null) {
    try {
      fs.closeSync(eventsFd);
    } catch {
      // ignore
    }
  }

  const durationS = Math.round((Date.now() - startedAt) / 100) / 10;

  if (result && result.spawnError) {
    emitAndExit(
      baseSummary({
        duration_s: durationS,
        error_message: `failed to start codex: ${(result.spawnError && result.spawnError.message) || result.spawnError}`,
        stderr_tail: stderrTail.slice(-STDERR_SUMMARY_CAP),
      })
    );
    return;
  }

  const { code, signal, timedOut, idleTimedOut } = /** @type {any} */ (result);

  const lastMessageFull = state.messages.join('').replace(/\s+$/, '');
  if (opts.lastMessage) {
    try {
      fs.writeFileSync(String(opts.lastMessage), lastMessageFull, 'utf8');
    } catch {
      // best-effort; the capped copy still rides in the summary line
    }
  }

  // critic finding 4 / Opus finding 6: exit 0 + no timeout + no turn.failed is not enough to
  // call a dispatch ok — it also needs a non-empty final top-level agent
  // message AND a turn.completed event actually seen.
  const finalMessageEmpty = lastMessageFull.length === 0;
  const missingTurnCompleted = !state.turnCompleted;
  const emptyReply = finalMessageEmpty || missingTurnCompleted;

  let errorMessage = null;
  if (state.turnFailed) {
    errorMessage = state.turnErrorMessage || state.lastErrorMsg || 'turn.failed event received';
  } else if (idleTimedOut) {
    errorMessage = `idle timeout: no output for ${opts.idleTimeoutS}s`;
  } else if (timedOut) {
    errorMessage = `hard timeout: exceeded ${opts.timeoutS}s`;
  } else if (code !== 0) {
    errorMessage = state.lastErrorMsg || `codex exited with code ${code}${signal ? ` (signal ${signal})` : ''}`;
  } else if (emptyReply) {
    errorMessage = finalMessageEmpty
      ? 'empty reply — no final agent message'
      : 'empty reply — no turn.completed event observed';
  }

  const ok = code === 0 && !timedOut && !state.turnFailed && !emptyReply;

  const errorKind = ok
    ? null
    : classifyErrorKind({
        timedOut,
        idleTimedOut,
        turnFailed: state.turnFailed,
        turnErrorMessage: state.turnErrorMessage,
        lastErrorMsg: state.lastErrorMsg,
        stderrTail,
        exitCode: code,
        emptyMessage: emptyReply,
      });

  emitAndExit(
    baseSummary({
      ok,
      exit_code: code,
      signal,
      timed_out: timedOut,
      idle_timed_out: idleTimedOut,
      thread_id: state.threadId,
      usage: state.usage,
      turn_failed: state.turnFailed,
      duration_s: durationS,
      last_message: lastMessageFull.slice(0, LAST_MESSAGE_CAP),
      error_message: errorMessage,
      error_kind: errorKind,
      stderr_tail: stderrTail.slice(-STDERR_SUMMARY_CAP),
      network: opts.allowNetwork && opts.sandbox === 'workspace-write',
    })
  );
}

main().catch((err) => {
  emitAndExit(baseSummary({ error_message: `dispatch.mjs crashed: ${(err && err.stack) || err}` }));
});
