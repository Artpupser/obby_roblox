"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { collectFiles, countTokens, main } = require("./ai-context.cjs");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "obby-ai-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = {
    "src/server/wallet.ts": [
      'import { Service } from "@flamework/core";',
      "@Service()",
      "export class WalletService {",
      "  saveWallet() {",
      "    return 42;",
      "  }",
      "}",
    ].join("\n"),
    "src/client/wallet.ts": "export function showWallet() { return 7; }\n",
    "src/shared/data.ts": "export interface Wallet { amount: number }\n",
    "src/out/generated.ts": "export const InternalMarker = 1;",
    "src/server/node_modules/fake.ts": "export const DependencyMarker = 1;",
    "src/server/.private/secret.ts": "export const SecretMarker = 1;",
    "node_modules/dependency.ts": "export const ExternalMarker = 1;",
    "include/generated.ts": "export const GeneratedMarker = 1;",
    "src/server/types.d.ts": "declare const DeclarationMarker: number;",
  };
  for (const [file, text] of Object.entries(files)) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return root;
}

test("source discovery excludes dependencies, generated directories, declarations and hidden paths", (t) => {
  const root = fixture(t);
  assert.deepEqual(collectFiles(root).map((file) => file.path), [
    "src/client/wallet.ts", "src/server/wallet.ts", "src/shared/data.ts",
  ]);
  assert.deepEqual(collectFiles(root, "server").map((file) => file.path), ["src/server/wallet.ts"]);
});

test("source map extracts named TypeScript declarations and exact line numbers", (t) => {
  const root = fixture(t);
  const output = main(["map"], root);
  assert.match(output, /WalletService:2/);
  assert.match(output, /WalletService\.saveWallet:4/);
  assert.match(output, /Wallet\.amount:1/);
  assert.doesNotMatch(output, /Marker/);
});

test("symbol search ranks targeted code and returns verified source ranges", (t) => {
  const root = fixture(t);
  const output = main(["search", "WalletService", "saveWallet"], root);
  assert.match(output.split("\n")[1], /^src\/server\/wallet\.ts:1-7/);
  const context = main(["context", "WalletService saveWallet"], root);
  assert.match(context, /--- src\/server\/wallet\.ts:1-7 ---/);
  assert.match(context, /return 42;/);
  assert.doesNotMatch(context, /showWallet|SecretMarker/);
});

test("context, search and map stay within the requested token budget", (t) => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, "src/server/large.ts"), Array.from({ length: 250 }, (_, i) =>
    `const walletValue${i} = "wallet ${i}";`).join("\n"));
  for (const budget of [100, 200, 500, 1600]) {
    for (const args of [["map"], ["search", "wallet"], ["context", "wallet"]]) {
      const result = main([...args, "--budget", String(budget)], root);
      assert.ok(countTokens(result) <= budget, `${args[0]} exceeded ${budget}`);
    }
  }
});

test("no matches and invalid options are handled explicitly", (t) => {
  const root = fixture(t);
  assert.match(main(["search", "NonexistentZebra"], root), /No matches/);
  assert.throws(() => main(["context"], root), /Provide a context query/);
  assert.throws(() => main(["map", "--scope", "../"], root), /Scope must/);
  assert.throws(() => main(["map", "--budget", "0"], root), /must be an integer/);
});

test("source changes are visible immediately and tokenizer accepts literal special token text", (t) => {
  const root = fixture(t);
  assert.match(main(["search", "newSymbol"], root), /No matches/);
  fs.appendFileSync(path.join(root, "src/shared/data.ts"), "\nexport const newSymbol = 42;\n");
  assert.match(main(["search", "newSymbol"], root), /src\/shared\/data.ts/);
  assert.ok(countTokens("literal <|endoftext|>") > 0);
});

test("real repository smoke test finds currency, leaderboard and friend-list implementations", () => {
  const examples = [
    ["CurrencyService save", "src/server/services/currency-service.ts", "this.update"],
    ["LeaderboardService readRanks", "src/server/services/leaderboard-service.ts", "readRanks"],
    ["FriendList invite", "src/client/friend-list.ts", "invite"],
  ];
  for (const [query, file, symbol] of examples) {
    const output = main(["context", query], path.resolve(__dirname, ".."));
    assert.ok(output.includes(file), query);
    assert.ok(output.includes(symbol), query);
    assert.ok(countTokens(output) <= 1600, query);
  }
});
