// Run the test phases (section "Verification" of the SDD workflow). run.sh test
// starts this script.
//   node tests/run-phases.ts            all phases, in order
//   node tests/run-phases.ts <phase>... the given phases only, e.g. "unit"
// A failure does not stop the run. The exit code is 1 if a test failed.
// The run measures the line coverage of src/, playwright/src/ and plugins/ with c8. The phases
// "unit", "functional" and "online", and each Node.js process that they start, write V8 coverage
// data. The report goes into .local_assets/coverage/: index.html and coverage-summary.json.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS_DIR: string = path.dirname(fileURLToPath(import.meta.url));
const PHASES: readonly string[] = ['static', 'unit', 'functional', 'online'];
const REPORTER: string = path.join(TESTS_DIR, 'reporter.ts');
const TOOL_DIR: string = path.dirname(TESTS_DIR);
const COVERAGE_DIR: string = path.join(TOOL_DIR, '.local_assets', 'coverage');
const COVERAGE_DATA_DIR: string = path.join(COVERAGE_DIR, 'v8');
// The static phase runs only the type checker and the lint: it runs no code of the tool.
const PHASES_WITHOUT_COVERAGE: readonly string[] = ['static'];

function testFiles(phase: string): string[] {
  const dir = path.join(TESTS_DIR, phase);
  return fs.readdirSync(dir).filter((name) => name.endsWith('.test.ts')).sort().map((name) => path.join(dir, name));
}

function runPhase(phase: string): boolean {
  const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', `--test-reporter=${REPORTER}`, ...testFiles(phase)], {
    stdio: 'inherit',
    env: { ...process.env, BROWSER_AUTOMATION_X_MCP_TEST_PHASE: phase, ...coverageEnv(phase) },
  });
  return result.status === 0;
}

function coverageEnv(phase: string): Record<string, string> {
  return PHASES_WITHOUT_COVERAGE.includes(phase) ? {} : { NODE_V8_COVERAGE: COVERAGE_DATA_DIR };
}

// Write the coverage report of the phases that ran. The options are in .c8rc.json.
function reportCoverage(): boolean {
  if (!fs.existsSync(COVERAGE_DATA_DIR)) return true;
  const c8 = path.join(TOOL_DIR, 'node_modules', 'c8', 'bin', 'c8.js');
  const result = spawnSync(process.execPath, [c8, 'report', '--temp-directory', COVERAGE_DATA_DIR, '--reports-dir', COVERAGE_DIR], { stdio: 'inherit', cwd: TOOL_DIR });
  if (result.status === 0) process.stdout.write(`Coverage report: ${path.join(COVERAGE_DIR, 'index.html')}\n`);
  return result.status === 0;
}

function main(args: readonly string[]): number {
  const unknown = args.filter((phase) => !PHASES.includes(phase));
  if (unknown.length) {
    process.stderr.write(`unknown test phase: ${unknown.join(', ')}. The phases are: ${PHASES.join(', ')}.\n`);
    return 2;
  }
  const phases = args.length ? PHASES.filter((phase) => args.includes(phase)) : PHASES;
  fs.rmSync(COVERAGE_DIR, { recursive: true, force: true });
  const failed = phases.filter((phase) => !runPhase(phase));
  const reported = reportCoverage();
  process.stdout.write(failed.length ? `\nFailed phases: ${failed.join(', ')}\n` : '\nAll phases passed.\n');
  if (!reported) process.stdout.write('The coverage report failed.\n');
  return failed.length || !reported ? 1 : 0;
}

process.exit(main(process.argv.slice(2)));
