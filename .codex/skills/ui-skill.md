---
name: ui-skill
description: Design, implement, review and visually test Roblox UI, HUDs, menus, responsive layouts and interface animations.
---

# UI workflow

- Use React for Roblox (`@rbxts/react`, `@rbxts/react-roblox`) for source-owned UI; reuse `src/client/ui/components.ts`, theme, layout utilities and `mountUi`. The current roblox-ts 2.3 compiler requires direct `React.createElement` calls (the exported `h` helper), not React JSX.
- Use `@rbxts/pretty-react-hooks` for event subscriptions, intervals and debounce; use Janitor for resources outside React effects.
- Prefer stable keys and memoized list rows, automatic canvas sizing, relevant attribute signals, and cancel/clean up asynchronous work. Avoid `ClearAllChildren` rendering loops and unnecessary per-frame work.
- Match the game's art direction. Prioritize hierarchy, legibility, consistent spacing, contrast and clear interaction feedback.
- Support relevant screen sizes, safe areas, touch and gamepad navigation. Handle loading, empty, error and disabled states where applicable; keep animations interruptible and respect reduced-motion preferences when available.
- Implement source-owned UI in TypeScript using the existing stack. Use Studio MCP only for Studio-owned assets and visual/runtime verification. Keep gameplay authority on the server.
- Run `npm run ui:test`, `npm run build` and test representative viewport sizes and input paths. Inspect screenshots when available, fix visible defects, and report unverified devices or states.

References: [Roblox UI](https://create.roblox.com/docs/ui), [Roblox API](https://create.roblox.com/docs/reference/engine). Consult the installed UI library's documentation only when needed.

React references: [React Lua](https://react-luau.dev/), [rbxts-react](https://github.com/littensy/rbxts-react), [pretty-react-hooks](https://github.com/littensy/pretty-react-hooks), [Janitor](https://howmanysmall.github.io/Janitor/).
