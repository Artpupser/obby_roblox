"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { collectFiles, countTokens, main } = require("./ai-stats.cjs");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "obby-stats-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [file, text] of Object.entries({
    "src/server/wallet.ts": "export const balance = 42;\n",
    "src/client/wallet.ts": "export function showWallet() { return 7; }\n",
    "src/shared/data.ts": "export interface Wallet { amount: number }\n",
    "src/out/gen.ts": "generated",
    "src/server/.private/file.ts": "private",
    "src/server/types.d.ts": "declare const a: number;",
    "src/backups/old.ts": "old",
    "node_modules/dependency.ts": "dependency",
    "include/generated.ts": "generated",
  })) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return root;
}

test("source metrics only collect authored TypeScript files and respect scope", (t) => {
  const root = fixture(t);
  assert.deepEqual(collectFiles(root).map((file) => file.path), [
    "src/client/wallet.ts", "src/server/wallet.ts", "src/shared/data.ts",
  ]);
  assert.deepEqual(collectFiles(root, "server").map((file) => file.path), ["src/server/wallet.ts"]);
});

test("source statistics count original text with paths and refresh after edits", (t) => {
  const root = fixture(t);
  const file = collectFiles(root, "server")[0];
  const expected = countTokens(`--- ${file.path} ---\n${file.text}\n`);
  assert.equal(main(["--scope", "server"], root),
    `Source files: 1\nSource lines: 1\nFull source tokens (o200k_base): ${expected}\n`);
  fs.appendFileSync(path.join(root, file.path), "export const extra = 1;\n");
  assert.match(main(["--scope", "server"], root), /Source lines: 2/);
});

test("empty scopes, invalid input and literal tokenizer special tokens", (t) => {
  const root = fixture(t);
  fs.rmSync(path.join(root, "src/client"), { recursive: true });
  assert.match(main(["--scope", "client"], root), /Source files: 0/);
  assert.throws(() => main(["--scope", "../"], root), /Scope must/);
  assert.throws(() => main(["--budget", "0"], root), /Usage/);
  assert.ok(countTokens("literal <|endoftext|>") > 0);
});
