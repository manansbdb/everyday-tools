// docs-check: extract mermaid blocks from *.md and render each with mermaid-cli.
// Fails (exit 1) on syntax errors or unclosed mermaid fences.
// Usage: node .github/docs-check/check-mermaid.mjs <root-dir> <path-to-mmdc>
import { readdirSync, statSync, readFileSync, mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.argv[2] || ".";
const mmdc = process.argv[3] || "mmdc";

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.md$/i.test(name)) out.push(p);
  }
  return out;
}

function extract(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let open = null;
  let buf = [];
  let startLine = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (open === null) {
      const m = line.match(/^(\s*)(`{3,}|~{3,})\s*\{?\s*\.?mermaid\b/i);
      if (m) {
        open = { indent: m[1].length, fence: m[2][0], len: m[2].length };
        buf = [];
        startLine = i + 1;
      }
    } else {
      const c = line.match(/^(\s*)(`{3,}|~{3,})\s*$/);
      if (c && c[2][0] === open.fence && c[2].length >= open.len) {
        blocks.push({ line: startLine, code: buf.join("\n") });
        open = null;
      } else {
        buf.push(line.slice(0, open.indent).trim() === "" ? line.slice(open.indent) : line);
      }
    }
  }
  if (open !== null) blocks.push({ line: startLine, code: buf.join("\n"), unclosed: true });
  return blocks;
}

const tmp = join(process.env.RUNNER_TEMP || "/tmp", "docs-check-mermaid");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

// Use the Chrome already installed on GitHub-hosted runners when available.
const puppeteer = { args: ["--no-sandbox", "--disable-setuid-sandbox"] };
const chrome = process.env.PUPPETEER_EXECUTABLE_PATH || "/usr/bin/google-chrome";
if (existsSync(chrome)) puppeteer.executablePath = chrome;
writeFileSync(join(tmp, "puppeteer.json"), JSON.stringify(puppeteer));

const files = walk(root).sort();
let total = 0;
let failed = 0;
for (const file of files) {
  const blocks = extract(readFileSync(file, "utf8"));
  blocks.forEach((b, idx) => {
    total++;
    const label = `${relative(root, file)}:${b.line} (block ${idx + 1})`;
    if (b.unclosed) {
      failed++;
      console.log(`::error file=${relative(root, file)},line=${b.line}::Unclosed mermaid fence`);
      return;
    }
    const src = join(tmp, `b${total}.mmd`);
    const out = join(tmp, `b${total}.svg`);
    writeFileSync(src, b.code + "\n");
    const r = spawnSync(mmdc, ["-i", src, "-o", out, "-p", join(tmp, "puppeteer.json"), "-q"], { encoding: "utf8" });
    if (r.status !== 0) {
      failed++;
      const err = ((r.stderr || "") + (r.stdout || "") + (r.error ? String(r.error) : "")).trim();
      console.log(`::error file=${relative(root, file)},line=${b.line}::Mermaid render failed`);
      console.log(`FAIL ${label}\n${err.split("\n").slice(0, 12).join("\n")}\n`);
    } else {
      console.log(`OK   ${label}`);
    }
  });
}
console.log(`Mermaid blocks: ${total}, failed: ${failed}, markdown files scanned: ${files.length}`);
if (total === 0) console.log("No mermaid blocks found; nothing to validate.");
process.exit(failed ? 1 : 0);
