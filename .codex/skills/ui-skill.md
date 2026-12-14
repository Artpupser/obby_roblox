---
name: ui-skill
description: Design, implement, review and visually test Roblox UI, HUDs, menus, responsive layouts and interface animations.
---

# UI workflow

- Inspect the existing UI framework, components, theme and state management. Reuse them; do not introduce a new library or hardcode a generic style.
- Match the game's art direction. Prioritize hierarchy, legibility, consistent spacing, contrast and clear interaction feedback.
- Support relevant screen sizes, safe areas, touch and gamepad navigation. Handle loading, empty, error and disabled states where applicable; keep animations interruptible and respect reduced-motion preferences when available.
- Implement source-owned UI in TypeScript using the existing stack. Use Studio MCP only for Studio-owned assets and visual/runtime verification. Keep gameplay authority on the server.
- Test representative viewport sizes and input paths. Inspect screenshots when available, fix visible defects, and report unverified devices or states.

References: [Roblox UI](https://create.roblox.com/docs/ui), [Roblox API](https://create.roblox.com/docs/reference/engine). Consult the installed UI library's documentation only when needed.
