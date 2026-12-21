# Roblox Obby — Codex Instructions: Modular Procedural Generation (MVP)

**Status:** Agreed direction for the technical prototype; confirm dimensions and file locations against the repository.  
**Stack:** Roblox Studio, TypeScript (roblox-ts), Flamework, the existing synchronization workflow, and Studio MCP.  
**Working branch:** `feature/level-design` (verify the actual branch; do not switch branches automatically).

## 1. Goal

Implement a server-side Obby generator that assembles a playable route from models prepared by the level designer. The intended layout is a hybrid linear route in 3D, combining horizontal sections, ascending sections, and turns. Linear means a single sequence of segments, not exclusively straight-line movement.

Do not randomly generate individual platforms. The generator selects entire validated modules, places them using their connection points, and checks occupied space. Adding a new compatible module must not require changes to the placement algorithm.

**Start with Stage 1 (Proof of Concept) in Section 8 only. The remaining stages describe the intended compatible contract, not work to implement in a single request.**

## 2. Working with the Existing Project

Before making changes:

- Read the applicable `AGENTS.md`, `.codex/skills/flamework-skill.md`, `.codex/skills/mcp-skill.md`, `LEVEL_DESIGN.md` (if present), `package.json`, `tsconfig.json`, `default.project.json`, the server bootstrap, and relevant existing services.
- Check `git status`, the current branch, and the project structure. Do not delete or overwrite other contributors' changes. Do not commit or push without a separate request.
- Determine the existing build and synchronization workflow and whether the models are repository-owned source assets or Studio-owned assets.
- Confirm MCP availability and the target Studio instance and mode (Edit/Play). Do not fabricate results from unavailable tools.
- Existing project rules take precedence. If the proposed contract conflicts with an existing system, explain the conflict and agree on a solution before making substantial changes.

Do not edit compiled Luau or `out/`. Do not replace the existing character system, physics, UI, profile, currency, rewards, leaderboard, or networking systems. Do not publish the game or assets. Keep the diff minimal.

## 3. Module Contract

Each module is a separate `Model` template with a unique, stable identifier. Proposed hierarchy (adapt to repository conventions):

```text
Module_Straight (Model)
├── Geometry (Folder or Model)
│   ├── Platform_01
│   ├── Platform_02
│   └── Platform_03
├── Entry (position and orientation marker)
├── Exit (position and orientation marker)
└── Bounds (reserved volume marker)
```

- `Geometry` contains the actual obstacles and safe platforms. For the prototype, use only simple, static, anchored platforms with the Default theme.
- `Entry` is the incoming connection point: a position and orientation in the module's local coordinate system.
- `Exit` is the outgoing connection point: a position and orientation defining the next direction of travel.
- `Bounds` is a designer-defined bounding volume that includes the geometry, clearance for jumps, and free space for player movement. It is NOT a gameplay collider, obstacle, or visible part of the map.
- Markers must not obstruct movement or act as gameplay triggers. They may be displayed in debug mode but must be hidden during normal gameplay.
- Each module can be cloned in its entirety; its markers and Bounds move together with its geometry.
- The MVP supports one entry and one exit, with no branches. Markers use a consistent orientation convention for the direction of travel. An ascending module's exit is higher than its entry, but the player remains upright at the connections.
- Each module must be traversable on its own and at connections to compatible neighboring modules. Choose dimensions and jump distances based on the existing character physics. Do not assume arbitrary numbers are guaranteed to be safe.

### Connection Rules

Entry and exit markers are positioned at standardized points on the boundaries of the reserved volume. Align the new model's `Entry` with the previous model's `Exit` in both **position and orientation**. Rotation is allowed around the vertical axis without tilting the entire template or the character.

Standardize the width, surface height, and safe length of connection platforms. In the first version, neighboring modules each own their portion of the platform on their respective side of the boundary: the top surfaces are at the same height, and the edges meet without a gap or overlapping geometry. Do not place two identical platforms at the same location. Connections must not require jumps that are not part of the design.

When using CFrame, the alignment principle is as follows (pseudocode; adapt to the installed roblox-ts version):

```text
entryLocal = inverse(templatePivot) * templateEntryWorld
newPivot   = previousExitWorld * inverse(entryLocal)
clone.moveToPivot(newPivot)
```

Read positions and orientations from the model instead of duplicating them as hardcoded offsets in the generator.

## 4. Spatial Grid and Overlap Prevention

For the MVP, use a discrete three-dimensional grid along X/Y/Z with spacing defined in a centralized configuration. The specific cell dimensions have not been approved: choose them based on module dimensions, character height, and movement tests. Do not snap internal platforms to the grid; it constrains module placement, not the internal level design.

- Each module occupies one or more whole grid cells. `Bounds` must align with the grid after placement and an allowed rotation; connection markers must be compatible with the grid spacing. Start with a rectangular block of cells rather than introducing complex volume shapes.
- Only 0/90/180/270° rotations around the Y axis are allowed. The MVP excludes downward transitions, arbitrary tilts, and branching. Ascending modules provide elevation changes internally while keeping their connections horizontally oriented.
- During placement, calculate the occupied world-space cells from Bounds, accounting for rotation and translation. Establish half-open boundary intervals and/or a numerical tolerance so that adjacent volumes can touch along a shared boundary without producing false overlap detections.
- Maintain an occupancy map for each generated level. Check candidates against **all** previously accepted modules, not just the preceding module. Allow boundaries to touch, but never allow multiple modules to occupy the same cell. Verify that candidate Bounds are valid and that the geometry and required movement clearance do not extend beyond the permitted volume.
- Reserve space only after successful validation. A rejected candidate must leave no models, reserved cells, or connections in the world. Clear the associated reservations when deleting a level.
- If an existing level or lobby is nearby, designate a safe generation area or check that area separately. Do not modify existing maps.

Example: after two ascending modules, the route may continue horizontally at the new elevation. Placement above an earlier section is allowed **only if their reserved volumes, including player clearance, do not overlap**. Correct alignment alone does not establish that a route is playable.

## 5. Proposed Architecture

Use existing Flamework services and typed TypeScript modules; the server is authoritative for generation. Determine exact file and template storage locations after inspecting the project's Rojo mappings and architecture. Do not introduce unnecessary abstractions merely to match this proposed structure.

| Component | Responsibility |
| --- | --- |
| `LevelGeneratorService` | Create and delete the test level; manage its lifecycle. |
| `LevelGenerator` | Select the sequence, align modules, place modules, and validate occupied space. |
| `ModuleRegistry` | Retrieve and validate the template catalog and stable IDs; avoid hardcoding obstacle-specific mechanics. |
| `LevelConfig` | Module count, Seed, grid spacing, constraints, attempt limits, and debugging. |
| `ModuleTemplates` | Model templates stored according to the project's asset ownership rules. |

Proposed source structure:

```text
src/server/
├── services/
│   └── level-generator-service.ts
└── level-generation/
    ├── level-generator.ts
    ├── module-registry.ts
    ├── level-config.ts
    └── types.ts
```

This does not require creating all these files in Stage 1. The POC requires only minimal placement code and the module contract, without a complete registry, new infrastructure, or duplicated systems.

Place generated instances in a dedicated container model or folder (for example, `GeneratedLevel` in a designated Workspace area). Do not modify the original templates. Delete only the container created by this generator, not the entire Workspace or unrelated objects.

## 6. Full Technical MVP Algorithm

1. Read the configuration and validate the compatible template catalog. Sort the catalog consistently by ID before random selection.
2. Create the start platform and determine the first connection point; account for its occupied space.
3. Select a candidate from the compatible templates using a seeded deterministic random number generator (Seed).
4. Calculate the candidate's position and orientation by aligning its `Entry` with the current `Exit`.
5. Validate its bounds, connection, allowed rotation, and grid occupancy. If the candidate is invalid, try another without leaving unused instances or reservations.
6. Accept the module, reserve its cells, and make its `Exit` the new current connection point.
7. Repeat until the configured number of segments is reached. Avoid identical consecutive segments where possible, but do not enter an infinite loop if too few alternatives are available.
8. Attach the finish platform and validate its connection and volume using the same rules.
9. Display the completed level. If the limited number of attempts is exhausted, clean up the failed result and return a clear diagnostic error. A previously validated fallback route is acceptable for the gameplay MVP. Do not present a known incomplete map to the player as a successful result.

The same Seed, catalog, template versions, configuration, and generator version must produce the same segment IDs and transforms. The level must support deletion and regeneration without accumulating instances. Generation must not depend on an unspecified model iteration order.

## 7. Out of Scope for the First Technical MVP

- Biomes, seasonal themes, cosmetics, Battle Pass, bonuses, economy, and monetization.
- Moving platforms, timing-based obstacles, Easy/Medium/Hard difficulty tiers, a complete lobby, and user interfaces.
- Branches, loops, downward transitions, unrestricted rotation angles, endless generation, and complex pathfinding.
- Advanced checkpoint mechanics, rankings, and multiplayer runs.

Do not architecturally prevent these features, but do not implement them prematurely. Start with a single Default theme and simple Easy difficulty.

## 8. Implementation Stages

### Stage 1 — Current Codex Task: Minimal POC

Implement **this stage only** on the first run.

1. Create exactly two templates: `Module_Straight` (three simple platforms, entry and exit at the same elevation) and `Module_Up` (three simple ascending platforms, exit higher than entry).
2. Equip both templates with `Entry`, `Exit`, and `Bounds`. Use the agreed connection standard and dimensions compatible with the future grid. Do not create additional obstacle types.
3. Write minimal server-side code to place **two instances** in the fixed sequence `Straight → Up`, with correct marker alignment. Do not implement randomness, Seed, or a full occupancy grid in this stage. Manually verify that the interiors of the reserved volumes do not overlap.
4. Place the instances in a dedicated test container that supports safe deletion and regeneration. Do not modify the existing map, lobby, or shared spawn point unnecessarily. Use a designated test area and an existing compatible way of launching the test.
5. Run the existing build and applicable checks. Use Studio MCP, if available, to verify the hierarchy, connections, and elevation change. Run a Play test if possible and verify that an actual character can traverse both sections. If only visual inspection is available, mark traversability as unverified.
6. Stop. Briefly report the result, changed files, how to launch the test, what was verified, and any remaining limitations. Do not automatically proceed to later stages.

Stage 1 acceptance criteria: two templates; two correctly placed instances; aligned marker positions and orientations; a safe transition between segments with no overlapping geometry; a genuine elevation change in the ascending module; and regeneration that does not duplicate instances. Traversability is established by gameplay testing, not by successful compilation.

### Stage 2 — Extended Composition Test

Assemble `Straight → Up → Straight → Up`. Verify accumulated transforms and elevation changes, deletion and rebuilding of the level, template ownership, and transitions in both module-type orders (`Straight → Up`, `Up → Straight`).

### Stage 3 — Procedural Selection and Seed

Add the catalog, configurable segment count, deterministic selection, start, and finish. Verify that the same Seed reproduces the route and that different Seeds can produce different sequences. Do not assume different Seeds necessarily produce unique results.

### Stage 4 — Spatial Grid Validation

Implement the occupied-cell registry, overlap rejection, limited attempts, and cleanup of failed generation. Test an intentionally conflicting candidate and adjacent volumes with touching boundaries. No stale occupancy should remain after regeneration.

### Stage 5 — Full Hybrid Layout

Add one new template, `Module_Turn`, with a 90° turn. Verify route turns, connections, combinations of ascending and turning modules, overlap with an earlier segment, attempted generation of a dead-end sequence, bounded retries, and error handling. Do not expand the module library until this stage is validated.

### Stage 6 — Technical MVP Acceptance Testing

Run a series of tests (for example, 10–20 different Seeds; confirm the exact number), including both short and longer levels. Successful levels have a start, finish, the configured segment count, and no overlapping volumes. Failed attempts are bounded and cleaned up. Play through representative levels in Studio, checking transitions, obstacles, and sufficient headroom. Record limitations and test results.

## 9. Level Designer Workflow

Create a new template in Studio according to the contract, set `Entry` and `Exit`, define `Bounds`, test jumps, and register the file or model using the project's established workflow. Connections and dimensions are part of the contract. A new compatible template must be usable by the generator without adding special logic for its ID. Later, difficulty, biomes, and selection weights can become catalog parameters, while visual styling remains separate from physical geometry.

## 10. Final Codex Report

After completing only the stage requested by the user, report:

- Changed source files and Studio objects, including where templates are stored.
- How to launch, delete, and regenerate the test map.
- Results of actual build, lint, runtime, and MCP inspection checks, explicitly identifying anything not verified.
- Observed issues, selected provisional dimensions or parameters, deviations from the contract, and the next small step.

Do not claim that everything works if the checks were not run. Do not proceed to the next stage without a user request.
