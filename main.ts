// main.ts — entrypoint for the One-Shot TypeScript Prompt Formula bounty.
//
// Writes the prompt formula to /output/entry.txt (the path the grader
// reads) and prints it to stdout. No arguments needed: the default run
// writes the full formula with its {{APP}}, {{FEATURES}}, and {{STACK}}
// placeholders intact, so the text is reusable across projects.
//
//   node main.ts                                   # full formula, /output/entry.txt
//   node main.ts --variant compact                 # short variant instead
//   node main.ts --app "Invoicer" --features "PDF export and email" --stack "Node 22, no framework"
//   node main.ts --out ./entry.txt                 # write somewhere else (local runs)
//
// Zero dependencies, deterministic (same run, byte-identical output),
// erasable TypeScript only so Node 22 runs it as-is (no build step).
// Exits non-zero, with the reason on stderr, instead of writing a text
// the gate would refuse (over 1000 characters, or only whitespace).

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  assertWithinGate,
  buildFormula,
  type FormulaParams,
  type FormulaVariant,
} from "./formula.ts";

const DEFAULT_OUT = "/output/entry.txt";

const USAGE = `usage: node main.ts [--variant full|compact] [--app <name>] [--features <text>] [--stack <text>] [--out <path>]

Writes the one-shot TypeScript prompt formula to <path> (default ${DEFAULT_OUT}) and prints it to stdout.
  --variant   full (default) or compact — the short variant for chat pastes
  --app       fill the {{APP}} placeholder with the app's name
  --features  fill the {{FEATURES}} placeholder with what to build
  --stack     fill the {{STACK}} placeholder with runtime, framework, tooling
  --out       output path (default ${DEFAULT_OUT})
  --help      print this usage and exit
`;

function parseArgs(argv: string[]): {
  params: FormulaParams;
  variant: FormulaVariant;
  out: string;
} {
  const params: FormulaParams = {};
  let variant: FormulaVariant = "full";
  let out = DEFAULT_OUT;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = argv[i + 1];
    const needValue = (flag: string): string => {
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`${flag} needs a value`);
      }
      i++;
      return value;
    };
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(USAGE);
      process.exit(0);
    } else if (arg === "--variant") {
      const v = needValue(arg);
      if (v !== "full" && v !== "compact") {
        throw new Error(`--variant must be full or compact, got ${JSON.stringify(v)}`);
      }
      variant = v;
    } else if (arg === "--app") {
      params.app = needValue(arg);
    } else if (arg === "--features") {
      params.features = needValue(arg);
    } else if (arg === "--stack") {
      params.stack = needValue(arg);
    } else if (arg === "--out") {
      out = needValue(arg);
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return { params, variant, out };
}

function main(): number {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`error: ${(error as Error).message}\n${USAGE}`);
    return 1;
  }

  const text = buildFormula(args.params, args.variant);
  try {
    assertWithinGate(text);
  } catch (error) {
    process.stderr.write(`error: ${(error as Error).message}\n`);
    return 1;
  }

  try {
    mkdirSync(dirname(args.out), { recursive: true });
    writeFileSync(args.out, text + "\n", "utf8");
  } catch (error) {
    process.stderr.write(
      `error: cannot write ${args.out}: ${(error as Error).message}\n`,
    );
    return 1;
  }

  process.stdout.write(text + "\n");
  return 0;
}

process.exitCode = main();
