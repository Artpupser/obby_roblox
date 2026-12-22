# Flamework Template

👋 Hey! This is a pre-configured template you can use for your projects that use [Flamework](https://fireboltofdeath.dev/docs/flamework/).

## Usage

First, create the folder on your computer where you want your project to be stored.

Then, open a terminal at that directory and run the following commands:

```console
npx degit rbxts-flamework/template
npm i
```

That's it! The template has been installed. For further information on how to use Flamework in your project, please see [here](https://fireboltofdeath.dev/docs/flamework).


## Commands


- Билд и отслеживание изменений
```sh
npm.cmd run build
npm.cmd run watch
```

- Запуск через visual studio code plugin
```sh
> Rojo: OpenMenu
```

## Level recipes

Configure `src/server/level-generation/level-config.ts`:

- `recipeId: "Beginner_01"` selects the ten-slot recipe. Its slot count overrides `moduleCount` at startup.
- `recipeReference: true` uses the exact reference sequence; `false` enables seeded slot alternatives.
- `seed` controls candidate ordering. Reproducibility requires the same recipe, templates, physics, and configuration.
- `recipeId: ""` restores unrestricted generation with `moduleCount`.

Edit `src/server/level-generation/level-recipes.ts` to configure each slot's `reference` and `alternatives` (stable ModuleIds).
Alternatives must have the same Entry-to-Exit position and orientation as the reference. Grid occupancy, shortcuts,
Finish placement, and the global search budget are still validated. A failed recipe leaves the previous level intact;
the generator never substitutes an unlisted module or changes slot order to make a recipe fit.

The service also exposes `regenerateRecipe(recipeId, seed, debug, referenceOnly)`.
The existing `regenerate(seed, moduleCount, debug)` method continues to generate unrestricted routes.

`Beginner_02` has twelve slots and four fixed Up modules for 16 studs of net elevation gain.
Select it with `recipeId: "Beginner_02"`. Its reference sequence is Straight, Up, Zigzag, Up, Turn,
BalanceBeam, Up, PrecisionJump, Straight, Turn, Up, PrecisionJump. With `recipeReference: false`,
slots 8 and 12 may use Zigzag instead of PrecisionJump; the introductory sequence, climbs,
turns, balance beam, and Straight recovery section stay fixed.

## Sky Jungle demo

Open the existing place in Studio, run `npm.cmd run build`, sync `default.project.json` with Rojo,
and press Play. The default configuration starts the full `Beginner_01` reference route at its
Start island. Set `recipeReference: false` in `level-config.ts` to exercise seeded slot variations.
Set `theme: "Default"` to run with prototype visuals.

The [Sky Jungle model kit](assets/themes/jungle/models/sky-jungle-demo-kit-01.rbxm) backs the
`ServerStorage.SkyJungleArt` mapping. It contains six visual module variants, the Start and Finish
islands, and reusable background scenery. Keep the Studio-owned `ServerStorage.ModuleTemplates`
folder in the place. Sky Jungle selects the matching module IDs from the kit and checks their
connectors and bounds against the originals before placing them. The Sky Jungle variants include
longer gaps along straight paths and balance beams that are 1.25 studs wide.

The demo uses Roblox respawning at Start when a player falls below the route. The temple marks the
Finish platform. This place currently has no functional checkpoints or finish rewards.
