// tests/formula.test.ts — verify the entry the way the grader will.
//
// Run: npm test   (node --test tests/)
// Every assertion is on raw bytes: the grader reads /output/entry.txt as
// bytes, so a test looser than the gate would lie. The suite also mutates
// the program's inputs (variants, parameters, over-long values) and checks
// each edge behaves as specified.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL("..", import.meta.url));
const MAIN = join(HERE, "main.ts");

function run(args: string[], cwd = HERE) {
  const out = join(mkdtempSync(join(tmpdir(), "formula-test-")), "entry.txt");
  const result = spawnSync(process.execPath, [MAIN, "--out", out, ...args], {
    cwd,
    encoding: "utf8",
  });
  return { result, out };
}

function readEntry(out: string): string {
  return readFileSync(out, "utf8");
}

/** Every phrase the judge's brief names must be in the judged text. */
const REQUIRED_PHRASES = [
  "Strict types",
  "never any",
  "unsafe casts",
  "@ts-ignore",
  "@ts-expect-error",
  "non-null assertions",
  "typed Result",
  "named error",
  "Test behaviour",
  "build, lint, and tests",
  "Non-negotiable gate",
  "zero errors and zero warnings",
  "never the test",
  "exact commands and their output as proof",
  "{{APP}}",
  "{{FEATURES}}",
  "{{STACK}}",
];

test("default run: exit 0, empty stderr, entry.txt is the gate-valid formula", () => {
  const { result, out } = run([]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.ok(existsSync(out), "entry.txt must be written");
  const text = readEntry(out);
  assert.equal(result.stdout, text, "stdout must equal the file, byte for byte");
  assert.ok(text.endsWith("\n") && !text.endsWith("\n\n"), "one trailing newline");
  const body = text.slice(0, -1);
  assert.ok(body.length >= 1 && body.length <= 1000, `formula is ${body.length} chars, gate is 1-1000`);
  assert.ok(body.trim().length > 0, "formula must not be only whitespace");
  assert.ok(/^[\x00-\x7F]*$/.test(body), "formula must be ASCII-only");
  for (const phrase of REQUIRED_PHRASES) {
    assert.ok(body.includes(phrase), `formula must contain ${JSON.stringify(phrase)}`);
  }
});

test("determinism: two runs are byte-identical", () => {
  const first = run([]);
  const second = run([]);
  assert.equal(first.result.status, 0, first.result.stderr);
  assert.equal(second.result.status, 0, second.result.stderr);
  assert.equal(readEntry(first.out), readEntry(second.out));
  assert.equal(first.result.stdout, second.result.stdout);
});

test("compact variant: valid, shorter than full, keeps the load-bearing rules", () => {
  const { result, out } = run(["--variant", "compact"]);
  assert.equal(result.status, 0, result.stderr);
  const body = readEntry(out).slice(0, -1);
  assert.ok(body.length >= 1 && body.length <= 1000);
  assert.ok(body.length < readEntry(run([]).out).length - 1, "compact must be shorter than full");
  for (const phrase of ["Strict types", "typed Result", "build, lint, and tests", "zero errors and zero warnings", "never the test", "{{APP}}", "{{STACK}}"]) {
    assert.ok(body.includes(phrase), `compact must contain ${JSON.stringify(phrase)}`);
  }
});

test("parameters fill the placeholders; none remain", () => {
  const { result, out } = run([
    "--app", "Invoicer",
    "--features", "PDF export and email",
    "--stack", "Node 22, no framework",
  ]);
  assert.equal(result.status, 0, result.stderr);
  const body = readEntry(out);
  assert.ok(body.includes("Invoicer"));
  assert.ok(body.includes("PDF export and email"));
  assert.ok(body.includes("Node 22, no framework"));
  assert.ok(!body.includes("{{"), "no placeholder may survive substitution");
});

test("over-long parameters are refused, not silently truncated", () => {
  const { result, out } = run(["--features", "x".repeat(2000)]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /1000/);
  assert.ok(!existsSync(out), "no entry file may be written on refusal");
});

test("unknown flag and bad variant are refused with usage on stderr", () => {
  for (const args of [["--bogus"], ["--variant", "tiny"], ["--app"]]) {
    const { result } = run(args);
    assert.notEqual(result.status, 0, JSON.stringify(args));
    assert.match(result.stderr, /usage:/);
  }
});

test("--help exits 0 and prints usage", () => {
  const { result } = run(["--help"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /usage: node main\.ts/);
});

test("runs from another working directory (the grader's sandbox is not this repo)", () => {
  const { result, out } = run([], tmpdir());
  assert.equal(result.status, 0, result.stderr);
  assert.ok(readEntry(out).includes("Strict types"));
});
