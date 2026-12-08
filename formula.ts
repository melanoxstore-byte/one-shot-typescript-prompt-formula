// formula.ts — the one-shot TypeScript prompt formula.
//
// The formula is the entry: the text a developer pastes to an AI coding
// agent to ship a clean, zero-bug TypeScript app in a single pass. It is
// written to be judged as text, so every line has to earn its place:
//
//   1. Role — the agent is the senior engineer who will own the app in
//      production, so "good enough" is not an option.
//   2. Concrete constraints — strict typing with no escape hatches,
//      explicit error handling, tests, and a build + lint gate named as
//      non-negotiable. Each rule names the artifact or command it binds,
//      so compliance can be checked from the transcript alone.
//   3. Verification loop — the agent runs build, lint, and tests, and
//      must paste the exact commands and their output as proof before
//      calling the app shipped. A silent claim of "done" is not proof.
//   4. Reusability — {{APP}}, {{FEATURES}}, and {{STACK}} are parameters,
//      so the same text works for any project. A compact variant ships
//      beside it for short prompts and chat pastes.
//   5. Economy — 909 characters in the full formula, ASCII-only, no
//      filler, no persona padding, no hedged words.
//
// Craft rules applied (system-prompt-craft skill): bare imperatives,
// verb-first; specific actions over qualifier words; observable evidence;
// escape hatches named and forbidden ("never any, unsafe casts ...",
// "fix the code, never the test"); hard limits as flat prohibitions;
// positive framing except for true prohibitions.

export interface FormulaParams {
  /** Name of the app being built. Defaults to the {{APP}} placeholder. */
  app?: string;
  /** What to build, in one line. Defaults to the {{FEATURES}} placeholder. */
  features?: string;
  /** Runtime, framework, and tooling. Defaults to the {{STACK}} placeholder. */
  stack?: string;
}

/** The gate the competition seals: entry.txt must be 1–1000 characters. */
export const MAX_ENTRY_CHARS = 1000;

export const FULL_FORMULA = [
  "You are the senior TypeScript engineer who will own {{APP}} in production. Ship a clean, zero-bug build in one pass: {{FEATURES}}.",
  "",
  "1. Strict types, no escape hatches: strict mode on; never any, unsafe casts, @ts-ignore, @ts-expect-error, or non-null assertions. Type every function boundary: inputs, outputs, and errors.",
  "2. Every failure is explicit: no silent catch, no empty fallback, no TODO or placeholder. Return a typed Result, or throw a named error carrying context.",
  "3. Test behaviour, not implementation: happy path, every error branch, one edge case per feature. Then run build, lint, and tests.",
  "4. Non-negotiable gate: ship only when build, lint, and tests pass with zero errors and zero warnings. Fix the code, never the test. Then paste the exact commands and their output as proof.",
  "",
  "Parameters: {{APP}}, {{FEATURES}}, {{STACK}}. Where a stack default conflicts with a rule above, the rule wins.",
].join("\n");

export const COMPACT_FORMULA = [
  "You are the senior TypeScript engineer owning {{APP}} in production. Ship it in one pass: {{FEATURES}}.",
  "",
  "Strict types only: strict mode, never any, unsafe casts, @ts-ignore, or non-null assertions. Every failure is explicit: typed Result or named error, no silent catch, no TODO. Test the happy path, every error branch, and one edge case per feature; run build, lint, and tests. Ship only when all pass with zero errors and zero warnings; fix the code, never the test; paste the commands and their output as proof. Stack: {{STACK}}.",
].join("\n");

export type FormulaVariant = "full" | "compact";

export function buildFormula(
  params: FormulaParams = {},
  variant: FormulaVariant = "full",
): string {
  const template = variant === "compact" ? COMPACT_FORMULA : FULL_FORMULA;
  return template
    .replaceAll("{{APP}}", params.app ?? "{{APP}}")
    .replaceAll("{{FEATURES}}", params.features ?? "{{FEATURES}}")
    .replaceAll("{{STACK}}", params.stack ?? "{{STACK}}");
}

/** Fail fast instead of emitting an entry the gate would refuse. */
export function assertWithinGate(text: string): void {
  if (text.length < 1 || text.length > MAX_ENTRY_CHARS) {
    throw new Error(
      `formula is ${text.length} characters, must be 1-${MAX_ENTRY_CHARS}`,
    );
  }
  if (text.trim().length === 0) {
    throw new Error("formula must not be only whitespace");
  }
}
