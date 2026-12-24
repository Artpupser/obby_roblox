"use strict";

// Keep the repository's Codex hook optional for teammates without Graphify.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

function runHook(root, run = spawnSync) {
  if (!fs.existsSync(path.join(root, "graphify-out", "graph.json"))) return 0;
  const result = run("graphify", ["hook-check"], { cwd: root, stdio: "inherit", windowsHide: true });
  if (result.error && result.error.code === "ENOENT") return 0;
  if (result.error) {
    console.error("Graphify hook:", result.error.message);
    return 1;
  }
  // Preserve Graphify's actual hook exit status and protocol output.
  return result.status === null ? 1 : result.status;
}

if (require.main === module) process.exitCode = runHook(path.resolve(__dirname, ".."));

module.exports = { runHook };
