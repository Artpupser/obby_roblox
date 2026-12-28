const { spawnSync } = require("node:child_process");

const check = spawnSync("rtk", ["--version"], {
    stdio: "ignore"
});

if (check.status !== 0) {
    console.log("Installing RTK...");

    let result;

    if (process.platform === "win32") {
        result = spawnSync("winget", [
            "install", "--id", "rtk-ai.rtk", "--exact"
        ], { stdio: "inherit" });
    } else {
        result = spawnSync("brew", [
            "install", "rtk"
        ], { stdio: "inherit" });
    }

    if (result.status !== 0) {
        console.error("RTK installation failed.");
        process.exit(1);
    }
}

const setup = spawnSync("rtk", [
    "init", "-g", "--codex"
], { stdio: "inherit" });

if (setup.status !== 0) {
    console.error("Restart your terminal and run setup again.");
    process.exit(1);
}

console.log("RTK setup completed.");