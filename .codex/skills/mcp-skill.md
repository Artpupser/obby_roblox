---
name: mcp-skill
description: Inspect, modify and test Roblox Studio scenes, assets and runtime behavior through MCP.
---

# Studio workflow

1. Discover available MCP tools and confirm the target Studio instance and edit/play mode. Inspect only relevant objects.
2. Check repository sync mappings before editing. Modify source-controlled code and assets in the repository; use MCP for Studio-owned instances, inspection and testing. Never patch generated Luau. If ownership is unclear, resolve it before editing.
3. Apply scoped changes, verify resulting properties and hierarchy, and inspect partial results before retrying failed operations.
4. Build and sync repository changes using the existing workflow before playtesting. Use available playtest, output and screenshot tools; stop only sessions you started unless authorized. Do not assume runtime edits persist.
5. For animations, audio, lighting, VFX, maps and other Studio features, consult relevant Creator Hub documentation as needed. Verify asset IDs and permissions; do not publish assets without approval.
6. If a tool or connection is unavailable, report the limitation; do not invent tool calls or results.

References: [Roblox Creator Hub](https://create.roblox.com/docs), [Rojo](https://rojo.space/docs/).
