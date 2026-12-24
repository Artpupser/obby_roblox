"use strict";

// Development-only source metrics. Graphify handles navigation and search.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("gpt-tokenizer/encoding/o200k_base");

const ROOT = path.resolve(__dirname, "..");
const SCOPES = ["all", "client", "server", "shared"];
const EXCLUDED = new Set(["node_modules", "out", "include", "dist", "build", "backups"]);
const countTokens = (text) => encode(text, { allowedSpecial: new Set(), disallowedSpecial: new Set() }).length;

function collectFiles(root, scope = "all") {
  if (!SCOPES.includes(scope)) throw new Error("Scope must be all, client, server or shared.");
  const src = path.join(root, "src");
  const start = scope === "all" ? src : path.join(src, scope);
  const files = [];
  if (!fs.existsSync(start) || !fs.lstatSync(src).isDirectory() || !fs.lstatSync(start).isDirectory()) return files;

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      if (entry.name.startsWith(".") || EXCLUDED.has(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile() && /\.(ts|tsx)$/i.test(entry.name) && !/\.d\.ts$/i.test(entry.name)) {
        const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
        const lines = text.split(/\r?\n/);
        if (lines.at(-1) === "") lines.pop();
        files.push({ path: path.relative(root, file).split(path.sep).join("/"), text, lines: lines.length });
      }
    }
  }

  walk(start);
  return files;
}

function main(args = process.argv.slice(2), root = ROOT) {
  let scope = "all";
  if (args.length === 2 && args[0] === "--scope") scope = args[1];
  else if (args.length) throw new Error("Usage: npm run ai:stats -- [--scope all|client|server|shared]");
  const files = collectFiles(root, scope);
  const source = files.map((file) => `--- ${file.path} ---\n${file.text}\n`).join("\n");
  return `Source files: ${files.length}\nSource lines: ${files.reduce((sum, file) => sum + file.lines, 0)}\nFull source tokens (o200k_base): ${countTokens(source)}\n`;
}

if (require.main === module) {
  try {
    process.stdout.write(main());
  } catch (error) {
    console.error("AI stats:", error.message);
    process.exitCode = 1;
  }
}

module.exports = { collectFiles, countTokens, main };
