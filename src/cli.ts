#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { evaluateRouter } from "./eval.js";
import { routeIntent } from "./router.js";
import type { AztrEvalCase } from "./types.js";

const [, , command, ...args] = process.argv;

async function main(): Promise<void> {
  if (command === "route") {
    const prompt = args.join(" ");
    if (!prompt) throw new Error("Usage: aztr route <prompt>");
    console.log(JSON.stringify(routeIntent({ prompt }), null, 2));
    return;
  }

  if (command === "eval") {
    const file = args[0];
    if (!file) throw new Error("Usage: aztr eval <corpus.jsonl>");
    const text = await readFile(file, "utf8");
    const corpus = text
      .split(/\r?\n/u)
      .filter(Boolean)
      .map((line) => JSON.parse(line) as AztrEvalCase);
    console.log(JSON.stringify(evaluateRouter({ corpus }), null, 2));
    return;
  }

  console.log("Usage: aztr route <prompt> | aztr eval <corpus.jsonl>");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
