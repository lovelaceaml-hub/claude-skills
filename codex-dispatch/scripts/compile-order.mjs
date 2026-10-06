#!/usr/bin/env node

import { randomBytes } from 'node:crypto';
import { access, mkdir, mkdtemp, readFile, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
// codex-dispatch/references/ is always the sibling of this script's own
// codex-dispatch/scripts/ directory, in the live skill and in any worktree
// copy alike, so resolve it from the script's own location rather than a
// hardcoded absolute path.
const DISPATCH_ROOT = resolve(dirname(SCRIPT_PATH), '..');
const EXECUTOR_CONTRACT_PATH = join(DISPATCH_ROOT, 'references', 'executor-contract.md');
const WORK_ORDER_PATH = join(DISPATCH_ROOT, 'references', 'work-order.md');

const ROLES = ['executor', 'reviewer', 'critic', 'explorer', 'doc-writer'];
const ROLE_MODES = {
  executor: 'workspace-write',
  reviewer: 'read-only document/fact review',
  critic: 'read-only critique',
  explorer: 'read-only investigation',
  'doc-writer': 'workspace-write, documentation only',
};
// Every non-executor role's contract now lives as one "## <Role> (...)" section
// inside the single merged work-order.md, keyed by the heading's leading
// word (matched case-insensitively).
const ROLE_SECTION_WORDS = {
  reviewer: 'reviewer',
  critic: 'critic',
  explorer: 'explorer',
  'doc-writer': 'doc-writer',
};
const ROLE_CONTRACT_SECTIONS = {
  reviewer: ['Independence', 'Required output shape', 'Boundaries'],
  critic: ['Mandate', 'Required output shape', 'Boundaries'],
  explorer: ['Required output shape', 'Boundaries'],
  'doc-writer': ['Facts-only source rule', 'Protected - do not touch', 'Style', 'Required output shape', 'Boundaries'],
};
const ROLE_FACT_LABELS = {
  critic: ['Artifact(s) under review'],
  explorer: ['Question', 'Where to start', 'Out of scope'],
  'doc-writer': [
    'What shipped',
    'Files changed',
    'Files you own',
    'Verification run and result',
    'Deviations from plan',
    'Lane and reviewer',
    'Anything the next chat must know',
  ],
};

const ENVELOPE_FIELDS = [
  'Lane',
  'Review',
  'Agents',
  'In scope',
  'Protected',
  'Acceptance',
  'Verify',
  'Completion output',
  'Read first',
];
const MISSING_FIELD = '(not specified in plan section)';
// Envelope fields that carry the task itself. A Executor section needs at least
// one of these or some task prose, otherwise the executor gets only an
// allowlist and a contract and has to guess the design (2026-09-23 incident).
const TASK_FIELDS = ['In scope', 'Acceptance'];
// Setup-annotation labels that describe routing, not the task, so a line
// carrying only one of these does not count as task prose.
const NON_TASK_LABELS = [
  ...ENVELOPE_FIELDS,
  'Setup',
  'Worktree',
  'Depends on',
  'Reviewers',
  'Hygiene',
  'Critique',
  'Claude',
  'Codex',
  'Antigravity',
];

class CompileError extends Error {
  constructor(message, exitCode = 2) {
    super(message);
    this.name = 'CompileError';
    this.exitCode = exitCode;
  }
}

function usage() {
  return `Usage:
  node compile-order.mjs --plan <abs path> --section <id> --role <executor|reviewer|critic|explorer|doc-writer> [--project-root <abs path; required for non-Git targets>] [--facts <abs path; required except Executor>] [--out <abs path>]
  node compile-order.mjs --self-test
  node compile-order.mjs --help`;
}

function parseCli(argv) {
  if (argv.length === 1 && argv[0] === '--help') {
    return { command: 'help' };
  }
  if (argv.length === 1 && argv[0] === '--self-test') {
    return { command: 'self-test' };
  }
  if (argv.length === 0) {
    throw new CompileError(`Missing command-line arguments.\n\n${usage()}`);
  }

  const values = {};
  const accepted = new Set(['--plan', '--section', '--role', '--project-root', '--facts', '--out']);

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const equalsIndex = argument.indexOf('=');
    const flag = equalsIndex === -1 ? argument : argument.slice(0, equalsIndex);
    let value = equalsIndex === -1 ? undefined : argument.slice(equalsIndex + 1);

    if (!accepted.has(flag)) {
      throw new CompileError(`Unknown option: ${argument}\n\n${usage()}`);
    }
    if (Object.hasOwn(values, flag)) {
      throw new CompileError(`Option specified more than once: ${flag}`);
    }
    if (value === undefined) {
      if (index + 1 >= argv.length || argv[index + 1].startsWith('--')) {
        throw new CompileError(`Missing value for ${flag}`);
      }
      index += 1;
      value = argv[index];
    }
    if (value.length === 0) {
      throw new CompileError(`Empty value for ${flag}`);
    }
    values[flag.slice(2)] = value;
  }

  for (const required of ['plan', 'section', 'role']) {
    if (!values[required]) {
      throw new CompileError(`Missing required option: --${required}\n\n${usage()}`);
    }
  }
  if (!ROLES.includes(values.role)) {
    throw new CompileError(`Unsupported role "${values.role}". Choose one of: ${ROLES.join(', ')}`);
  }
  for (const pathOption of ['plan', 'project-root', 'facts', 'out']) {
    if (values[pathOption] !== undefined && !isAbsolute(values[pathOption])) {
      throw new CompileError(`--${pathOption} must be an absolute path: ${values[pathOption]}`);
    }
  }

  return {
    command: 'compile',
    planPath: resolve(values.plan),
    sectionId: values.section.trim(),
    role: values.role,
    declaredProjectRoot: values['project-root'] === undefined ? undefined : resolve(values['project-root']),
    factsPath: values.facts === undefined ? undefined : resolve(values.facts),
    outPath: values.out === undefined ? undefined : resolve(values.out),
  };
}

function parseMarkdownHeading(line) {
  const match = line.match(/^( {0,3})(#{1,6})(?:[ \t]+(.*)|[ \t]*)$/);
  if (!match) {
    return undefined;
  }
  let text = (match[3] ?? '').trim();
  text = text.replace(/[ \t]+#+[ \t]*$/, '').trim();
  return { level: match[2].length, text };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(text, phrase) {
  const escaped = escapeRegExp(phrase);
  const matcher = new RegExp(
    `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`,
    'iu',
  );
  return matcher.test(text);
}

function findSection(planText, planPath, sectionId) {
  const lines = planText.split(/\r?\n/);
  const requestedId = sectionId.trim();
  if (!requestedId) {
    throw new CompileError(`Section id cannot be empty in plan "${planPath}".`);
  }

  let startIndex = -1;
  let heading;
  let activeFence;
  for (let index = 0; index < lines.length; index += 1) {
    if (activeFence) {
      if (isFenceClosing(lines[index], activeFence)) {
        activeFence = undefined;
      }
      continue;
    }
    const opening = parseFenceOpening(lines[index]);
    if (opening) {
      activeFence = opening;
      continue;
    }
    const candidate = parseMarkdownHeading(lines[index]);
    if (candidate && containsWholePhrase(candidate.text, requestedId)) {
      startIndex = index;
      heading = candidate;
      break;
    }
  }

  if (startIndex === -1) {
    throw new CompileError(
      `Section "${sectionId}" was not found in plan "${planPath}".`,
    );
  }

  let endIndex = lines.length;
  activeFence = undefined;
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    if (activeFence) {
      if (isFenceClosing(lines[index], activeFence)) {
        activeFence = undefined;
      }
      continue;
    }
    const opening = parseFenceOpening(lines[index]);
    if (opening) {
      activeFence = opening;
      continue;
    }
    const candidate = parseMarkdownHeading(lines[index]);
    if (candidate && candidate.level <= heading.level) {
      endIndex = index;
      break;
    }
  }

  return {
    headingText: heading.text,
    bodyLines: lines.slice(startIndex + 1, endIndex),
  };
}

function headingLeadingWord(text) {
  const match = text.match(/^([A-Za-z][A-Za-z-]*)/);
  return match ? match[1].toLowerCase() : undefined;
}

function findRoleSection(workOrderText, workOrderPath, role) {
  const sectionWord = ROLE_SECTION_WORDS[role];
  const lines = workOrderText.split(/\r?\n/);

  let startIndex = -1;
  let heading;
  let activeFence;
  for (let index = 0; index < lines.length; index += 1) {
    if (activeFence) {
      if (isFenceClosing(lines[index], activeFence)) {
        activeFence = undefined;
      }
      continue;
    }
    const opening = parseFenceOpening(lines[index]);
    if (opening) {
      activeFence = opening;
      continue;
    }
    const candidate = parseMarkdownHeading(lines[index]);
    if (candidate && candidate.level === 2 && headingLeadingWord(candidate.text) === sectionWord) {
      startIndex = index;
      heading = candidate;
      break;
    }
  }

  if (startIndex === -1) {
    throw new CompileError(
      `No "## ${sectionWord}" role section was found for role "${role}" in "${workOrderPath}".`,
    );
  }

  let endIndex = lines.length;
  activeFence = undefined;
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    if (activeFence) {
      if (isFenceClosing(lines[index], activeFence)) {
        activeFence = undefined;
      }
      continue;
    }
    const opening = parseFenceOpening(lines[index]);
    if (opening) {
      activeFence = opening;
      continue;
    }
    const candidate = parseMarkdownHeading(lines[index]);
    if (candidate && candidate.level <= heading.level) {
      endIndex = index;
      break;
    }
  }

  return lines.slice(startIndex + 1, endIndex).join('\n');
}

function extractEnvelope(bodyLines) {
  const labels = [...ENVELOPE_FIELDS].sort((left, right) => right.length - left.length);
  const pattern = new RegExp(
    `^\\s*(?:-\\s+)?(${labels.map(escapeRegExp).join('|')})\\s*:\\s*(.*?)\\s*$`,
    'iu',
  );
  const found = new Map();

  for (const line of bodyLines) {
    const match = line.match(pattern);
    if (!match) {
      continue;
    }
    const value = match[2].trim();
    const key = match[1].toLowerCase();
    if (value && !found.has(key)) {
      found.set(key, value);
    }
  }

  return ENVELOPE_FIELDS.map((label) => [
    label,
    found.get(label.toLowerCase()) ?? MISSING_FIELD,
  ]);
}

function parseFenceOpening(line) {
  const match = line.match(/^( {0,3})(`{3,}|~{3,})(.*)$/);
  if (!match) {
    return undefined;
  }
  return {
    character: match[2][0],
    length: match[2].length,
    info: match[3].trim(),
  };
}

function isFenceClosing(line, opening) {
  const match = line.match(/^( {0,3})(`+|~+)[ \t]*$/);
  return Boolean(
    match && match[2][0] === opening.character && match[2].length >= opening.length,
  );
}

function findAllowlistRange(bodyLines) {
  let index = 0;
  while (index < bodyLines.length) {
    const opening = parseFenceOpening(bodyLines[index]);
    if (!opening) {
      index += 1;
      continue;
    }

    let closingIndex = index + 1;
    while (closingIndex < bodyLines.length && !isFenceClosing(bodyLines[closingIndex], opening)) {
      closingIndex += 1;
    }
    if (closingIndex >= bodyLines.length) {
      return undefined;
    }
    if (opening.info === 'allowlist') {
      return { start: index, end: closingIndex };
    }
    index = closingIndex + 1;
  }
  return undefined;
}

function findAllowlistBlock(bodyLines) {
  const range = findAllowlistRange(bodyLines);
  return range ? bodyLines.slice(range.start + 1, range.end) : undefined;
}

// The section's own text minus the allowlist fence (rendered separately),
// with leading and trailing blank lines trimmed.
function extractSectionText(bodyLines) {
  const range = findAllowlistRange(bodyLines);
  const kept = range
    ? [...bodyLines.slice(0, range.start), ...bodyLines.slice(range.end + 1)]
    : [...bodyLines];
  while (kept.length > 0 && !kept[0].trim()) {
    kept.shift();
  }
  while (kept.length > 0 && !kept.at(-1).trim()) {
    kept.pop();
  }
  return kept;
}

function requireTaskContent(sectionLines, envelope, planPath, sectionId) {
  const hasTaskField = envelope.some(
    ([label, value]) => TASK_FIELDS.includes(label) && value !== MISSING_FIELD,
  );
  if (hasTaskField) {
    return;
  }
  const labels = [...NON_TASK_LABELS].sort((left, right) => right.length - left.length);
  const labelLine = new RegExp(
    `^\\s*(?:[-*]\\s+)?(?:${labels.map(escapeRegExp).join('|')})\\s*:`,
    'iu',
  );
  const prose = sectionLines.filter((line) => line.trim() && !labelLine.test(line));
  if (prose.length === 0) {
    throw new CompileError(
      `Plan "${planPath}" section "${sectionId}" has no task: no ${TASK_FIELDS.join(' or ')} field and no task prose besides the allowlist and setup lines. Add the task to the plan section. No output was written.`,
    );
  }
}

function extractAllowlist(bodyLines, planPath, sectionId) {
  const rawLines = findAllowlistBlock(bodyLines);
  if (!rawLines) {
    throw new CompileError(
      `Missing fenced allowlist block in plan "${planPath}" section "${sectionId}". No output was written.`,
    );
  }

  const paths = [];
  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    if (!line.startsWith('/')) {
      throw new CompileError(
        `Invalid allowlist line in plan "${planPath}" section "${sectionId}": "${line}" is not an absolute path (it must start with "/"). No output was written.`,
      );
    }
    paths.push(resolve(line));
  }
  if (paths.length === 0) {
    throw new CompileError(
      `Empty fenced allowlist block in plan "${planPath}" section "${sectionId}". No output was written.`,
    );
  }
  return paths;
}

async function nearestGitRoot(candidatePath) {
  let current = candidatePath;
  try {
    const info = await stat(current);
    if (!info.isDirectory()) {
      current = dirname(current);
    }
  } catch {
    current = dirname(current);
  }
  while (true) {
    try {
      await stat(join(current, '.git'));
      return current;
    } catch {
      const parent = dirname(current);
      if (parent === current) {
        return undefined;
      }
      current = parent;
    }
  }
}

async function findProjectRoot(planPath, planPaths, declaredProjectRoot) {
  const gitRoots = (await Promise.all(planPaths.map(nearestGitRoot))).filter(Boolean);
  const uniqueGitRoots = [...new Set(gitRoots.map((gitRoot) => resolve(gitRoot)))];
  if (uniqueGitRoots.length > 1 || (gitRoots.length > 0 && gitRoots.length !== planPaths.length)) {
    throw new CompileError(`Plan "${planPath}" spans multiple or ambiguous repository roots; split the dispatch by repository.`);
  }
  if (uniqueGitRoots.length === 1) {
    if (declaredProjectRoot && resolve(declaredProjectRoot) !== uniqueGitRoots[0]) {
      throw new CompileError(`Declared --project-root "${declaredProjectRoot}" does not match repository root "${uniqueGitRoots[0]}".`);
    }
    return uniqueGitRoots[0];
  }
  if (!declaredProjectRoot) {
    throw new CompileError(`Plan "${planPath}" targets non-Git paths; pass one explicit absolute --project-root or split the dispatch.`);
  }
  let declaredStats;
  try {
    declaredStats = await stat(declaredProjectRoot);
  } catch {
    throw new CompileError(`Declared --project-root is unavailable: ${declaredProjectRoot}`);
  }
  if (!declaredStats.isDirectory()) {
    throw new CompileError(`Declared --project-root is not a directory: ${declaredProjectRoot}`);
  }
  const root = resolve(declaredProjectRoot);
  for (const planEntry of planPaths) {
    if (!isInside(root, resolve(planEntry))) {
      throw new CompileError(`Plan "${planPath}" contains an allowlisted path outside declared --project-root "${root}": ${planEntry}`);
    }
  }
  return root;
}

function slugify(value) {
  const ascii = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const slug = ascii
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

function createCanary() {
  return randomBytes(4).toString('hex');
}

function extractDispatchFacingContract(templateText, role) {
  const fenced = templateText.match(/```markdown\s*\n([\s\S]*?)\n```/);
  if (!fenced) {
    throw new CompileError(`The ${role} work-order template has no markdown contract fence.`);
  }
  const wanted = new Set(ROLE_CONTRACT_SECTIONS[role] || []);
  const sections = fenced[1]
    .split(/(?=^## )/m)
    .filter((section) => {
      const heading = section.match(/^## ([^\n]+)/)?.[1];
      return heading && wanted.has(heading);
    });
  if (sections.length !== wanted.size) {
    throw new CompileError(`The ${role} work-order template is missing a dispatch-facing contract section.`);
  }
  const contract = sections.join('\n').trim();
  if (/<[^>\n]+>/.test(contract)) {
    throw new CompileError(`The ${role} dispatch-facing contract still contains an unfilled placeholder.`);
  }
  return contract;
}

function requiredFactValue(facts, label, role) {
  const match = new RegExp(`^(?:-[^\\S\\r\\n]+)?${escapeRegExp(label)}:[^\\S\\r\\n]*(\\S[^\\r\\n]*)$`, 'mu').exec(facts);
  if (!match) {
    throw new CompileError(`${role} facts are missing a nonempty "${label}:" entry.`);
  }
  const value = match[1].trim();
  if (/^<(?:absolute\b|path\b|project\b|section\b|unit\b|uuid\b|one sentence\b|what\b|which\b|anything\b|or\b|the\b|source\b|produced\b|files?\b|verification\b|deviations\b|lane\b)[^>\n]*>$/i.test(value)) {
    throw new CompileError(`${role} facts contain an unfilled placeholder in "${label}:".`);
  }
  return value;
}

function rejectLiteralPlaceholder(value, label, role) {
  if (value.startsWith('<')) {
    throw new CompileError(`${role} facts contain an unfilled placeholder in "${label}:".`);
  }
}

function isInside(root, candidate) {
  const rel = relative(root, candidate);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
}

async function realTargetFromNearestExisting(candidate) {
  let current = candidate;
  const remainder = [];
  while (true) {
    try {
      return resolve(await realpath(current), ...remainder);
    } catch {
      const parent = dirname(current);
      if (parent === current) {
        throw new CompileError(`No existing ancestor is available for allowlisted path: ${candidate}`);
      }
      remainder.unshift(basename(current));
      current = parent;
    }
  }
}

async function validatePlanPaths(planPaths, projectRoot) {
  let realProjectRoot;
  try {
    realProjectRoot = await realpath(projectRoot);
  } catch {
    throw new CompileError(`Project root is unavailable: ${projectRoot}`);
  }
  for (const planEntry of planPaths) {
    const candidate = resolve(planEntry);
    if (!isInside(projectRoot, candidate)) {
      throw new CompileError(`Plan allowlist contains a path outside the project root: ${planEntry}`);
    }
    const realCandidate = await realTargetFromNearestExisting(candidate);
    if (!isInside(realProjectRoot, realCandidate)) {
      throw new CompileError(`Plan allowlist contains a symlink escape outside the real project root: ${planEntry}`);
    }
  }
}

async function parseScopedPaths({ facts, label, role, projectRoot, mustExist, documentationOnly }) {
  const raw = requiredFactValue(facts, label, role);
  let values;
  try {
    values = JSON.parse(raw);
  } catch {
    throw new CompileError(`${role} facts require "${label}:" to be a JSON array of absolute paths.`);
  }
  if (!Array.isArray(values) || values.length === 0 || values.some((value) => typeof value !== 'string' || !value.trim())) {
    throw new CompileError(`${role} facts require "${label}:" to be a nonempty JSON array of paths.`);
  }
  const scoped = [];
  let realProjectRoot;
  try {
    realProjectRoot = await realpath(projectRoot);
  } catch {
    throw new CompileError(`${role} project root is unavailable: ${projectRoot}`);
  }
  for (const value of values) {
    if (!isAbsolute(value)) {
      throw new CompileError(`${role} facts contain a non-absolute path in "${label}:": ${value}`);
    }
    const candidate = resolve(value);
    if (!isInside(projectRoot, candidate)) {
      throw new CompileError(`${role} facts contain a path outside the project root in "${label}:": ${value}`);
    }
    if (documentationOnly && !['.md', '.mdx', '.txt', '.rst', '.adoc'].includes(extname(candidate).toLowerCase())) {
      throw new CompileError(`doc-writer ownership must contain documentation files only: ${value}`);
    }
    let realCandidate;
    try {
      if (mustExist) {
        realCandidate = await realpath(candidate);
      } else {
        try {
          realCandidate = await realpath(candidate);
        } catch {
          realCandidate = join(await realpath(dirname(candidate)), basename(candidate));
        }
      }
    } catch {
      throw new CompileError(`${role} facts contain an unavailable ${mustExist ? 'path' : 'parent directory'} in "${label}:": ${value}`);
    }
    if (mustExist && !(await stat(realCandidate)).isFile()) {
      throw new CompileError(`${role} facts require a regular file in "${label}:": ${value}`);
    }
    if (!isInside(realProjectRoot, realCandidate)) {
      throw new CompileError(`${role} facts contain a symlink escape in "${label}:": ${value}`);
    }
    scoped.push(candidate);
  }
  return [...new Set(scoped)];
}

async function readTerraFacts(factsPath, projectRoot) {
  if (!factsPath) {
    throw new CompileError('Reviewer compilation requires --facts with an absolute path to a verdict-sanitized facts file.');
  }
  let facts;
  try {
    facts = (await readFile(factsPath, 'utf8')).trim();
  } catch (error) {
    throw new CompileError(`Unable to read Reviewer facts at "${factsPath}": ${error.message}`);
  }
  const commonLabels = ['Relevant logs', 'Build log excerpt', 'Acceptance evidence'];
  for (const label of commonLabels) {
    rejectLiteralPlaceholder(requiredFactValue(facts, label, 'Reviewer'), label, 'Reviewer');
  }
  const hasLabel = (label) => {
    try {
      rejectLiteralPlaceholder(requiredFactValue(facts, label, 'Reviewer'), label, 'Reviewer');
      return true;
    } catch {
      return false;
    }
  };
  const hasEscalationEvidence = ['Diff under review', 'Failing/passing checks'].every(hasLabel);
  const hasDocumentEvidence = ['Source material', 'Produced artifact'].every(hasLabel);
  if (!hasEscalationEvidence && !hasDocumentEvidence) {
    throw new CompileError('Reviewer facts require either diff/check evidence or source-material/produced-artifact evidence.');
  }
  const evidenceMode = requiredFactValue(facts, 'Evidence mode', 'Reviewer').toLowerCase();
  if (evidenceMode === 'files') {
    return {
      text: facts,
      scopePaths: await parseScopedPaths({
        facts,
        label: 'Evidence paths',
        role: 'Reviewer',
        projectRoot,
        mustExist: true,
        documentationOnly: false,
      }),
    };
  }
  if (evidenceMode === 'inline') {
    let inlinePaths;
    try {
      inlinePaths = JSON.parse(requiredFactValue(facts, 'Evidence paths', 'Reviewer'));
    } catch {
      throw new CompileError('Reviewer inline evidence requires "Evidence paths: []".');
    }
    if (!Array.isArray(inlinePaths) || inlinePaths.length !== 0) {
      throw new CompileError('Reviewer inline evidence requires "Evidence paths: []".');
    }
    return { text: facts, scopePaths: [] };
  }
  throw new CompileError('Reviewer facts require "Evidence mode: files" or "Evidence mode: inline".');
}

async function readRoleFacts(role, factsPath, projectRoot, planPaths) {
  if (role === 'executor') {
    return { text: '', scopePaths: planPaths };
  }
  if (role === 'reviewer') {
    return readTerraFacts(factsPath, projectRoot);
  }
  if (!factsPath) {
    throw new CompileError(`${role} compilation requires --facts with an absolute path to task-specific facts.`);
  }
  let facts;
  try {
    facts = (await readFile(factsPath, 'utf8')).trim();
  } catch (error) {
    throw new CompileError(`Unable to read ${role} facts at "${factsPath}": ${error.message}`);
  }
  for (const label of ROLE_FACT_LABELS[role]) {
    const value = requiredFactValue(facts, label, role);
    rejectLiteralPlaceholder(value, label, role);
  }
  if (role === 'critic') {
    return {
      text: facts,
      scopePaths: await parseScopedPaths({
        facts,
        label: 'Artifact(s) under review',
        role,
        projectRoot,
        mustExist: true,
        documentationOnly: false,
      }),
    };
  }
  if (role === 'explorer') {
    return {
      text: facts,
      scopePaths: await parseScopedPaths({
        facts,
        label: 'Where to start',
        role,
        projectRoot,
        mustExist: true,
        documentationOnly: false,
      }),
    };
  }
  const scopePaths = await parseScopedPaths({
    facts,
    label: 'Files you own',
    role,
    projectRoot,
    mustExist: false,
    documentationOnly: true,
  });
  for (const path of scopePaths) {
    if (!planPaths.includes(path)) {
      throw new CompileError(`doc-writer ownership is not present in the plan allowlist: ${path}`);
    }
  }
  return { text: facts, scopePaths };
}

async function readRoleMaterial(role) {
  if (role === 'executor') {
    try {
      return {
        kind: 'contract',
        content: await readFile(EXECUTOR_CONTRACT_PATH, 'utf8'),
      };
    } catch (error) {
      throw new CompileError(
        `Unable to read the Executor executor contract at "${EXECUTOR_CONTRACT_PATH}": ${error.message}`,
      );
    }
  }

  let workOrderText;
  try {
    workOrderText = await readFile(WORK_ORDER_PATH, 'utf8');
  } catch (error) {
    throw new CompileError(
      `Unable to read the work-order reference at "${WORK_ORDER_PATH}": ${error.message}`,
    );
  }

  try {
    const sectionText = findRoleSection(workOrderText, WORK_ORDER_PATH, role);
    return {
      kind: 'template',
      path: WORK_ORDER_PATH,
      content: extractDispatchFacingContract(sectionText, role),
    };
  } catch (error) {
    if (error instanceof CompileError) {
      throw error;
    }
    throw new CompileError(
      `Unable to build the ${role} work-order template from "${WORK_ORDER_PATH}": ${error.message}`,
    );
  }
}

function renderOrder({ sectionId, headingText, role, planPath, projectRoot, envelope, sectionLines, paths, material, roleFacts }) {
  const dispatchId = `${slugify(sectionId)}-${role}-a1`;
  const canary = createCanary();
  const lines = [
    `# Work order — ${headingText} — ${role}`,
    '',
    `Dispatch ID: ${dispatchId}`,
    `Project root: ${projectRoot}`,
    `Mode: ${ROLE_MODES[role]}`,
    '',
    role === 'executor' ? '## Execution envelope' : '## Task facts',
    '',
    ...(role !== 'executor'
      ? roleFacts.text.split(/\r?\n/)
      : envelope.map(([label, value]) => `${label}: ${value}`)),
    '',
  ];

  if (role === 'executor') {
    lines.push(
      '## Plan section (verbatim)',
      '',
      `Copied from ${planPath}. This is the task. The execution envelope above only summarizes it; if the two disagree, stop and report \`blocked\` instead of guessing.`,
      '',
      ...sectionLines,
      '',
    );
    lines.push('## File allowlist', '', ...paths.map((path) => `- ${path}`), '');
  } else if (role === 'doc-writer') {
    lines.push('## Documentation write allowlist', '', ...roleFacts.scopePaths.map((path) => `- ${path}`), '');
  } else if (role === 'critic') {
    lines.push('## Artifact read scope', '', ...roleFacts.scopePaths.map((path) => `- ${path}`), '');
  } else if (role === 'explorer') {
    lines.push(
      '## Project read scope',
      '',
      `- Root boundary: ${projectRoot}`,
      ...roleFacts.scopePaths.map((path) => `- Verified starting path: ${path}`),
      '- Follow related files only inside the root boundary and obey the Out of scope facts above.',
      '',
    );
  } else {
    lines.push('## Facts-only read scope', '', ...roleFacts.scopePaths.map((path) => `- ${path}`), '');
  }

  lines.push(
    '## Canary echo',
    '',
    `Your final message must begin with the literal line \`CANARY ${canary}\`. A missing or wrong echo fails the dispatch.`,
    '',
  );

  if (material.kind === 'contract') {
    lines.push('## Executor contract', '', material.content);
  } else {
    lines.push('## Role contract', '', material.content);
  }

  let output = lines.join('\n');
  if (!output.endsWith('\n')) {
    output += '\n';
  }
  output += `Canary: ${canary}`;
  return output;
}

async function compileOrder({ planPath, sectionId, role, declaredProjectRoot, factsPath }) {
  let planText;
  try {
    planText = await readFile(planPath, 'utf8');
  } catch (error) {
    throw new CompileError(`Unable to read plan "${planPath}": ${error.message}`);
  }

  const section = findSection(planText, planPath, sectionId);
  const envelope = extractEnvelope(section.bodyLines);
  const paths = extractAllowlist(section.bodyLines, planPath, sectionId);
  const projectRoot = await findProjectRoot(planPath, paths, declaredProjectRoot);
  await validatePlanPaths(paths, projectRoot);
  const sectionLines = extractSectionText(section.bodyLines);
  if (role === 'executor') {
    requireTaskContent(sectionLines, envelope, planPath, sectionId);
  }
  const [material, roleFacts] = await Promise.all([
    readRoleMaterial(role),
    readRoleFacts(role, factsPath, projectRoot, paths),
  ]);

  return renderOrder({
    sectionId,
    headingText: section.headingText,
    role,
    planPath,
    projectRoot,
    envelope,
    sectionLines,
    paths,
    material,
    roleFacts,
  });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function pathExists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function runCli(args, cwd) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [SCRIPT_PATH, ...args], {
      cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const timeout = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`CLI self-test child timed out: ${args.join(' ')}`));
    }, 10_000);

    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timeout);
      resolvePromise({ code, signal, stdout, stderr });
    });
  });
}

async function runSelfTest() {
  const fixtureRoot = await mkdtemp(join(tmpdir(), 'compile-order-self-test-'));
  const externalRoot = await mkdtemp(join(tmpdir(), 'compile-order-external-test-'));
  const validPlanPath = join(fixtureRoot, 'valid-plan.md');
  const missingAllowlistPlanPath = join(fixtureRoot, 'missing-allowlist.md');
  const emptyAllowlistPlanPath = join(fixtureRoot, 'empty-allowlist.md');
  const relativeAllowlistPlanPath = join(fixtureRoot, 'relative-allowlist.md');
  const symlinkAllowlistPlanPath = join(fixtureRoot, 'symlink-allowlist.md');
  const missingFieldsPlanPath = join(fixtureRoot, 'missing-fields.md');
  const proseOnlyPlanPath = join(fixtureRoot, 'prose-only.md');
  const noTaskPlanPath = join(fixtureRoot, 'no-task.md');
  const noTaskOutputPath = join(fixtureRoot, 'no-task-output.md');
  const missingOutputPath = join(fixtureRoot, 'missing-output.md');
  const relativeOutputPath = join(fixtureRoot, 'relative-output.md');
  const writtenOutputPath = join(fixtureRoot, 'written-output.md');
  const reviewerFactsPath = join(fixtureRoot, 'reviewer-facts.md');
  const reviewerDocumentFactsPath = join(fixtureRoot, 'reviewer-document-facts.md');
  const reviewerEmptyFactsPath = join(fixtureRoot, 'reviewer-empty-facts.md');
  const reviewerInlineMarkupFactsPath = join(fixtureRoot, 'reviewer-inline-markup-facts.md');
  const reviewerPlaceholderFactsPath = join(fixtureRoot, 'reviewer-placeholder-facts.md');
  const criticFactsPath = join(fixtureRoot, 'critic-facts.md');
  const criticDirectoryFactsPath = join(fixtureRoot, 'critic-directory-facts.md');
  const explorerFactsPath = join(fixtureRoot, 'explorer-facts.md');
  const explorerRelativeFactsPath = join(fixtureRoot, 'explorer-relative-facts.md');
  const explorerMissingFactsPath = join(fixtureRoot, 'explorer-missing-facts.md');
  const explorerSymlinkFactsPath = join(fixtureRoot, 'explorer-symlink-facts.md');
  const docWriterFactsPath = join(fixtureRoot, 'doc-writer-facts.md');
  const docWriterSourceFactsPath = join(fixtureRoot, 'doc-writer-source-facts.md');
  const docWriterPlaceholderFactsPath = join(fixtureRoot, 'doc-writer-placeholder-facts.md');
  const allowedPathOne = join(fixtureRoot, 'src', 'one.ts');
  const allowedPathTwo = join(fixtureRoot, 'src', 'two.ts');
  const docOwnedPath = join(fixtureRoot, 'docs', 'BUILD-LOG.md');
  const escapedTarget = join(externalRoot, 'outside.ts');
  const escapedLink = join(fixtureRoot, 'src', 'escaped.ts');
  const externalPlanPath = join(externalRoot, 'external-plan.md');
  const nonGitRoot = join(externalRoot, 'non-git-project');
  const otherNonGitRoot = join(externalRoot, 'other-non-git-project');
  const nonGitPathOne = join(nonGitRoot, 'one.txt');
  const nonGitPathTwo = join(nonGitRoot, 'two.txt');
  const otherNonGitPath = join(otherNonGitRoot, 'outside.txt');
  const nonGitPlanPath = join(externalRoot, 'non-git-plan.md');
  const ambiguousNonGitPlanPath = join(externalRoot, 'ambiguous-non-git-plan.md');
  const validPlan = `# Fixture plan

## Section 4 — Wire the form

- Lane: Codex
Review: Claude
Agents: Executor
In scope: the form and its validation
Protected: unrelated files
Acceptance: the form submits
Verify: run the focused test
Completion output: a short report
Read first: this plan

\`\`\`allowlist
# Comments are ignored.
${allowedPathOne}

${allowedPathTwo}
${docOwnedPath}
\`\`\`

### Nested details
This remains inside Section 4.

## Section 5 — Later work
Lane: Wrong section
\`\`\`allowlist
/not/in/section-four.ts
\`\`\`
`;
  const reviewerFacts = `- Diff under review: ${allowedPathOne}
- Failing/passing checks: focused test passed
- Relevant logs: no errors
- Build log excerpt: Section 4 implementation facts only
- Acceptance evidence: the form submits
- Evidence mode: files
- Evidence paths: ${JSON.stringify([allowedPathOne])}`;
  const reviewerDocumentFacts = `Source material: ${allowedPathOne}
Produced artifact: ${allowedPathTwo}
Relevant logs: no errors
Build log excerpt: document verification facts only
Acceptance evidence: required facts are present
Evidence mode: files
Evidence paths: ${JSON.stringify([allowedPathOne, allowedPathTwo])}`;
  const criticFacts = `Artifact(s) under review: ${JSON.stringify([allowedPathOne])}`;
  const criticDirectoryFacts = `Artifact(s) under review: ${JSON.stringify([dirname(allowedPathOne)])}`;
  const explorerFacts = `Question: Which files implement form submission?
Where to start: ${JSON.stringify([allowedPathOne])}
Out of scope: vendor and build output`;
  const explorerRelativeFacts = `Question: Which files implement form submission?
Where to start: ["relative.ts"]
Out of scope: vendor and build output`;
  const explorerMissingFacts = `Question: Which files implement form submission?
Where to start: ${JSON.stringify([join(fixtureRoot, 'src', 'missing.ts')])}
Out of scope: vendor and build output`;
  const explorerSymlinkFacts = `Question: Which files implement form submission?
Where to start: ${JSON.stringify([escapedLink])}
Out of scope: vendor and build output`;
  const docWriterFacts = `- What shipped: form submission validation
- Files changed: ${allowedPathOne}
- Files you own: ${JSON.stringify([docOwnedPath])}
- Verification run and result: focused test passed
- Deviations from plan: none
- Lane and reviewer: Executor implemented; Claude reviewed
- Anything the next chat must know: nothing`;
  const docWriterSourceFacts = `What shipped: form submission validation
Files changed: ${allowedPathOne}
Files you own: ${JSON.stringify([allowedPathOne])}
Verification run and result: focused test passed
Deviations from plan: none
Lane and reviewer: Executor implemented; Claude reviewed
Anything the next chat must know: nothing`;
  const docWriterPlaceholderFacts = `What shipped: <plain statement>
Files changed: ${allowedPathOne}
Files you own: ${JSON.stringify([docOwnedPath])}
Verification run and result: <exact commands and outcomes>
Deviations from plan: none
Lane and reviewer: <who implemented, who reviewed, what verdict>
Anything the next chat must know: nothing`;
  const reviewerEmptyFacts = `Diff under review:
Failing/passing checks:
Relevant logs:
Build log excerpt:
Acceptance evidence: the form submits
Evidence mode: files
Evidence paths: ${JSON.stringify([allowedPathOne])}`;
  const reviewerInlineMarkupFacts = `Diff under review: + <div className="form"> and Array<string>
Failing/passing checks: focused test passed
Relevant logs: no errors
Build log excerpt: Section 4 implementation facts only
Acceptance evidence: the form submits
Evidence mode: inline
Evidence paths: []`;
  const reviewerPlaceholderFacts = `Diff under review: ${allowedPathOne}
Failing/passing checks: focused test passed
Relevant logs: <exact command output, both failures and passes>
Build log excerpt: Section 4 implementation facts only
Acceptance evidence: the form submits
Evidence mode: files
Evidence paths: ${JSON.stringify([allowedPathOne])}`;
  const missingAllowlistPlan = `# Fixture plan

## Section 6 — Missing list
Lane: Codex
This section has no allowlist fence.
`;
  const emptyAllowlistPlan = [
    '# Fixture plan',
    '',
    '## Section 6B — Empty list',
    '```allowlist',
    '# No owned paths.',
    '```',
    '',
  ].join('\n');
  const relativeAllowlistPlan = `# Fixture plan

## Section 7 — Bad list
\`\`\`allowlist
relative.ts
\`\`\`
`;
  const symlinkAllowlistPlan = `# Fixture plan

## Section 7B — Escaped list
\`\`\`allowlist
${escapedLink}
\`\`\`
`;
  const missingFieldsPlan = `# Fixture plan

## Section 8 — Missing fields
Lane: Codex
Tighten the form's error message.
\`\`\`allowlist
${allowedPathOne}
\`\`\`
`;
  const proseOnlyPlan = `# Fixture plan

## Section 9 — Prose only
Setup: gpt-6-luna · high · Lane: Codex
Rename the submit button to Send and keep its click handler unchanged.

\`\`\`allowlist
${allowedPathOne}
\`\`\`

Leave the button colour alone.
`;
  const noTaskPlan = `# Fixture plan

## Section 10 — No task
Setup: gpt-6-luna · high · Lane: Codex
- Lane: Codex
Worktree: shared, single writer
\`\`\`allowlist
${allowedPathOne}
\`\`\`
`;
  const externalPlan = [
    '# External fixture plan',
    '',
    '## Section 4 — Review another repository',
    '```allowlist',
    allowedPathOne,
    allowedPathTwo,
    docOwnedPath,
    '```',
    '',
  ].join('\n');
  const nonGitPlan = [
    '# Non-Git fixture plan',
    '',
    '## Section 4 — Bounded local files',
    'Copy one.txt into two.txt.',
    '```allowlist',
    nonGitPathOne,
    nonGitPathTwo,
    '```',
    '',
  ].join('\n');
  const ambiguousNonGitPlan = [
    '# Ambiguous non-Git fixture plan',
    '',
    '## Section 4 — Cross-project files',
    'Copy one.txt into outside.txt.',
    '```allowlist',
    nonGitPathOne,
    otherNonGitPath,
    '```',
    '',
  ].join('\n');

  const tests = [
    {
      name: 'valid fenced allowlist compiles with a final canary',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.code === 0, `valid compile exited ${result.code}: ${result.stderr}`);
        const lastLine = result.stdout.split(/\r?\n/).at(-1);
        assert(/^Canary: [0-9a-f]{8}$/.test(lastLine), `bad final canary line: ${lastLine}`);
        assert(result.stderr === '', `valid compile wrote stderr: ${result.stderr}`);
      },
    },
    {
      name: '--out writes the compiled order and stdout stays empty',
      run: async () => {
        const result = await runCli(
          [
            '--plan',
            validPlanPath,
            '--section',
            '4',
            '--role',
            'reviewer',
            '--facts',
            reviewerFactsPath,
            '--out',
            writtenOutputPath,
          ],
          fixtureRoot,
        );
        assert(result.code === 0, `--out compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout === '', `--out unexpectedly wrote stdout: ${result.stdout}`);
        const written = await readFile(writtenOutputPath, 'utf8');
        assert(/^Canary: [0-9a-f]{8}$/.test(written.split(/\r?\n/).at(-1)), 'written output has no final canary');
        assert(written.includes('## Task facts'), 'written Reviewer order has no populated task-facts section');
        assert(written.includes('## Facts-only read scope'), 'written Reviewer order has no facts-only read scope');
        assert(!written.includes(`- ${allowedPathTwo}`), 'Reviewer order inherited the implementation allowlist');
        assert(written.includes('## Required output shape'), 'written Reviewer order has no reviewer output contract');
        assert(!written.includes('## Notes for the coordinator'), 'written Reviewer order leaks coordinator-only notes');
        assert(!/<[^>\n]+>/.test(written), 'written Reviewer order contains an unfilled placeholder');
      },
    },
    {
      name: 'Reviewer compilation fails closed without required facts',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'reviewer'],
          fixtureRoot,
        );
        assert(result.code === 2, `Reviewer without facts exited ${result.code}, not 2`);
        assert(result.stderr.includes('requires --facts'), 'Reviewer missing-facts error is not explicit');
      },
    },
    {
      name: 'Reviewer standing document-verification facts compile',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'reviewer', '--facts', reviewerDocumentFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Reviewer document verification exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes(`Source material: ${allowedPathOne}`), 'Reviewer document facts are missing');
      },
    },
    {
      name: 'Reviewer facts reject labels whose values spill onto the next line',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'reviewer', '--facts', reviewerEmptyFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `Reviewer empty facts exited ${result.code}, not 2`);
        assert(result.stderr.includes('nonempty'), 'Reviewer empty-facts error is not explicit');
      },
    },
    {
      name: 'Reviewer inline HTML and generic diff evidence compiles',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'reviewer', '--facts', reviewerInlineMarkupFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Reviewer inline markup exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes('<div className="form">'), 'Reviewer inline HTML diff evidence is missing');
        assert(result.stdout.includes('Array<string>'), 'Reviewer generic diff evidence is missing');
        const readScope = result.stdout.split('## Facts-only read scope')[1]?.split('## Canary echo')[0] ?? '';
        assert(!readScope.includes(allowedPathOne), 'Reviewer inline mode emitted a file read scope');
      },
    },
    {
      name: 'Reviewer compilation rejects literal template placeholders',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'reviewer', '--facts', reviewerPlaceholderFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `Reviewer placeholder facts exited ${result.code}, not 2`);
        assert(result.stderr.includes('unfilled placeholder'), 'Reviewer placeholder error is not explicit');
      },
    },
    {
      name: 'Executor output contains the contract verbatim',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'executor'],
          fixtureRoot,
        );
        const contract = await readFile(EXECUTOR_CONTRACT_PATH, 'utf8');
        assert(result.code === 0, `contract compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes(contract), 'compiled order does not contain the verbatim contract');
      },
    },
    {
      name: 'Critic output contains its dispatch-facing mandate',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'critic', '--facts', criticFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Critic compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes(`Artifact(s) under review: ${JSON.stringify([allowedPathOne])}`), 'Critic artifact facts are missing');
        assert(result.stdout.includes('## Artifact read scope'), 'Critic output has no artifact read scope');
        assert(!result.stdout.includes(`- ${allowedPathTwo}`), 'Critic order inherited the implementation allowlist');
        assert(result.stdout.includes('## Mandate'), 'Critic output has no mandate');
        assert(result.stdout.includes('Your final message must begin with the literal line `CANARY '), 'Critic output has no canary-echo contract');
        assert(result.stdout.includes('## Boundaries'), 'Critic output has no boundaries');
        assert(!/<[^>\n]+>/.test(result.stdout), 'Critic output contains an unfilled placeholder');
      },
    },
    {
      name: 'Critic compilation fails closed without artifact facts',
      run: async () => {
        const result = await runCli(['--plan', validPlanPath, '--section', '4', '--role', 'critic'], fixtureRoot);
        assert(result.code === 2, `Critic without facts exited ${result.code}, not 2`);
        assert(result.stderr.includes('requires --facts'), 'Critic missing-facts error is not explicit');
      },
    },
    {
      name: 'Critic compilation rejects a directory artifact scope',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'critic', '--facts', criticDirectoryFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `Critic directory scope exited ${result.code}, not 2`);
        assert(result.stderr.includes('regular file'), 'Critic directory-scope error is not explicit');
      },
    },
    {
      name: 'external plan derives the target root from its allowlist',
      run: async () => {
        const result = await runCli(
          ['--plan', externalPlanPath, '--section', '4', '--role', 'critic', '--facts', criticFactsPath],
          externalRoot,
        );
        assert(result.code === 0, `external-plan Critic compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes(`Project root: ${fixtureRoot}`), 'external plan used its own directory as the target root');
      },
    },
    {
      name: 'non-Git target fails closed without an explicit project root',
      run: async () => {
        const result = await runCli(
          ['--plan', nonGitPlanPath, '--section', '4', '--role', 'executor'],
          externalRoot,
        );
        assert(result.code === 2, `non-Git target without root exited ${result.code}, not 2`);
        assert(result.stderr.includes('explicit absolute --project-root'), 'non-Git missing-root error is not explicit');
      },
    },
    {
      name: 'non-Git target accepts one explicit validated project root',
      run: async () => {
        const result = await runCli(
          ['--plan', nonGitPlanPath, '--section', '4', '--role', 'executor', '--project-root', nonGitRoot],
          externalRoot,
        );
        assert(result.code === 0, `non-Git target with root exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes(`Project root: ${nonGitRoot}`), 'non-Git target emitted the wrong project root');
      },
    },
    {
      name: 'non-Git target rejects an allowlisted path outside the declared root',
      run: async () => {
        const result = await runCli(
          ['--plan', ambiguousNonGitPlanPath, '--section', '4', '--role', 'executor', '--project-root', nonGitRoot],
          externalRoot,
        );
        assert(result.code === 2, `cross-project non-Git target exited ${result.code}, not 2`);
        assert(result.stderr.includes('outside declared --project-root'), 'cross-project non-Git error is not explicit');
      },
    },
    {
      name: 'Explorer output contains its task-specific question and start points',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'explorer', '--facts', explorerFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Explorer compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes('Question: Which files implement form submission?'), 'Explorer question is missing');
        assert(result.stdout.includes(`Where to start: ${JSON.stringify([allowedPathOne])}`), 'Explorer start points are missing');
        assert(result.stdout.includes('Out of scope: vendor and build output'), 'Explorer read boundary is missing');
        assert(result.stdout.includes(`- Root boundary: ${fixtureRoot}`), 'Explorer project-root boundary is missing');
        assert(result.stdout.includes(`- Verified starting path: ${allowedPathOne}`), 'Explorer verified start path is missing');
        assert(!result.stdout.includes(`- ${allowedPathTwo}`), 'Explorer order inherited the implementation allowlist');
        assert(result.stdout.includes('Your final message must begin with the literal line `CANARY '), 'Explorer output has no canary-echo contract');
      },
    },
    {
      name: 'Explorer compilation rejects a relative starting path',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'explorer', '--facts', explorerRelativeFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `Explorer relative path exited ${result.code}, not 2`);
        assert(result.stderr.includes('non-absolute path'), 'Explorer relative-path error is not explicit');
      },
    },
    {
      name: 'Explorer compilation rejects a nonexistent starting path',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'explorer', '--facts', explorerMissingFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `Explorer missing path exited ${result.code}, not 2`);
        assert(result.stderr.includes('unavailable path'), 'Explorer missing-path error is not explicit');
      },
    },
    {
      name: 'Explorer compilation rejects a symlink escape',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'explorer', '--facts', explorerSymlinkFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `Explorer symlink escape exited ${result.code}, not 2`);
        assert(result.stderr.includes('symlink escape'), 'Explorer symlink-escape error is not explicit');
      },
    },
    {
      name: 'doc-writer output contains its dispatch-facing style contract',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'doc-writer', '--facts', docWriterFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `doc-writer compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes('What shipped: form submission validation'), 'doc-writer verified facts are missing');
        assert(result.stdout.includes('## Facts-only source rule'), 'doc-writer output can investigate beyond verified facts');
        const writeScope = result.stdout.split('## Documentation write allowlist')[1]?.split('## Canary echo')[0] ?? '';
        assert(writeScope.includes(`- ${docOwnedPath}`), 'doc-writer documentation ownership is missing');
        assert(!writeScope.includes(allowedPathOne), 'doc-writer write scope includes a source file');
        assert(result.stdout.includes('## Protected - do not touch'), 'doc-writer output has no protected-path or git-state contract');
        assert(result.stdout.includes('## Style'), 'doc-writer output has no style contract');
        assert(result.stdout.includes('Your final message must begin with the literal line `CANARY '), 'doc-writer output has no canary-echo contract');
        assert(result.stdout.includes('## Boundaries'), 'doc-writer output has no boundaries');
        assert(!/<[^>\n]+>/.test(result.stdout), 'doc-writer output contains an unfilled placeholder');
      },
    },
    {
      name: 'doc-writer compilation rejects source-code ownership',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'doc-writer', '--facts', docWriterSourceFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `doc-writer source ownership exited ${result.code}, not 2`);
        assert(result.stderr.includes('documentation files only'), 'doc-writer source-ownership error is not explicit');
      },
    },
    {
      name: 'doc-writer compilation rejects literal template placeholders',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'doc-writer', '--facts', docWriterPlaceholderFactsPath],
          fixtureRoot,
        );
        assert(result.code === 2, `doc-writer placeholder facts exited ${result.code}, not 2`);
        assert(result.stderr.includes('unfilled placeholder'), 'doc-writer placeholder error is not explicit');
      },
    },
    {
      name: 'consecutive runs produce different canaries',
      run: async () => {
        const args = ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'executor'];
        const first = await runCli(args, fixtureRoot);
        const second = await runCli(args, fixtureRoot);
        const firstCanary = first.stdout.match(/Canary: ([0-9a-f]{8})$/)?.[1];
        const secondCanary = second.stdout.match(/Canary: ([0-9a-f]{8})$/)?.[1];
        assert(first.code === 0 && second.code === 0, 'consecutive compile did not exit 0');
        assert(firstCanary && secondCanary, 'consecutive compile did not produce canaries');
        assert(firstCanary !== secondCanary, 'consecutive canaries were identical');
      },
    },
    {
      name: 'missing allowlist exits 2 without an output file',
      run: async () => {
        const result = await runCli(
          [
            '--plan',
            missingAllowlistPlanPath,
            '--section',
            'Section 6',
            '--role',
            'executor',
            '--out',
            missingOutputPath,
          ],
          fixtureRoot,
        );
        assert(result.code === 2, `missing allowlist exited ${result.code}, not 2`);
        assert(result.stderr.includes(missingAllowlistPlanPath), 'missing-allowlist error omitted plan path');
        assert(result.stderr.includes('Section 6'), 'missing-allowlist error omitted section');
        assert(!(await pathExists(missingOutputPath)), 'missing allowlist wrote an output file');
      },
    },
    {
      name: 'empty allowlist exits 2',
      run: async () => {
        const result = await runCli(
          ['--plan', emptyAllowlistPlanPath, '--section', 'Section 6B', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.code === 2, `empty allowlist exited ${result.code}, not 2`);
        assert(result.stderr.includes('Empty fenced allowlist'), 'empty-allowlist error is not explicit');
      },
    },
    {
      name: 'relative allowlist entry exits 2 without an output file',
      run: async () => {
        const result = await runCli(
          [
            '--plan',
            relativeAllowlistPlanPath,
            '--section',
            'Section 7',
            '--role',
            'executor',
            '--out',
            relativeOutputPath,
          ],
          fixtureRoot,
        );
        assert(result.code === 2, `relative allowlist exited ${result.code}, not 2`);
        assert(result.stderr.includes('relative.ts'), 'relative-path error omitted offending line');
        assert(result.stderr.includes(relativeAllowlistPlanPath), 'relative-path error omitted plan path');
        assert(!(await pathExists(relativeOutputPath)), 'relative allowlist wrote an output file');
      },
    },
    {
      name: 'Executor allowlist rejects a symlink escape',
      run: async () => {
        const result = await runCli(
          ['--plan', symlinkAllowlistPlanPath, '--section', 'Section 7B', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.code === 2, `symlink allowlist exited ${result.code}, not 2`);
        assert(result.stderr.includes('symlink escape'), 'symlink allowlist error is not explicit');
      },
    },
    {
      name: 'allowlist paths appear in the compiled output',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.stdout.includes(`- ${allowedPathOne}`), 'first allowlist path missing from output');
        assert(result.stdout.includes(`- ${allowedPathTwo}`), 'second allowlist path missing from output');
        assert(!result.stdout.includes('Wrong section'), 'section body crossed the next same-level heading');
      },
    },
    {
      name: 'Critic contract comes from the Critic section of the real work-order.md',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'critic', '--facts', criticFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Critic compile exited ${result.code}: ${result.stderr}`);
        assert(
          result.stdout.includes('Argue against this artifact.'),
          'Critic output is missing a phrase unique to the Critic section of work-order.md',
        );
      },
    },
    {
      name: 'Reviewer contract comes from the Reviewer section of the real work-order.md',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'reviewer', '--facts', reviewerFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Reviewer compile exited ${result.code}: ${result.stderr}`);
        assert(
          result.stdout.includes('Do NOT receive and do NOT ask for:'),
          'Reviewer output is missing a phrase unique to the Reviewer section of work-order.md',
        );
      },
    },
    {
      name: 'doc-writer contract comes from the Doc-writer section of the real work-order.md',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'doc-writer', '--facts', docWriterFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `doc-writer compile exited ${result.code}: ${result.stderr}`);
        assert(
          result.stdout.includes('Plan sections other than the Build log entry assigned here'),
          'doc-writer output is missing a phrase unique to the Doc-writer section of work-order.md',
        );
      },
    },
    {
      name: 'Explorer contract comes from the Explorer section of the real work-order.md',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'explorer', '--facts', explorerFactsPath],
          fixtureRoot,
        );
        assert(result.code === 0, `Explorer compile exited ${result.code}: ${result.stderr}`);
        assert(
          result.stdout.includes('quote it in Surprises and carry on'),
          'Explorer output is missing a phrase unique to the Explorer section of work-order.md',
        );
      },
    },
    {
      name: 'a role section absent from work-order.md fails closed naming the role and file',
      run: async () => {
        const fabricatedWorkOrderPath = join(fixtureRoot, 'fabricated-work-order.md');
        const fabricatedWorkOrderText = [
          '# Work order reference',
          '',
          '## Reviewer (Reviewer, read-only document/fact review)',
          '',
          '```markdown',
          '## Independence',
          '',
          'placeholder',
          '```',
          '',
        ].join('\n');
        // Deliberately omits the "## Critic" section that role "critic" needs.
        let caught;
        try {
          findRoleSection(fabricatedWorkOrderText, fabricatedWorkOrderPath, 'critic');
        } catch (error) {
          caught = error;
        }
        assert(caught instanceof CompileError, 'missing role section did not raise a CompileError');
        assert(caught.message.includes('critic'), 'missing role-section error omitted the role');
        assert(caught.message.includes(fabricatedWorkOrderPath), 'missing role-section error omitted the file');
      },
    },
    {
      name: 'missing envelope fields use the required placeholder',
      run: async () => {
        const result = await runCli(
          ['--plan', missingFieldsPlanPath, '--section', 'Section 8', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.code === 0, `missing-field compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes('Lane: Codex'), 'present envelope field was not extracted');
        assert(result.stdout.includes(`Review: ${MISSING_FIELD}`), 'missing Review field used the wrong placeholder');
        assert(result.stdout.includes(`Read first: ${MISSING_FIELD}`), 'missing Read first field used the wrong placeholder');
      },
    },
    {
      name: 'Executor order carries the whole plan section, nested details included',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.code === 0, `valid compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes('## Plan section (verbatim)'), 'Executor order has no verbatim plan section');
        assert(result.stdout.includes('This remains inside Section 4.'), 'nested section prose was dropped');
        assert(!result.stdout.includes('/not/in/section-four.ts'), 'the next section leaked into the order');
        assert(!result.stdout.includes('# Comments are ignored.'), 'the allowlist fence was copied into the verbatim section');
      },
    },
    {
      name: 'section with task prose but no envelope fields keeps its prose',
      run: async () => {
        const result = await runCli(
          ['--plan', proseOnlyPlanPath, '--section', 'Section 9', '--role', 'executor'],
          fixtureRoot,
        );
        assert(result.code === 0, `prose-only compile exited ${result.code}: ${result.stderr}`);
        assert(
          result.stdout.includes('Rename the submit button to Send and keep its click handler unchanged.'),
          'task prose before the allowlist was dropped',
        );
        assert(result.stdout.includes('Leave the button colour alone.'), 'task prose after the allowlist was dropped');
        assert(result.stdout.includes(`In scope: ${MISSING_FIELD}`), 'missing In scope field used the wrong placeholder');
      },
    },
    {
      name: 'section with no task fails closed and writes nothing',
      run: async () => {
        const result = await runCli(
          ['--plan', noTaskPlanPath, '--section', 'Section 10', '--role', 'executor', '--out', noTaskOutputPath],
          fixtureRoot,
        );
        assert(result.code === 2, `no-task section exited ${result.code}, not 2`);
        assert(result.stderr.includes('has no task'), `no-task error is not explicit: ${result.stderr}`);
        assert(!(await pathExists(noTaskOutputPath)), 'no-task section still wrote an order');
      },
    },
  ];

  let passed = 0;
  const failures = [];
  try {
    await mkdir(join(fixtureRoot, '.git'));
    await mkdir(dirname(allowedPathOne), { recursive: true });
    await mkdir(dirname(docOwnedPath), { recursive: true });
    await mkdir(nonGitRoot, { recursive: true });
    await mkdir(otherNonGitRoot, { recursive: true });
    await writeFile(allowedPathOne, 'fixture one\n', 'utf8');
    await writeFile(allowedPathTwo, 'fixture two\n', 'utf8');
    await writeFile(docOwnedPath, '# Build log\n', 'utf8');
    await writeFile(escapedTarget, 'outside fixture\n', 'utf8');
    await symlink(escapedTarget, escapedLink);
    await writeFile(validPlanPath, validPlan, 'utf8');
    await writeFile(missingAllowlistPlanPath, missingAllowlistPlan, 'utf8');
    await writeFile(emptyAllowlistPlanPath, emptyAllowlistPlan, 'utf8');
    await writeFile(relativeAllowlistPlanPath, relativeAllowlistPlan, 'utf8');
    await writeFile(symlinkAllowlistPlanPath, symlinkAllowlistPlan, 'utf8');
    await writeFile(missingFieldsPlanPath, missingFieldsPlan, 'utf8');
    await writeFile(proseOnlyPlanPath, proseOnlyPlan, 'utf8');
    await writeFile(noTaskPlanPath, noTaskPlan, 'utf8');
    await writeFile(reviewerFactsPath, reviewerFacts, 'utf8');
    await writeFile(reviewerDocumentFactsPath, reviewerDocumentFacts, 'utf8');
    await writeFile(reviewerEmptyFactsPath, reviewerEmptyFacts, 'utf8');
    await writeFile(reviewerInlineMarkupFactsPath, reviewerInlineMarkupFacts, 'utf8');
    await writeFile(reviewerPlaceholderFactsPath, reviewerPlaceholderFacts, 'utf8');
    await writeFile(criticFactsPath, criticFacts, 'utf8');
    await writeFile(criticDirectoryFactsPath, criticDirectoryFacts, 'utf8');
    await writeFile(explorerFactsPath, explorerFacts, 'utf8');
    await writeFile(explorerRelativeFactsPath, explorerRelativeFacts, 'utf8');
    await writeFile(explorerMissingFactsPath, explorerMissingFacts, 'utf8');
    await writeFile(explorerSymlinkFactsPath, explorerSymlinkFacts, 'utf8');
    await writeFile(docWriterFactsPath, docWriterFacts, 'utf8');
    await writeFile(docWriterSourceFactsPath, docWriterSourceFacts, 'utf8');
    await writeFile(docWriterPlaceholderFactsPath, docWriterPlaceholderFacts, 'utf8');
    await writeFile(externalPlanPath, externalPlan, 'utf8');
    await writeFile(nonGitPathOne, 'non-Git fixture one\n', 'utf8');
    await writeFile(nonGitPathTwo, 'non-Git fixture two\n', 'utf8');
    await writeFile(otherNonGitPath, 'other non-Git fixture\n', 'utf8');
    await writeFile(nonGitPlanPath, nonGitPlan, 'utf8');
    await writeFile(ambiguousNonGitPlanPath, ambiguousNonGitPlan, 'utf8');

    for (const test of tests) {
      try {
        await test.run();
        passed += 1;
      } catch (error) {
        failures.push(`${test.name}: ${error.message}`);
      }
    }
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
    await rm(externalRoot, { recursive: true, force: true });
  }

  if (failures.length > 0) {
    throw new CompileError(
      `self-test: ${passed}/${tests.length} passed\n${failures.map((failure) => `- ${failure}`).join('\n')}`,
      1,
    );
  }
  return `self-test: ${passed}/${tests.length} passed`;
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.command === 'help') {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  if (options.command === 'self-test') {
    process.stdout.write(`${await runSelfTest()}\n`);
    return;
  }

  const output = await compileOrder(options);
  if (options.outPath) {
    await writeFile(options.outPath, output, 'utf8');
  } else {
    process.stdout.write(output);
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = error instanceof CompileError ? error.exitCode : 1;
});
