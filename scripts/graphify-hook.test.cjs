"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { runHook } = require("./graphify-hook.cjs");

function fixture(t, withGraph) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "obby-graph-hook-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  if (withGraph) {
    fs.mkdirSync(path.join(root, "graphify-out"));
    fs.writeFileSync(path.join(root, "graphify-out", "graph.json"), "{}");
  }
  return root;
}

test("hook succeeds without a local graph and does not invoke Graphify", (t) => {
  assert.equal(runHook(fixture(t, false), () => assert.fail("unexpected invocation")), 0);
});

test("hook permits normal development if Graphify is not installed", (t) => {
  assert.equal(runHook(fixture(t, true), () => ({ error: { code: "ENOENT" } })), 0);
});

test("hook forwards to Graphify with inherited protocol streams and preserves status", (t) => {
  const root = fixture(t, true);
  assert.equal(runHook(root, (command, args, options) => {
    assert.equal(command, "graphify");
    assert.deepEqual(args, ["hook-check"]);
    assert.equal(options.cwd, root);
    assert.equal(options.stdio, "inherit");
    return { status: 2 };
  }), 2);
});
