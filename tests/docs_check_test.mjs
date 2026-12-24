// The docs against the tree: links, paths and names that no longer lead anywhere, and private details in tracked text.
// (The API table has its own suite, docs_routes_test.) It reads files only.
//
// Run from the repo root:   node tests/docs_check_test.mjs      (needs git; without it it skips itself)
//
// Proves: relative links and anchors in the Markdown resolve; a backticked path under a top-level folder exists; a
// docs/*.md named anywhere, and a *.md named in backticks, exists; retired names stay in docs/history.md; the seed order
// in architecture.md is seed.sh's; no tracked text holds an email, private address or home path outside ALLOWED.
// Does NOT prove: that any statement is true; that a bare file name (`server.js`) exists; external links. The private
// scan runs after a push, so on this public repository it reports a leak and cannot prevent one.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

let passed = 0, failed = 0;
function check(name, cond, extra = "") { if (cond) passed++; else { failed++; console.log(`FAIL ${name}${extra ? " :: " + extra : ""}`); } }
const list = (a) => a.slice(0, 6).join("; ") + (a.length > 6 ? ` ... (${a.length})` : "");

// As release_diff_test: the container the other suites run in has no git, so CI runs this one on the runner (test.yml).
const git = spawnSync("git", ["ls-files", "-z"], { encoding: "utf8" });
if (git.status !== 0) {
  console.log("skipped: no git here (CI runs this suite on the runner, in its own step)");
  console.log("0 passed, 0 failed");
  process.exit(0);
}

const SELF = "tests/docs_check_test.mjs";
const HISTORY = "docs/history.md"; // describes things as they were: paths and retired names there are not checked

// Each list may only shrink: an entry nothing uses any more fails the suite.
const RETIRED = ["01-ARCHITECTURE", "workflows/build.yml", "Gitea"];
const PATH_GAPS = ["docs/architecture.md: partials/name.html"]; // a placeholder, not a file
const ALLOWED = [ // the site's own sender address, and made-up values the pages and suites use
  "orders@bloomy.quaintshomelabdomain.uk",
  "b@x.vn",
  "ban@email.com",
  "10.0.0.1",
];
const PRIVATE = [
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, // email
  /\b(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d+\.\d+\b/g, // private and tailnet IPv4
  /\/(?:home|Users)\/[a-z_][\w.-]*/g, // home path
  /[a-z0-9-]+\.ts\.net\b/g, // tailnet host
];

const tracked = git.stdout.split("\0").filter(Boolean);
const trackedSet = new Set(tracked);
const parents = (f) => f.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"));
// Build outputs and local files that .gitignore names one by one count as existing; its wildcard lines do not.
const ignored = new Set(fs.readFileSync(".gitignore", "utf8").split("\n").filter((l) => l && !/[#*]/.test(l)).map((l) => l.replace(/^\//, "")));
const dirs = new Set([...tracked, ...ignored].flatMap(parents)); // public/js/ holds only build outputs
const exists = (p) => trackedSet.has(p) || dirs.has(p.replace(/\/$/, "")) || ignored.has(p);

const text = new Map();
for (const f of tracked) {
  if (!fs.existsSync(f) || /(^|\/)package-lock\.json$/.test(f)) continue;
  const data = fs.readFileSync(f);
  if (!data.includes(0)) text.set(f, data.toString("utf8"));
}
const md = [...text.keys()].filter((f) => f.endsWith(".md"));
check("setup: the tracked files and the docs were found", text.size > 100 && md.length >= 10, `${text.size} text files, ${md.length} .md`);

// ---- links and anchors
const slug = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-"); // as GitHub does
const anchors = (f) => new Set([...text.get(f).replace(/^```[\s\S]*?^```/gm, "").matchAll(/^#{1,6}\s+(.*)$/gm)].map((m) => slug(m[1])));
check("setup: an anchor is worked out as GitHub does", slug(" Schema, seeds and runtime facts") === "schema-seeds-and-runtime-facts");
let links = 0;
const broken = [];
for (const f of md) for (const [, url] of text.get(f).matchAll(/\]\(([^)\s]+)\)/g)) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) continue; // http:, mailto:
  links++;
  const [p, anchor] = url.split("#");
  const target = p ? path.posix.normalize(path.posix.join(path.posix.dirname(f), p)) : f;
  if (!exists(target)) broken.push(`${f}: ${url}`);
  else if (anchor && text.has(target) && target.endsWith(".md") && !anchors(target).has(anchor)) broken.push(`${f}: no heading for ${url}`);
}
check("setup: relative links were found", links > 0);
check("every relative link and anchor resolves", broken.length === 0, list(broken));

// ---- backticked paths, in the docs that describe the present
let paths = 0;
const missing = [];
for (const f of md.filter((x) => x !== HISTORY)) for (const [, p] of text.get(f).matchAll(/`([\w.\-]+\/[\w.\-/]*)`/g)) {
  if (!dirs.has(p.split("/")[0])) continue; // a URL route, a path inside an image, shorthand
  paths++;
  if (!exists(p)) missing.push(`${f}: ${p}`);
}
check("setup: backticked paths were found", paths > 20, String(paths));
const newMissing = missing.filter((m) => !PATH_GAPS.includes(m));
check("every backticked path exists", newMissing.length === 0, list(newMissing));
const usedUp = PATH_GAPS.filter((g) => !missing.includes(g));
check("no known gap in PATH_GAPS has been fixed and left in the list", usedUp.length === 0, list(usedUp));

// ---- pointers into the docs, from code, tests and other docs
const mdNames = new Set([...md, ...ignored].filter((f) => f.endsWith(".md")).map((f) => path.posix.basename(f)));
let pointers = 0;
const dangling = [];
for (const [f, body] of text) {
  if (f === SELF || f === HISTORY) continue;
  for (const [p] of body.matchAll(/\bdocs\/[\w.-]+\.md\b/g)) { pointers++; if (!trackedSet.has(p)) dangling.push(`${f}: ${p}`); }
  if (f.endsWith(".md")) for (const [, name] of body.matchAll(/`([\w.-]+\.md)`/g)) { pointers++; if (!mdNames.has(name)) dangling.push(`${f}: ${name}`); }
}
check("setup: pointers into the docs were found", pointers > 10, String(pointers));
check("every pointer into the docs resolves", dangling.length === 0, list(dangling));

// ---- retired names
const retired = [];
for (const [f, body] of text) if (f !== SELF && f !== HISTORY) for (const name of RETIRED) if (body.includes(name) || f.includes(name)) retired.push(`${f}: ${name}`);
check("retired names appear only in docs/history.md", retired.length === 0, list(retired));

// ---- a list copied from code
const order = fs.readFileSync("seed.sh", "utf8").match(/^for f in ([^;]+); do$/m)?.[1].trim().split(/\s+/) ?? [];
const said = text.get("docs/architecture.md").match(/\*\*Seeds, in load order:\*\*(.*?\.sql`\**)\./)?.[1].match(/seed[\w-]*\.sql/g) ?? [];
check("setup: the seed order was read from seed.sh and architecture.md", order.length > 0 && said.length > 0);
check("architecture.md lists the seeds in seed.sh's order", said.join(" ") === order.join(" "), `docs: ${said.join(" ")}`);

// ---- private details
const found = new Set();
for (const [f, body] of text) if (f !== SELF) for (const re of PRIVATE) for (const [value] of body.matchAll(re)) {
  if (!/@(?:[\w-]+\.)*(?:example|example\.com)$/.test(value)) found.add(`${f}: ${value}`);
}
const value = (hit) => hit.slice(hit.indexOf(": ") + 2);
const leaks = [...found].filter((h) => !ALLOWED.includes(value(h)));
check("setup: the private scan matches something it is allowed to", found.size > 0);
check("no email, private address or home path outside ALLOWED", leaks.length === 0, list(leaks));
const unused = ALLOWED.filter((a) => ![...found].some((h) => value(h) === a));
check("no entry of ALLOWED has gone unused", unused.length === 0, list(unused));

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
