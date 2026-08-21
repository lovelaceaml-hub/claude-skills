#!/usr/bin/env node

import { randomBytes } from 'node:crypto';
import { access, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SKILLS_ROOT = '/Users/anthony/.claude/skills';
const DISPATCH_ROOT = join(SKILLS_ROOT, 'codex-dispatch');
const EXECUTOR_CONTRACT_PATH = join(DISPATCH_ROOT, 'references', 'executor-contract.md');

const ROLES = ['luna', 'terra', 'sol', 'explorer', 'doc-writer'];
const ROLE_MODES = {
  luna: 'workspace-write',
  terra: 'read-only independent review',
  sol: 'read-only critique',
  explorer: 'read-only investigation',
  'doc-writer': 'workspace-write, documentation only',
};
const TEMPLATE_PATHS = Object.fromEntries(
  ROLES.filter((role) => role !== 'luna').map((role) => [
    role,
    join(DISPATCH_ROOT, 'references', `work-order-${role}.md`),
  ]),
);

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

class CompileError extends Error {
  constructor(message, exitCode = 2) {
    super(message);
    this.name = 'CompileError';
    this.exitCode = exitCode;
  }
}

function usage() {
  return `Usage:
  node compile-order.mjs --plan <abs path> --section <id> --role <luna|terra|sol|explorer|doc-writer> [--out <abs path>]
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
  const accepted = new Set(['--plan', '--section', '--role', '--out']);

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
  for (const pathOption of ['plan', 'out']) {
    if (values[pathOption] !== undefined && !isAbsolute(values[pathOption])) {
      throw new CompileError(`--${pathOption} must be an absolute path: ${values[pathOption]}`);
    }
  }

  return {
    command: 'compile',
    planPath: resolve(values.plan),
    sectionId: values.section.trim(),
    role: values.role,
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

function findAllowlistBlock(bodyLines) {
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
      return bodyLines.slice(index + 1, closingIndex);
    }
    index = closingIndex + 1;
  }
  return undefined;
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
    paths.push(line);
  }
  return paths;
}

async function findProjectRoot(planPath) {
  let current = dirname(planPath);
  while (true) {
    try {
      await stat(join(current, '.git'));
      return current;
    } catch {
      const parent = dirname(current);
      if (parent === current) {
        return dirname(planPath);
      }
      current = parent;
    }
  }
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

async function readRoleMaterial(role) {
  if (role === 'luna') {
    try {
      return {
        kind: 'contract',
        content: await readFile(EXECUTOR_CONTRACT_PATH, 'utf8'),
      };
    } catch (error) {
      throw new CompileError(
        `Unable to read the Luna executor contract at "${EXECUTOR_CONTRACT_PATH}": ${error.message}`,
      );
    }
  }

  const templatePath = TEMPLATE_PATHS[role];
  try {
    await access(templatePath);
  } catch (error) {
    throw new CompileError(
      `Unable to read the ${role} work-order template at "${templatePath}": ${error.message}`,
    );
  }
  return { kind: 'template', path: templatePath };
}

function renderOrder({ sectionId, headingText, role, projectRoot, envelope, paths, material }) {
  const dispatchId = `${slugify(sectionId)}-${role}-a1`;
  const canary = createCanary();
  const lines = [
    `# Work order — ${headingText} — ${role}`,
    '',
    `Dispatch ID: ${dispatchId}`,
    `Project root: ${projectRoot}`,
    `Mode: ${ROLE_MODES[role]}`,
    '',
    '## Execution envelope',
    '',
    ...envelope.map(([label, value]) => `${label}: ${value}`),
    '',
    '## File allowlist',
    '',
    ...(paths.length > 0 ? paths.map((path) => `- ${path}`) : ['- (empty)']),
    '',
  ];

  if (material.kind === 'contract') {
    lines.push('## Executor contract', '', material.content);
  } else {
    lines.push(`## Template: ${material.path}`);
  }

  let output = lines.join('\n');
  if (!output.endsWith('\n')) {
    output += '\n';
  }
  output += `Canary: ${canary}`;
  return output;
}

async function compileOrder({ planPath, sectionId, role }) {
  let planText;
  try {
    planText = await readFile(planPath, 'utf8');
  } catch (error) {
    throw new CompileError(`Unable to read plan "${planPath}": ${error.message}`);
  }

  const section = findSection(planText, planPath, sectionId);
  const envelope = extractEnvelope(section.bodyLines);
  const paths = extractAllowlist(section.bodyLines, planPath, sectionId);
  const [projectRoot, material] = await Promise.all([
    findProjectRoot(planPath),
    readRoleMaterial(role),
  ]);

  return renderOrder({
    sectionId,
    headingText: section.headingText,
    role,
    projectRoot,
    envelope,
    paths,
    material,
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
  const validPlanPath = join(fixtureRoot, 'valid-plan.md');
  const missingAllowlistPlanPath = join(fixtureRoot, 'missing-allowlist.md');
  const relativeAllowlistPlanPath = join(fixtureRoot, 'relative-allowlist.md');
  const missingFieldsPlanPath = join(fixtureRoot, 'missing-fields.md');
  const missingOutputPath = join(fixtureRoot, 'missing-output.md');
  const relativeOutputPath = join(fixtureRoot, 'relative-output.md');
  const writtenOutputPath = join(fixtureRoot, 'written-output.md');
  const allowedPathOne = join(fixtureRoot, 'src', 'one.ts');
  const allowedPathTwo = join(fixtureRoot, 'src', 'two.ts');
  const validPlan = `# Fixture plan

## Section 4 — Wire the form

- Lane: Codex
Review: Claude
Agents: Luna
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
\`\`\`

### Nested details
This remains inside Section 4.

## Section 5 — Later work
Lane: Wrong section
\`\`\`allowlist
/not/in/section-four.ts
\`\`\`
`;
  const missingAllowlistPlan = `# Fixture plan

## Section 6 — Missing list
Lane: Codex
This section has no allowlist fence.
`;
  const relativeAllowlistPlan = `# Fixture plan

## Section 7 — Bad list
\`\`\`allowlist
relative.ts
\`\`\`
`;
  const missingFieldsPlan = `# Fixture plan

## Section 8 — Missing fields
Lane: Codex
\`\`\`allowlist
${allowedPathOne}
\`\`\`
`;

  const tests = [
    {
      name: 'valid fenced allowlist compiles with a final canary',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'luna'],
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
            'terra',
            '--out',
            writtenOutputPath,
          ],
          fixtureRoot,
        );
        assert(result.code === 0, `--out compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout === '', `--out unexpectedly wrote stdout: ${result.stdout}`);
        const written = await readFile(writtenOutputPath, 'utf8');
        assert(/^Canary: [0-9a-f]{8}$/.test(written.split(/\r?\n/).at(-1)), 'written output has no final canary');
        assert(written.includes('## Template: '), 'written Terra order has no template reference');
      },
    },
    {
      name: 'Luna output contains the contract verbatim',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', '4', '--role', 'luna'],
          fixtureRoot,
        );
        const contract = await readFile(EXECUTOR_CONTRACT_PATH, 'utf8');
        assert(result.code === 0, `contract compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes(contract), 'compiled order does not contain the verbatim contract');
      },
    },
    {
      name: 'consecutive runs produce different canaries',
      run: async () => {
        const args = ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'luna'];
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
            'luna',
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
      name: 'relative allowlist entry exits 2 without an output file',
      run: async () => {
        const result = await runCli(
          [
            '--plan',
            relativeAllowlistPlanPath,
            '--section',
            'Section 7',
            '--role',
            'luna',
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
      name: 'allowlist paths appear in the compiled output',
      run: async () => {
        const result = await runCli(
          ['--plan', validPlanPath, '--section', 'Section 4', '--role', 'luna'],
          fixtureRoot,
        );
        assert(result.stdout.includes(`- ${allowedPathOne}`), 'first allowlist path missing from output');
        assert(result.stdout.includes(`- ${allowedPathTwo}`), 'second allowlist path missing from output');
        assert(!result.stdout.includes('Wrong section'), 'section body crossed the next same-level heading');
      },
    },
    {
      name: 'missing envelope fields use the required placeholder',
      run: async () => {
        const result = await runCli(
          ['--plan', missingFieldsPlanPath, '--section', 'Section 8', '--role', 'explorer'],
          fixtureRoot,
        );
        assert(result.code === 0, `missing-field compile exited ${result.code}: ${result.stderr}`);
        assert(result.stdout.includes('Lane: Codex'), 'present envelope field was not extracted');
        assert(result.stdout.includes(`Review: ${MISSING_FIELD}`), 'missing Review field used the wrong placeholder');
        assert(result.stdout.includes(`Read first: ${MISSING_FIELD}`), 'missing Read first field used the wrong placeholder');
      },
    },
  ];

  let passed = 0;
  const failures = [];
  try {
    await writeFile(validPlanPath, validPlan, 'utf8');
    await writeFile(missingAllowlistPlanPath, missingAllowlistPlan, 'utf8');
    await writeFile(relativeAllowlistPlanPath, relativeAllowlistPlan, 'utf8');
    await writeFile(missingFieldsPlanPath, missingFieldsPlan, 'utf8');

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
