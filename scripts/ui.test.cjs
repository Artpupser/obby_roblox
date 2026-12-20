"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");

// Run the project's pure UI helpers in Node. No fake Roblox runtime or
// network calls: these tests do not represent Studio playtesting.
function loadPure(name) {
	const code = fs.readFileSync(path.join(root, "src/client/ui", name + ".ts"), "utf8");
	const result = ts.transpileModule(code, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
	});
	const module = { exports: {} };
	new Function("module", "exports", result.outputText)(module, module.exports);
	return module.exports;
}
const { fitScale, friendLayout, hudScale, nextPageLimit } = loadPure("layout");
const { friendRowState, friendListStatus } = loadPure("friend-state");

test("profile and modal layout fit phone, landscape, tablet and desktop safe areas", () => {
	for (const [width, height] of [[320, 480], [568, 320], [1024, 768], [1920, 1080], [240, 160]]) {
		const profile = fitScale(width, height, 396, 250, 1.2);
		assert.ok(profile > 0 && profile <= 1.2);
		assert.ok(profile * 396 <= width - 24 + 1e-8);
		assert.ok(profile * 250 <= height - 24 + 1e-8);
		const friends = friendLayout(width, height);
		assert.ok(friends.scale > 0 && friends.scale <= 1);
		assert.ok(friends.height >= 300 && friends.height <= 490 + 1e-8);
		assert.ok(friends.scale * 408 <= width - 20 + 1e-8);
		assert.ok(friends.scale * friends.height <= height - 16 + 1e-8);
	}
});

test("HUD keeps its normal scale and fits even very small viewports", () => {
	assert.equal(hudScale(1280, 720), 1);
	for (const [width, height] of [[160, 100], [320, 480], [568, 320], [1920, 1080]]) {
		const scale = hudScale(width, height);
		assert.ok(scale > 0 && scale <= 1.5);
		assert.ok(scale * 188 <= width + 1e-8);
		assert.ok(scale * 164 <= height + 1e-8);
	}
});

test("friend pagination increases by 25 and never exceeds result count", () => {
	assert.equal(nextPageLimit(25, 100), 50);
	assert.equal(nextPageLimit(25, 38), 38);
	assert.equal(nextPageLimit(50, 50), 50);
});

test("friend list distinguishes loading, retry, pagination and empty search", () => {
	assert.equal(friendListStatus(true, false, 0, 0, 25), "Loading friends…");
	assert.match(friendListStatus(false, true, 0, 0, 25), /Retry/);
	assert.equal(friendListStatus(false, false, 70, 50, 25), "Show more");
	assert.equal(friendListStatus(false, false, 30, 0, 25), "No matching friends");
	assert.equal(friendListStatus(false, false, 0, 0, 25), "No friends to invite");
	assert.equal(friendListStatus(false, false, 12, 12, 25), "");
});

test("invitation status prevents duplicate or concurrent prompts", () => {
	assert.deepEqual(friendRowState(1, false, false, undefined), { status: "Invite", disabled: false });
	assert.deepEqual(friendRowState(1, true, false, undefined), { status: "In game", disabled: true });
	assert.deepEqual(friendRowState(1, false, true, undefined), { status: "Invited", disabled: true });
	assert.deepEqual(friendRowState(1, false, false, 1), { status: "Checking…", disabled: true });
	assert.deepEqual(friendRowState(2, false, false, 1), { status: "Invite", disabled: true });
});

test("React dependencies and transitive runtime scope are reproducibly mapped", () => {
	const pkg = require("../package.json");
	const lock = require("../package-lock.json");
	const project = require("../default.project.json");
	const modules = project.tree.ReplicatedStorage.rbxts_include.node_modules;
	assert.equal(modules["@rbxts-js"].$path, "node_modules/@rbxts-js");
	for (const name of ["@rbxts/react", "@rbxts/react-roblox", "@rbxts/janitor", "@rbxts/pretty-react-hooks"]) {
		assert.equal(pkg.dependencies[name], lock.packages["node_modules/" + name].version);
	}
	for (const name of ["@rbxts-js/react", "@rbxts-js/react-roblox"]) {
		const manifest = require(path.join(root, "node_modules", name, "default.project.json"));
		assert.ok(manifest.tree.$path);
		assert.ok(fs.existsSync(path.join(root, "node_modules", name, manifest.tree.$path)));
	}
});

test("the three Flamework controllers mount UI through the shared React root", () => {
	for (const name of ["currency", "profile", "leaderboard"]) {
		const source = fs.readFileSync(path.join(root, "src/client/controllers", name + "-controller.ts"), "utf8");
		assert.match(source, /mountUi\(/);
		assert.doesNotMatch(source, /ClearAllChildren\(/);
	}
	const friends = fs.readFileSync(path.join(root, "src/client/friend-list.ts"), "utf8");
	const ranking = fs.readFileSync(path.join(root, "src/client/ui/leaderboard.ts"), "utf8");
	assert.match(friends, /React\.memo/);
	assert.match(ranking, /React\.memo/);
	assert.doesNotMatch(friends + ranking, /ClearAllChildren\(/);
});
