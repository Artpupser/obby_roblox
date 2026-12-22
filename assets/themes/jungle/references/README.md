# Jungle References

Store mood boards, palette studies, and reference images for the Jungle visual theme here. These are planning materials and are not mapped by Rojo. Keep general obstacle design references in `../../../../references/obstacles/`.

Use lowercase, descriptive names with hyphens and a two-digit variant suffix, such as `jungle-forest-canopy-01.jpg`. Keep the original file extension and record the source URL and usage rights in a matching `.txt` file when available.


## Sky Jungle — Art Direction

This README defines the visual contract for the Jungle theme. Use it alongside the
repository's `AGENTS.md`, `LEVEL_DESIGN.md`, existing module templates, and level
generation code. Project-wide engineering rules and the current gameplay contract
take precedence over visual references.

### 1. Theme and reference images

Sky Jungle is a bright, stylized tropical world suspended above the clouds. Players
follow a readable parkour route across floating stone platforms, wooden bridges,
and lush islands, from a safe starting island through checkpoint locations to an
ancient temple at the finish. Distant floating cliffs, waterfalls, trees, and clouds
make the route feel like part of a larger world.

Use these images as the official visual references for Sky Jungle:

- [Asset reference](<Небесные джунгли_ референс игровых ассетов-2.png>) defines
  the silhouettes and materials for stonework, foliage, bridges, and waterfalls.
- [Environment reference](<Небесные джунгли_ референс общего вида .png>) defines
  the atmosphere, composition, and relative scale of the islands.
- [Island parkour reference](<Небесные джунгли_ паркур по островам-1.png>) shows
  how stone landings stand out from surrounding vegetation and scenery.

Use the images to guide appearance. Use the existing module and recipe contracts
for placement, elevations, and jump distances.

### 2. Color palette

Use this palette as the starting point for Roblox Color3 values. Small tonal
variations are encouraged; do not make every object the same shade.

| Role | Hex | RGB | Application |
| --- | --- | --- | --- |
| Rock | #53665A | 83, 102, 90 | Dark gray-green floating cliff masses and rock bases |
| Weathered stone | #B8AF91 | 184, 175, 145 | Warm, light, readable walking surfaces and temple masonry |
| Foliage | #397A37 | 57, 122, 55 | Tree canopies, bushes, and darker leaves |
| Moss | #8DBD46 | 141, 189, 70 | Grass caps, fresh leaves, moss growing over edges |
| Wood | #98643D | 152, 100, 61 | Bridge planks, logs, trunks, and supports |
| Water | #52C9D8 | 82, 201, 216 | Waterfalls and blue-green water accents |
| Sky | #A3D9F5 | 163, 217, 245 | Bright blue atmosphere and distant haze |

Darken rock undersides and use lighter stone caps for clear contrast. Add warmer
wood tones and darker greens for depth. Keep foliage rich but natural; avoid neon
colors, uniformly gray platforms, photorealistic textures, and overly dark lighting.

### 3. Shape language and asset standards

- **Floating islands:** irregular, chunky, angular rock silhouettes with layered
  cliff faces, a wide upper surface, and a tapered rocky underside. Add a grass or
  moss cap and a few irregular hanging vines. Avoid simple flat rectangular slabs
  with no visible rock foundation.
- **Stone platforms:** warm weathered stone caps, chunky masonry, subtle chips and
  seams, dark rock beneath, and moss mostly around the sides and edges. Keep the
  actual takeoff and landing surfaces flat and visually unmistakable.
- **Wooden bridges and logs:** individual warm-toned planks, thick timber supports,
  rope accents, and bark-like details where appropriate. Decorative ropes and
  supports must not introduce unintended playable surfaces.
- **Tropical trees:** thick, angular brown trunks; broad faceted leaves in layered,
  full canopies; two or three harmonious greens. Use several reusable variations
  rather than identical trees everywhere.
- **Small vegetation:** grouped ferns, broad-leaf plants, bushes, vines, and
  moss-covered rocks. Concentrate them near island edges and around ruins, leaving
  the playable route and camera sightlines clear.
- **Ancient ruins:** large weathered stone blocks, stepped silhouettes, pillars,
  simple carved geometric accents, and moss at joints. Keep the style consistent
  across checkpoint monuments and the finish temple.
- **Waterfalls:** clear turquoise ribbons flowing from scenic cliffs, with subtle
  pale foam or mist. Favor simple geometry and economical effects over dense
  particles or expensive transparency layers.

Use stylized low-poly geometry with broad readable shapes and restrained detail.
Native Roblox materials such as Slate, Rock, Grass, Wood, WoodPlanks, and LeafyGrass
are acceptable starting points. Use original or authorized custom textures only
when needed. Do not fetch or publish unverified external assets.

### 4. Island hierarchy and level composition

| Island type | Visual purpose | Gameplay purpose |
| --- | --- | --- |
| Start | Larger welcoming island with trees and ruin fragments | Safe spawn and clear first direction |
| Gameplay | Smaller moss-covered floating rocks and stone platforms | Existing jump, balance, turn, and climb segments |
| Checkpoint | Larger island with a distinctive stone arch or monument | Safe resting area; use the existing checkpoint contract if available |
| Scenic | Irregular floating cliffs, trees, waterfalls, and vines | Background only, never a playable shortcut |
| Finish | Larger island with a recognizable ancient temple | Clear destination and existing finish trigger |

The intended first themed level is `Beginner_01`. Preserve its existing route and
difficulty. The level may look richer, but a visual redesign must not change its
jump distances, elevations, sequence, or mechanics without a separate task.

Keep the next landing surface obvious from the current platform. Use foliage and
ruins to frame the route rather than hide it. Place scenic islands at different
heights and distances, far enough away to avoid confusion or apparent alternate
routes. Waterfalls and clouds should frame the level without obscuring jumps.
Use bright warm daylight, soft shadows, a blue sky, and subtle atmospheric haze.
Keep the finish landmark visible when the actual generated layout permits it.

### 5. Gameplay and procedural compatibility (mandatory)

Separate visual appearance from gameplay geometry: the current generator controls
route placement, while the Jungle theme controls appearance.

- Inspect the real template hierarchy and reuse the existing Jungle assets first.
  Preserve original templates and make themed copies or apply visual variants
  through the project's established asset workflow.
- Preserve each module's stable identity, pivot, `Entry`, `Exit`, `Bounds`,
  collisions, walkable surface dimensions/elevations, and entry-to-exit transform.
- Preserve the current grid contract, including the reported four-stud grid if
  confirmed in the repository. Verify all supported rotations.
- Keep module-local visual geometry within validated bounds and out of player
  clearance. If an island underside or tree needs additional reserved space,
  report the conflict before changing module bounds or occupancy logic.
- Put decorative parts in the established `Decor` container where appropriate.
  Anchor static decorations; disable their collision, touch, and query behavior
  when appropriate and verify that they do not affect gameplay or validation.
  Do not disable properties required by legitimate gameplay triggers.
- Avoid invisible walls, new collision surfaces, obscured landings, overlapping
  objects, and accidental paths between non-adjacent modules.
- Scenic islands and waterfalls must be managed separately from gameplay modules
  and cleared with their owning generated level. Place them reproducibly if
  generated and validate that they do not intersect the route or other levels.
- Never assume that a `Theme` attribute automatically filters the generator.
  Verify existing theme selection before integrating themed templates.
- Do not insert new bridge, log, or floating-platform layouts as replacements
  unless their module contract and player traversal are validated. In particular,
  the existing 28-stud floating platform prototype is not automatically
  compatible with a 24-stud slot.
- Checkpoints shown in references are visual landmarks. Do not build a parallel
  checkpoint or respawn system; inspect the current implementation and report
  missing functionality for a separate integration task.

### 6. Codex workflow

Work in small, reviewable stages. Read repository instructions and relevant MCP
skills, inspect the current Studio scene and Git status, and confirm the correct
Studio instance and asset ownership before making changes.

1. Refine a small set of existing assets: moss-covered platform, wooden bridge,
   and tropical tree. Preserve the originals for side-by-side comparison.
2. Build reusable floating island prototypes: gameplay, checkpoint, scenic
   waterfall, and finish island. Display them in `Workspace.SkyJungleShowcase`
   for review, or use the existing agreed showcase location.
3. Once the style is approved, apply the theme to a small sample of existing
   modules before decorating the complete `Beginner_01` route.
4. Only when requested, integrate the approved theme into the existing procedural
   workflow. Do not rewrite the generator or existing recipes solely for art.
5. Validate the themed level, save a local model backup, and report results.

Stop after the stage requested by the current task. Do not automatically proceed
through all stages. Use `assets/themes/jungle/models/` for approved model
exports and `assets/themes/jungle/textures/` for texture source assets, respecting
the actual repository mappings and ownership. These reference files are not
runtime assets.

Keep performance suitable for mobile: reuse models and materials, limit part
counts and effects, avoid unnecessary lights, scripts, physics, or dense
decorations. Report instance counts and any observed performance concerns.

Do not commit, push, publish, overwrite other team members' work, or claim that
Studio/cloud saving succeeded without confirmation.

### 7. Acceptance checklist

For the requested stage, report which checks passed, failed, or were not run.

- [ ] The output matches the reference palette, visual style, and silhouettes.
- [ ] Landing surfaces and intended route remain visually clear.
- [ ] Existing gameplay geometry, connectors, and module compatibility are preserved.
- [ ] Decorations do not block jumps, cameras, or create reachable shortcuts.
- [ ] Themed modules pass the existing alignment, grid, overlap, and shortcut checks.
- [ ] When integrated, the same seed remains reproducible; regeneration cleans up
      both gameplay and scenery. Test several supported seeds and recipe modes.
- [ ] The complete level is traversable by a real player; checkpoint/finish
      behavior is tested if implemented. Automated geometry checks alone do not
      prove playability.
- [ ] The exported models and changed files are listed, and local save status is
      confirmed separately from cloud save status.

