import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const ignored = new Set([".git", "node_modules", "dist"]);
const risky = [
  /C:\\Users\\/i,
  /sk-[A-Za-z0-9_-]{12,}/,
  /[A-Z]+-\d{2,}/,
  /@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else files.push(path);
  }
  return files;
}

const files = await walk(root);
const findings = [];
for (const file of files) {
  const text = await readFile(file, "utf8").catch(() => "");
  for (const pattern of risky) {
    if (pattern.test(text)) findings.push(`${file}: ${pattern}`);
  }
}

if (findings.length > 0) {
  console.error(findings.join("\n"));
  process.exit(1);
}

console.log("privacy scan passed");
