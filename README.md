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
