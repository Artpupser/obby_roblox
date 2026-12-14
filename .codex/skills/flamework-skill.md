---
name: flamework-skill
description: Implement, review, debug and test Roblox gameplay and systems in TypeScript using roblox-ts and Flamework, including networking, persistence and character systems.
---

# TypeScript / Flamework workflow

1. Inspect package.json, lockfile, tsconfig, project mappings, bootstrap and existing modules. Follow installed versions and repository conventions; do not assume a particular directory layout or UI library.
2. Use existing Flamework services, controllers, components, dependency injection and lifecycle hooks where appropriate. Keep types explicit at boundaries; avoid unnecessary abstractions and unsafe casts.
3. Keep authoritative gameplay and persistence on the server. Validate remote payloads, permissions, state and rate limits at runtime. TypeScript types alone are not runtime validation. Reuse existing networking and data libraries; preserve schemas and handle failures safely.
4. Implement character, animation, physics, audio, VFX and other gameplay systems through typed Roblox APIs. Consult official API docs for unfamiliar behavior; clean up connections, tasks and per-player resources.
5. Run the repository's existing build, type/lint and test commands as applicable. Fix regressions, sync via the configured workflow, and use Studio MCP for runtime verification. Never edit compiler output or claim a build proves runtime correctness.

References (open only relevant pages):
- [Flamework](https://flamework.fireboltofdeath.dev/)
- [roblox-ts](https://roblox-ts.com/docs/)
- [Roblox Creator Hub](https://create.roblox.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)
