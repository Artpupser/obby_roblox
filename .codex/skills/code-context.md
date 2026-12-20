---
name: code-context
description: Find relevant Roblox TypeScript declarations and source ranges, and limit context tokens before investigating or modifying unfamiliar code.
---

# Efficient code context

Use the repository's local tools when the relevant files are unknown or a task spans multiple systems.

1. Locate a system with `npm run --silent ai:search -- "English identifiers"`. Use `--scope client|server|shared` when known. A known exact file or symbol can be read directly instead.
2. Use `npm run --silent ai:map` for a compact source overview only when needed.
3. Preview ranked original source snippets with `npm run --silent ai:context -- "CurrencyService update" --scope server --budget 1200`. Keep the initial budget small; refine rather than requesting everything.
4. Read the indicated original files and relevant dependencies before editing. The preview is lexical, partial and not a substitute for correctness checks. If no match, use targeted text search or inspect the source directly.
5. Do not feed generated Luau, dependencies, lockfiles, huge logs, or unrelated documentation to the model. Read only the required part of such files when explicitly relevant.
6. Run the existing build and relevant checks; inspect concise errors rather than repeatedly pasting logs.

The tools run locally using the project dependencies. If unavailable, fall back to targeted source search; ask before installing dependencies. Use `npm run --silent ai:stats` or `npm run --silent ai:bench` to measure source-text context, not total conversation usage.
