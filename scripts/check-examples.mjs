#!/usr/bin/env node
// Runs every ```mzs block of the docs through the real interpreter.
//
//   npm run check                    every page
//   npm run check -- docs/language   a folder or some files
//
// What a block promises, and is held to:
//   expr  # → value      a top-level line (no indentation): `inspect(expr)` must
//                        print exactly `value` ("abc" quoted, [1,2], nil…)
//   ```text right after  the block's whole stdout, line for line
//   <!-- error -->       before the block: it must fail; a ```text block right
//                        after holds a line the error output must contain
//   <!-- no-run -->      before the block: compiled only (network, servers…)
//   <!-- no-check -->    before the block: skipped (a fragment, a counter-example)
//
// Pages under docs/bots/ run with the stub modules of scripts/stub/ (bot, llm…)
// included and scripts/stub/vars.json as the host variables, the way a «Скрипт»
// block runs in the Router.
//
// The interpreter: $MZS, else ./.bin/mzs (npm run mzs:build), else `mzs`.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const stubDir = join(root, "scripts", "stub");
const MZS = process.env.MZS || (existsSync(join(root, ".bin", "mzs")) ? join(root, ".bin", "mzs") : "mzs");
const MARK = "\u0001";
const EXPECT = /^(\S.*?)\s+# → (.+)$/;

const stubs = existsSync(stubDir)
  ? readdirSync(stubDir).filter((f) => f.endsWith(".mzs")).map((f) => f.slice(0, -4))
  : [];
const varsFile = join(stubDir, "vars.json");

function mdFiles(p) {
  const st = statSync(p);
  if (st.isFile()) return p.endsWith(".md") ? [p] : [];
  return readdirSync(p)
    .filter((n) => !n.startsWith("."))
    .flatMap((n) => mdFiles(join(p, n)));
}

/** The fenced blocks of a page: lang, code, its first line, the marker before it, the fence after it. */
function blocks(text) {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^(\s*)(`{3,}|~{3,})\s*([\w-]*)(.*)$/);
    if (!open) continue;
    const [, indent, fence, lang] = open;
    const body = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      if (lines[j].trim().startsWith(fence) && lines[j].trim().replace(/[`~]/g, "") === "") break;
      body.push(indent && lines[j].startsWith(indent) ? lines[j].slice(indent.length) : lines[j]);
    }
    let k = i - 1;
    while (k >= 0 && lines[k].trim() === "") k--;
    const marker = k >= 0 ? (lines[k].match(/^<!--\s*(no-run|no-check|error)\s*-->$/)?.[1] ?? null) : null;
    out.push({ lang: lang.toLowerCase(), code: body.join("\n"), line: i + 1, end: j, marker });
    i = j;
  }
  // the fence right after a block (only blank lines between)
  for (let n = 0; n < out.length - 1; n++) {
    const gap = lines.slice(out[n].end + 1, out[n + 1].line - 1);
    if (gap.every((l) => l.trim() === "")) out[n].next = out[n + 1];
  }
  return out;
}

function prepare(code, bots) {
  const expects = [];
  let src = code
    .split("\n")
    .map((l) => {
      const m = l.match(EXPECT);
      if (!m) return l;
      const n = expects.length;
      expects.push({ expr: m[1], want: m[2].trim() });
      return `println("${MARK}${n} " + inspect((${m[1]})))`;
    })
    .join("\n");
  if (bots) {
    // the Router gives a script these without an include
    src = src.replace(new RegExp(`^include (${stubs.join("|")})\\s*$`, "gm"), "");
    const used = stubs.filter((s) => new RegExp(`\\b${s}\\.`).test(src));
    src = used.map((s) => `include ${s} from "${s}"`).join("\n") + (used.length ? "\n" : "") + src;
  }
  return { src, expects };
}

// docs/<lang>/bots/ may have its own visitor: scripts/stub/vars.<lang>.json
function varsFor(rel) {
  const lang = rel.match(/^docs\/([a-z]{2})\//)?.[1];
  const own = lang && join(stubDir, `vars.${lang}.json`);
  return own && existsSync(own) ? own : varsFile;
}

function run(src, { compileOnly, bots, vars = varsFile }) {
  const dir = mkdtempSync(join(tmpdir(), "mzs-doc-"));
  try {
    const file = join(dir, "example.mzs");
    writeFileSync(file, src);
    const args = compileOnly ? ["--check", file] : ["--time", "--rand", "7", "-t", "20s", "--no-print", file];
    if (bots && existsSync(vars) && !compileOnly) args.unshift("--vars-file", vars);
    const r = spawnSync(MZS, args, {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, MZSPATH: stubDir, NO_COLOR: "1" },
      timeout: 60_000,
    });
    if (r.error) throw r.error;
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const norm = (s) =>
  s
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .trim();

// the version the site shows must be the interpreter's
const shown = readFileSync(join(root, "docs", ".vitepress", "version.ts"), "utf8").match(/MZS_VERSION = "([^"]+)"/)?.[1];
const real = spawnSync(MZS, ["--version"], { encoding: "utf8" }).stdout?.trim().replace(/^mzs\s+/, "");
if (shown !== real) {
  console.log(`✗ docs/.vitepress/version.ts says ${shown}, the interpreter is ${real}`);
  process.exitCode = 1;
}

// the install links name the same version: mzs_X.Y.Z_… archives, /vX.Y.Z/ release paths
for (const page of ["docs/index.md", "docs/en/index.md"]) {
  const p = join(root, page);
  if (!existsSync(p)) continue;
  const stale = [...readFileSync(p, "utf8").matchAll(/mzs_(\d+\.\d+\.\d+)_|\/v(\d+\.\d+\.\d+)\//g)]
    .map((m) => m[1] || m[2])
    .filter((v) => v !== shown);
  if (stale.length) {
    console.log(`✗ ${page}: install links name ${[...new Set(stale)].join(", ")}, the site is ${shown}`);
    process.exitCode = 1;
  }
}

const targets = process.argv.slice(2);
const files = (targets.length ? targets : ["docs"]).flatMap((t) => mdFiles(resolve(root, t)));

let total = 0;
let failed = 0;
let skipped = 0;
for (const file of files.sort()) {
  const rel = relative(root, file);
  const bots = /^docs\/(?:[a-z]{2}\/)?bots\//.test(rel);
  for (const b of blocks(readFileSync(file, "utf8"))) {
    if (b.lang !== "mzs") continue;
    if (b.marker === "no-check") {
      skipped++;
      continue;
    }
    total++;
    const where = `${rel}:${b.line}`;
    const fail = (why) => {
      failed++;
      console.log(`\n✗ ${where}\n${why.replace(/^/gm, "    ")}`);
    };
    const { src, expects } = prepare(b.code, bots);
    const r = run(src, { compileOnly: b.marker === "no-run", bots, vars: varsFor(rel) });
    const output = r.stdout + r.stderr;

    if (b.marker === "error") {
      if (r.code === 0) fail("expected an error, but it ran fine");
      else if (b.next && (b.next.lang === "text" || b.next.lang === "txt")) {
        const want = norm(b.next.code).split("\n")[0];
        if (!output.includes(want)) fail(`the error should contain:\n  ${want}\ngot:\n${norm(output)}`);
      }
      continue;
    }
    if (r.code !== 0) {
      fail(norm(output) || `exit ${r.code}`);
      continue;
    }
    if (b.marker === "no-run") continue;

    const got = new Map();
    const plain = [];
    for (const l of r.stdout.split("\n")) {
      if (l.startsWith(MARK)) {
        const sp = l.indexOf(" ");
        got.set(Number(l.slice(1, sp)), l.slice(sp + 1));
      } else plain.push(l);
    }
    const bad = expects
      .map((e, n) => ({ ...e, have: got.get(n) }))
      .filter((e) => e.have !== e.want)
      .map((e) => `${e.expr}\n  want → ${e.want}\n  got  → ${e.have ?? "(not reached)"}`);
    if (bad.length) fail(bad.join("\n"));
    if (b.next && (b.next.lang === "text" || b.next.lang === "txt")) {
      const want = norm(b.next.code);
      const have = norm(plain.join("\n"));
      if (want !== have) fail(`the output should be:\n${want}\ngot:\n${have}`);
    }
  }
}

console.log(`\n${total - failed}/${total} examples pass${skipped ? `, ${skipped} skipped` : ""} (${MZS})`);
process.exit(failed || process.exitCode ? 1 : 0);
