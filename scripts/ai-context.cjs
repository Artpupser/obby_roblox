"use strict";

// Development-only context tools. Never included in the roblox-ts build.
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const MiniSearch = require("minisearch");
const { encode } = require("gpt-tokenizer/encoding/o200k_base");

const ROOT = path.resolve(__dirname, "..");
const SCOPES = ["all", "client", "server", "shared"];
const WINDOW = 38;
const STRIDE = 30;
const countTokens = (text) => encode(text, { allowedSpecial: new Set(), disallowedSpecial: new Set() }).length;
const relative = (root, file) => path.relative(root, file).split(path.sep).join("/");

function tokenize(text) {
  // Match exact identifiers as well as their individual camelCase/PascalCase words.
  const identifiers = String(text).match(/[\p{L}\p{N}_]+/gu) || [];
  return identifiers.flatMap((word) => {
    const parts = word
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
      .split(/[ _]+/)
      .filter(Boolean);
    return [...new Set([word, ...parts].map((part) => part.toLowerCase()))];
  });
}

function collectFiles(root, scope = "all") {
  if (!SCOPES.includes(scope)) throw new Error("Invalid scope: " + scope);
  const src = path.join(root, "src");
  const start = scope === "all" ? src : path.join(src, scope);
  const files = [];
  if (!fs.existsSync(start)) return files;
  // Do not follow symlinks, including a symlinked scope/root source directory.
  if (!fs.lstatSync(src).isDirectory() || !fs.lstatSync(start).isDirectory()) return files;

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      if (entry.name.startsWith(".") || ["node_modules", "out", "include", "dist", "build"].includes(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile() && /\.(ts|tsx)$/i.test(entry.name) && !/\.d\.ts$/i.test(entry.name)) {
        const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
        const lines = text.split(/\r?\n/);
        if (lines.at(-1) === "") lines.pop();
        const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
        const symbols = [];
        const line = (position) => source.getLineAndCharacterOfPosition(position).line + 1;
        const add = (name, node, owner = "") => {
          if (!name) return;
          const startLine = line(node.getStart(source));
          const endLine = line(Math.max(node.getStart(source), node.getEnd() - 1));
          symbols.push({ name: owner ? owner + "." + name : name, start: startLine, end: endLine });
        };

        // TypeScript parser handles declarations without regex-parsing source code.
        for (const node of source.statements) {
          if (ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node)) {
            const name = node.name?.getText(source);
            add(name, node);
            for (const member of node.members) {
              add(member.name?.getText(source) || (ts.isConstructorDeclaration(member) ? "constructor" : ""), member, name);
            }
          } else if (ts.isFunctionDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isEnumDeclaration(node)) {
            add(node.name?.getText(source), node);
          } else if (ts.isVariableStatement(node)) {
            for (const declaration of node.declarationList.declarations) add(declaration.name.getText(source), declaration);
          }
        }
        files.push({ path: relative(root, file), text, lines, symbols });
      }
    }
  }

  walk(start);
  return files;
}

function indexFiles(files) {
  const snippets = [];
  for (const file of files) {
    for (let offset = 0; offset < file.lines.length; offset += STRIDE) {
      const start = offset + 1;
      const end = Math.min(file.lines.length, offset + WINDOW);
      const symbols = file.symbols
        .filter((symbol) => symbol.start <= end && symbol.end >= start)
        .map((symbol) => symbol.name);
      snippets.push({
        id: snippets.length,
        path: file.path,
        start,
        end,
        symbols: [...new Set(symbols)].join(" "),
        code: file.lines.slice(offset, end).join("\n"),
      });
      if (end === file.lines.length) break;
    }
  }
  const index = new MiniSearch({
    fields: ["path", "symbols", "code"],
    tokenize,
    searchOptions: { boost: { path: 2, symbols: 4, code: 1 }, prefix: true },
  });
  index.addAll(snippets);
  return { index, snippets };
}

function findMatches(files, query) {
  const { index, snippets } = indexFiles(files);
  // Prefer snippets matching every query word. Fall back to OR, then identifier parts.
  // Do not let generic camelCase fragments (e.g. "service") dominate exact symbols.
  const queryWords = (text) => (text.match(/[\p{L}\p{N}_]+/gu) || []).map((word) => word.toLowerCase());
  let matches = index.search(query, { tokenize: queryWords, combineWith: "AND" });
  if (!matches.length) matches = index.search(query, { tokenize: queryWords, combineWith: "OR" });
  if (!matches.length) matches = index.search(query);
  return matches.map((result) => snippets[result.id]);
}

function location(snippet) {
  return `${snippet.path}:${snippet.start}-${snippet.end}`;
}

function bounded(header, blocks, budget) {
  const more = "\nAdditional results omitted; refine the query/scope or increase --budget.\n";
  let output = header + "\n";
  let omitted = false;
  for (const block of blocks) {
    if (countTokens(output + block + more) <= budget) output += block;
    else omitted = true;
  }
  if (omitted) output += more;
  return output;
}

function renderMap(files, budget) {
  return bounded(
    "Source map (symbols and declaration lines):",
    files.map((file) => {
      const declarations = file.symbols.map((symbol) => symbol.name + ":" + symbol.start).join(", ");
      return `${file.path} (${file.lines.length} lines)\n  ${declarations || "(no named declarations)"}\n`;
    }),
    budget,
  );
}

function renderSearch(files, query, budget, limit) {
  const matches = findMatches(files, query);
  if (!matches.length) return "No matches. Try an English identifier, a filename, or rg.\n";
  const seen = new Set();
  const unique = matches.filter((match) => {
    if (seen.has(match.path)) return false;
    seen.add(match.path);
    return true;
  });
  return bounded(
    `Matching files (${Math.min(limit, unique.length)}/${unique.length}; best matching line range):`,
    unique.slice(0, limit).map((match) => `${location(match)}  ${match.symbols}\n`),
    budget,
  );
}

function renderContext(files, query, budget, limit) {
  const matches = findMatches(files, query);
  if (!matches.length) return "No matches. Try an English identifier, a filename, or rg.\n";
  const selected = [];
  for (const match of matches) {
    if (selected.some((other) => other.path === match.path && other.start <= match.end && other.end >= match.start)) continue;
    selected.push(match);
    if (selected.length >= limit) break;
  }
  return bounded(
    "Partial source context; inspect original files before editing.\nEncoding: o200k_base.",
    selected.map((match) => `\n--- ${location(match)} ---\n${match.code}\n`),
    budget,
  );
}

function fullSource(files) {
  return files.map((file) => `--- ${file.path} ---\n${file.text}\n`).join("\n");
}

function renderStats(files) {
  return `Source files: ${files.length}\nSource lines: ${files.reduce((sum, file) => sum + file.lines.length, 0)}\nFull source tokens (o200k_base): ${countTokens(fullSource(files))}\n`;
}

function renderBenchmark(files, queries, budget, limit) {
  const baseline = countTokens(fullSource(files));
  const rows = ["Query | all source tokens | context tokens | reduction"];
  for (const query of queries) {
    const context = renderContext(files, query, budget, limit);
    const used = countTokens(context);
    const reduction = baseline ? ((1 - used / baseline) * 100).toFixed(1) + "%" : "n/a";
    rows.push(`${query} | ${baseline} | ${used} | ${reduction}`);
  }
  rows.push("Only source/context text is measured, not total agent messages, tool overhead or reasoning.");
  return rows.join("\n") + "\n";
}

function parseArgs(args) {
  const command = args.shift() || "help";
  const options = { budget: command === "search" ? 800 : 1600, limit: 6, scope: "all" };
  const query = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--budget" || arg === "--limit" || arg === "--scope") {
      const value = args[++i];
      const key = arg.slice(2);
      if (value === undefined) throw new Error("Missing value for " + arg);
      if (key === "scope") {
        if (!SCOPES.includes(value)) throw new Error("Scope must be all, client, server or shared.");
        options.scope = value;
      } else {
        const n = Number(value);
        const min = key === "budget" ? 100 : 1;
        const max = key === "budget" ? 16000 : 50;
        if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${arg} must be an integer from ${min} to ${max}.`);
        options[key] = n;
      }
    } else if (arg.startsWith("--")) {
      throw new Error("Unknown option: " + arg);
    } else query.push(arg);
  }
  return { command, options, query: query.join(" ").trim() };
}

function main(args = process.argv.slice(2), root = ROOT) {
  const { command, options, query } = parseArgs([...args]);
  const { scope, budget, limit } = options;
  if (command === "help" || command === "--help") {
    return [
      "npm run ai:map -- [--scope all|client|server|shared] [--budget 1600]",
      'npm run ai:search -- "CurrencyService" [--scope server] [--limit 6] [--budget 800]',
      'npm run ai:context -- "CurrencyService save" [--budget 1600] [--limit 6]',
      "npm run ai:stats",
      "npm run ai:bench",
      "",
    ].join("\n");
  }
  const files = collectFiles(root, scope);
  switch (command) {
    case "map": return renderMap(files, budget);
    case "search":
      if (!query) throw new Error("Provide a search query.");
      return renderSearch(files, query, budget, limit);
    case "context":
      if (!query) throw new Error("Provide a context query.");
      return renderContext(files, query, budget, limit);
    case "stats": return renderStats(files);
    case "bench": return renderBenchmark(files, query ? [query] : ["CurrencyService save", "LeaderboardService readRanks", "FriendList invite"], budget, limit);
    default: throw new Error("Unknown command: " + command);
  }
}

if (require.main === module) {
  try {
    process.stdout.write(main());
  } catch (error) {
    console.error("AI context:", error.message);
    process.exitCode = 1;
  }
}

module.exports = { collectFiles, countTokens, findMatches, main, renderContext, renderMap, renderSearch, tokenize };
