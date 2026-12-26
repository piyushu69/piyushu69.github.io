// Run with node --test test.js. No network requests or packages are required.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = (name) => fs.readFileSync(__dirname + "/" + name, "utf8");
const { trace, queries, points } = vm.runInNewContext(
  read("data.js") + "\nresults",
);
test("one accepted decision in 32 distinct attempts", () => {
  assert.equal(new Set(trace.map((row) => row[0])).size, 32);
  assert.equal(trace.filter((row) => row[2]).length, 1);
});
test("published retrieval results at the original cutoff", () => {
  assert.equal(queries.length, 13);
  assert.equal(
    queries.filter(([, expected, baseline]) => baseline === expected).length,
    8,
  );
  assert.equal(
    queries.filter(
      ([, expected, , label, score]) =>
        (score >= 0.25 ? label : null) === expected,
    ).length,
    11,
  );
});
test("the Iris plot includes both classification errors", () => {
  assert.equal(points.length, 30);
  assert.equal(
    points.filter(([, , actual, predicted]) => actual !== predicted).length,
    2,
  );
});
test("section links have a target", () => {
  const html = read("index.html");
  for (const [, name] of html.matchAll(/href="#([^"]+)"/g))
    assert.ok(html.includes('id="' + name + '"'), name);
});
test("professional context and public examples", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('id="experience"') < html.indexOf('id="work"'));
  assert.match(html, /Nirvana Solutions · Completed project/);
  assert.match(html, /96a988225/);
  assert.doesNotMatch(html, /gmail\.com|96e988225/);
  for (const flow of ["trade", "positions", "fix", "career"])
    assert.ok(html.includes('data-flow="' + flow + '"'));
});
test("all project walkthroughs have four steps and an illustration", () => {
  const html = read("index.html");
  const flows = Array.from(html.matchAll(/data-flow="(\w+)"/g), (m) => m[1]);
  const { stories, illustrations } = vm.runInNewContext(
    read("main.js")
      .split("const stories =")[1]
      .split("for (const el of document.querySelectorAll")[0]
      .replace(/^/, "const stories =") + "\n;({stories,illustrations})",
  );
  assert.equal(new Set(flows).size, 12);
  for (const k of [...flows, "order"]) {
    assert.equal(stories[k][1].length, 4);
    assert.equal(illustrations[k].length, 4);
  }
  assert.match(html, /50\+<\/strong>MCP tools/);
  for (const name of ["TELUS Digital", "DataAnnotation"])
    assert.ok(html.includes("Paid project · " + name));
});
