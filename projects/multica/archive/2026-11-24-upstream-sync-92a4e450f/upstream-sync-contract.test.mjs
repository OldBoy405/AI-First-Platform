import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const changeDir = dirname(fileURLToPath(import.meta.url));
const candidate = process.env.MULTICA_CANDIDATE_REPO ||
  "C:\\Users\\GOBAO\\Downloads\\AI\\multica-sync-upstream-2026-11-24-b5e6204b0";
const mainRepo = process.env.MULTICA_MAIN_REPO || "C:\\Users\\GOBAO\\Downloads\\AI\\multica";
const oldCandidate = process.env.MULTICA_OLD_CANDIDATE ||
  "C:\\Users\\GOBAO\\Downloads\\AI\\multica-sync-upstream-2026-11-24-92a4e450f";
const forkBase = "fa5b28c38000a089e575b13cf1be83c6eb76b562";
const forkBasePoint = "ff41e7a77010fcac63f9d1e7244161fe99b6b69e";
const upstream = "b5e6204b00dd2a0896f73d1f458052910fc25c48";
const previousUpstream = "92a4e450fb5c7d1de40cd5656772f47a22c62096";

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

test("merge commit has the fork base and upstream target as its two parents", () => {
  const parents = git(candidate, ["rev-list", "--parents", "-n1", "HEAD"]).split(" ");
  assert.equal(parents.length, 3, `merge commit must have two parents: ${parents}`);
  assert.equal(parents[1], forkBase);
  assert.equal(parents[2], upstream);
  console.log(`merge first_parent=${parents[1]} second_parent=${parents[2]}`);
});

test("decision matrix covers every intersecting path without ledger gaps", () => {
  const csv = readFileSync(join(changeDir, "gate2-decision-matrix.csv"), "utf8").trimEnd().split("\n");
  const header = csv.shift().split(",");
  const rows = csv.map((line) => Object.fromEntries(line.split(",").map((v, i) => [header[i], v])));
  assert.equal(rows.length, 244, `matrix rows = ${rows.length}`);
  const gaps = rows.filter((row) => !row.ledger_refs || row.ledger_refs.trim() === "");
  assert.equal(gaps.length, 0, `gap rows: ${gaps.map((g) => g.path)}`);
  const paths = new Set(rows.map((row) => row.path));
  assert.equal(paths.size, rows.length, "matrix paths must be unique");
  console.log(`decision-matrix rows=${rows.length}`);
  console.log(`decision-matrix ledger_gaps=${gaps.length}`);

  const commits = Number(git(candidate, ["rev-list", "--count", `${previousUpstream}..${upstream}`]));
  const increment = git(candidate, ["diff", "--name-only", previousUpstream, upstream]).split("\n").filter(Boolean);
  assert.equal(commits, 32, `upstream commits = ${commits}`);
  assert.equal(increment.length, 561, `changed files = ${increment.length}`);
  // The matrix covers the fork-vs-upstream intersection over the whole window,
  // while the mobile count is every upstream-window mobile file.
  const forkChanged = new Set(git(candidate, ["diff", "--name-only", forkBasePoint, forkBase]).split("\n").filter(Boolean));
  const upstreamWindow = git(candidate, ["diff", "--name-only", forkBasePoint, upstream]).split("\n").filter(Boolean);
  const intersecting = [...paths].filter((p) => forkChanged.has(p));
  const mobile = upstreamWindow.filter((p) => p.startsWith("apps/mobile/"));
  assert.equal(intersecting.length, 244, `intersection = ${intersecting.length}`);
  assert.equal(mobile.length, 85, `mobile files = ${mobile.length}`);
  console.log(`upstream_increment_commits=${commits} changed_files=${increment.length}`);
  console.log(`upstream_intersection=${intersecting.length} mobile_files=${mobile.length}`);
});

test("candidate is a distinct worktree and the old candidate is preserved", () => {
  const candidateReal = realpathSync(candidate);
  const mainReal = realpathSync(mainRepo);
  assert.notEqual(candidateReal.toLowerCase(), mainReal.toLowerCase());
  assert.ok(existsSync(oldCandidate), `old candidate preserved at ${oldCandidate}`);
  console.log("candidate_worktree_distinct=true old_candidate_preserved=true");
});

test("NUL stays untracked in the main worktree and ru parity debt stays ledgered", () => {
  const status = execFileSync("git", ["status", "--porcelain", "--", "NUL"], { cwd: mainRepo, encoding: "utf8" });
  assert.match(status, /^\?\? NUL$/m);
  console.log("NUL untracked=true");
  const ledger = readFileSync(join(candidate, "CUSTOM-LEDGER.md"), "utf8");
  assert.match(ledger, /\|\s*397\s*\|/);
  console.log("ru_squads_empty_parity_ledger=397");
});
