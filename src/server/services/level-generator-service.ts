import { OnStart, Service } from "@flamework/core";
import { GridOccupancy } from "../level-generation/grid-occupancy";
import { levelConfig } from "../level-generation/level-config";
import { getLevelRecipe, LevelRecipe } from "../level-generation/level-recipes";
import { decorateSkyJungle, getSkyJungleVariant, LevelTheme, setSkyJungleWorld } from "../level-generation/sky-jungle";
import {
	currentJumpProfile,
	hasShortcut,
	landingSurfaces,
	moduleSurfaces,
	RouteSection,
} from "../level-generation/shortcut-validation";

const storage = game.GetService("ServerStorage");
const workspace = game.GetService("Workspace");
const containerName = "GeneratedLevel";

function getMarker(model: Model, name: string): BasePart {
	const marker = model.FindFirstChild(name);
	assert(marker?.IsA("BasePart"), `${model.Name} is missing ${name}`);
	return marker;
}

interface ModuleTemplate {
	id: string;
	model: Model;
}

function getCatalog(): ModuleTemplate[] {
	const folder = storage.FindFirstChild("ModuleTemplates");
	assert(folder?.IsA("Folder"), "ServerStorage.ModuleTemplates is missing");
	const catalog: ModuleTemplate[] = [];
	for (const child of folder.GetChildren()) {
		assert(child.IsA("Model"), `${child.Name} is not a module model`);
		const id = child.GetAttribute("ModuleId");
		assert(typeIs(id, "string") && id.size() > 0, `${child.Name} is missing ModuleId`);
		getMarker(child, "Entry");
		getMarker(child, "Exit");
		getMarker(child, "Bounds");
		catalog.push({ id, model: child });
	}
	assert(!catalog.isEmpty(), "ModuleTemplates has no modules");
	catalog.sort((a, b) => a.id < b.id);
	for (let index = 1; index < catalog.size(); index++)
		assert(catalog[index - 1].id !== catalog[index].id, `Duplicate module ID: ${catalog[index].id}`);
	return catalog;
}

function showDebug(model: Model, id: string, enabled: boolean) {
	for (const name of ["Entry", "Exit", "Bounds"]) {
		const marker = getMarker(model, name);
		marker.CanCollide = false;
		marker.CanTouch = false;
		marker.CanQuery = false;
		marker.Transparency = enabled ? (name === "Bounds" ? 0.75 : 0) : 1;
		if (name === "Bounds") marker.Color = Color3.fromRGB(255, 220, 0);
		else {
			marker.Color = name === "Entry" ? Color3.fromRGB(60, 220, 80) : Color3.fromRGB(235, 60, 60);
			if (enabled) marker.Size = new Vector3(1, 1, 1);
		}
	}
	if (!enabled) return;
	const color =
		id === "Module_Straight"
			? Color3.fromRGB(40, 130, 245)
			: id === "Module_Up"
			? Color3.fromRGB(150, 70, 220)
			: id === "Module_Turn"
			? Color3.fromRGB(245, 145, 35)
			: id === "Module_Zigzag"
			? Color3.fromRGB(30, 200, 190)
			: id === "Module_BalanceBeam"
			? Color3.fromRGB(240, 90, 150)
			: id === "Module_PrecisionJump"
			? Color3.fromRGB(160, 205, 45)
			: Color3.fromRGB(165, 165, 165);
	const geometry = model.FindFirstChild("Geometry");
	assert(geometry, `${id} is missing Geometry`);
	for (const part of geometry.GetDescendants()) if (part.IsA("BasePart")) part.Color = color;
}

function align(template: ModuleTemplate, entryTarget: CFrame, index: number, debug: boolean) {
	const model = template.model;
	const entryOffset = model.GetPivot().ToObjectSpace(getMarker(model, "Entry").CFrame);
	const clone = model.Clone();
	clone.Name = `Segment_${index}_${model.Name}`;
	clone.PivotTo(entryTarget.mul(entryOffset.Inverse()));
	showDebug(clone, template.id, debug);
	return { model: clone, exit: getMarker(clone, "Exit").CFrame, bounds: getMarker(clone, "Bounds") };
}

function landing(name: string, marker: CFrame, offset: number, parent: Model) {
	const part = new Instance("Part");
	part.Name = name;
	part.Anchored = true;
	part.CanCollide = true;
	part.Size = new Vector3(8, 1, 8);
	part.CFrame = marker.mul(new CFrame(offset, -0.5, 0));
	part.Material = Enum.Material.SmoothPlastic;
	part.Color = Color3.fromRGB(165, 165, 165);
	part.Parent = parent;
	return part;
}

function candidateOrder(
	catalog: ModuleTemplate[],
	previousId: string | undefined,
	random: Random,
	preferForward: boolean,
	index: number,
) {
	const shuffled = [...catalog];
	for (let index = shuffled.size() - 1; index > 0; index--) {
		const choice = random.NextInteger(0, index);
		const selected = shuffled[index];
		shuffled[index] = shuffled[choice];
		shuffled[choice] = selected;
	}
	if (!preferForward)
		return [
			...shuffled.filter((item) => item.id !== previousId),
			...shuffled.filter((item) => item.id === previousId),
		];
	const travelsForward = (item: ModuleTemplate) =>
		getMarker(item.model, "Entry").CFrame.RightVector.Dot(getMarker(item.model, "Exit").CFrame.RightVector) >= 0.9;
	const preferredDirection = shuffled.filter((item) => travelsForward(item) === (index !== 1));
	const otherDirection = shuffled.filter((item) => travelsForward(item) !== (index !== 1));
	return [
		...preferredDirection.filter((item) => item.id !== previousId),
		...preferredDirection.filter((item) => item.id === previousId),
		...otherDirection.filter((item) => item.id !== previousId),
		...otherDirection.filter((item) => item.id === previousId),
	];
}

function recipeCatalogs(recipe: LevelRecipe, catalog: ModuleTemplate[], referenceOnly: boolean) {
	assert(recipe.slots.size() >= 1 && recipe.slots.size() <= 100, "Invalid recipe slot count");
	return recipe.slots.map((slot, index) => {
		const reference = catalog.find((item) => item.id === slot.reference);
		assert(reference, `${recipe.id} slot ${index + 1}: unknown reference ${slot.reference}`);
		const ids = [slot.reference, ...slot.alternatives];
		assert(new Set(ids).size() === ids.size(), `${recipe.id} slot ${index + 1}: duplicate candidates`);
		const referenceExit = getMarker(reference.model, "Entry").CFrame.ToObjectSpace(
			getMarker(reference.model, "Exit").CFrame,
		);
		for (const id of ids) {
			const candidate = catalog.find((item) => item.id === id);
			assert(candidate, `${recipe.id} slot ${index + 1}: unknown candidate ${id}`);
			const exit = getMarker(candidate.model, "Entry").CFrame.ToObjectSpace(
				getMarker(candidate.model, "Exit").CFrame,
			);
			assert(
				exit.Position.sub(referenceExit.Position).Magnitude < 0.001 &&
					exit.RightVector.sub(referenceExit.RightVector).Magnitude < 0.001 &&
					exit.UpVector.sub(referenceExit.UpVector).Magnitude < 0.001,
				`${recipe.id} slot ${index + 1}: incompatible candidate ${id}`,
			);
		}
		return catalog.filter((item) => (referenceOnly ? item.id === slot.reference : ids.includes(item.id)));
	});
}

@Service()
export class LevelGeneratorService implements OnStart {
	onStart() {
		if (levelConfig.recipeId !== "") this.regenerateRecipe();
		else this.regenerate();
	}

	public regenerateRecipe(
		recipeId = levelConfig.recipeId,
		seed = levelConfig.seed,
		debug = levelConfig.debugVisualization,
		referenceOnly = levelConfig.recipeReference,
		theme = levelConfig.theme,
	) {
		const recipe = getLevelRecipe(recipeId);
		this.regenerate(seed, recipe.slots.size(), debug, recipe, referenceOnly, theme);
	}

	public regenerate(
		seed = levelConfig.seed,
		moduleCount = levelConfig.moduleCount,
		debug = levelConfig.debugVisualization,
		recipe?: LevelRecipe,
		referenceOnly = false,
		theme: LevelTheme = levelConfig.theme,
	) {
		assert(seed >= 0 && seed <= 2147483647 && seed % 1 === 0, "Seed must be a nonnegative 32-bit integer");
		assert(moduleCount >= 1 && moduleCount <= 100 && moduleCount % 1 === 0, "Invalid module count");
		assert(!recipe || moduleCount === recipe.slots.size(), "Module count must match recipe slots");
		assert(levelConfig.maxSearchAttempts >= 1 && levelConfig.maxSearchAttempts % 1 === 0, "Invalid search budget");
		assert(levelConfig.shortcutLandingInset >= 0, "Invalid shortcut landing inset");
		const previous = workspace.FindFirstChild(containerName);
		if (previous) {
			assert(
				previous.IsA("Model") && previous.GetAttribute("Stage1POC") === true,
				"GeneratedLevel belongs to another system",
			);
		}

		const container = new Instance("Model");
		container.Name = containerName;
		container.SetAttribute("LevelTheme", theme);
		container.SetAttribute("Stage1POC", true);
		container.SetAttribute("Seed", seed);
		container.SetAttribute("ModuleCount", moduleCount);
		container.SetAttribute("DebugVisualization", debug);
		if (recipe) {
			container.SetAttribute("RecipeId", recipe.id);
			container.SetAttribute("RecipeReference", referenceOnly);
		}
		const [ok, reason] = pcall(() => {
			const catalog = getCatalog().map(({ id, model }) => ({
				id,
				model: theme === "SkyJungle" ? getSkyJungleVariant(model, id) : model,
			}));
			const slots = recipe ? recipeCatalogs(recipe, catalog, referenceOnly) : undefined;
			const grid = new GridOccupancy(levelConfig.gridSize, levelConfig.gridOrigin);
			const jumpProfile = currentJumpProfile(levelConfig.shortcutLandingInset);
			const random = new Random(seed);
			// A grid-aligned vertical offset preserves all relative jumps and occupancy.
			const firstEntry = new CFrame(0, theme === "SkyJungle" ? 224 : 8, 40);
			const start = landing("Start", firstEntry, -4, container);
			grid.reserve(grid.cellsFor(start, false), "Start");
			const placed: RouteSection[] = [{ index: 0, surfaces: landingSurfaces(start) }];
			let attempts = 0;
			let backtracks = 0;
			let budgetExceeded = false;
			function search(
				index: number,
				nextEntry: CFrame,
				limit: number,
				preferForward: boolean,
				previousId?: string,
			): boolean {
				if (index > moduleCount) {
					const finish = landing("Finish", nextEntry, 4, container);
					const cells = grid.cellsFor(finish, false);
					if (!grid.canReserve(cells)) {
						finish.Destroy();
						return false;
					}
					if (hasShortcut({ index, surfaces: landingSurfaces(finish) }, placed, jumpProfile)) {
						finish.Destroy();
						return false;
					}
					grid.reserve(cells, "Finish");
					return true;
				}
				for (const selected of candidateOrder(
					slots ? slots[index - 1] : catalog,
					previousId,
					random,
					preferForward,
					index,
				)) {
					if (attempts >= limit) {
						budgetExceeded = true;
						return false;
					}
					attempts++;
					const candidate = align(selected, nextEntry, index, debug);
					const [aligned, cells] = pcall(() => grid.cellsFor(candidate.bounds));
					if (!aligned) {
						warn("Rejected module with invalid Bounds", selected.id, cells);
						candidate.model.Destroy();
						continue;
					}
					if (!grid.canReserve(cells)) {
						candidate.model.Destroy();
						continue;
					}
					const section: RouteSection = { index, surfaces: moduleSurfaces(candidate.model) };
					if (hasShortcut(section, placed, jumpProfile)) {
						candidate.model.Destroy();
						continue;
					}
					grid.reserve(cells, candidate.model.Name);
					candidate.model.Parent = container;
					placed.push(section);
					if (search(index + 1, candidate.exit, limit, preferForward, selected.id)) return true;
					placed.pop();
					grid.release(cells, candidate.model.Name);
					candidate.model.Destroy();
					backtracks++;
					if (budgetExceeded) return false;
				}
				return false;
			}
			const firstPassLimit = recipe
				? levelConfig.maxSearchAttempts
				: math.max(1, math.floor(levelConfig.maxSearchAttempts / 2));
			let found = search(1, firstEntry, firstPassLimit, false);
			let fallbackUsed = false;
			if (!found && budgetExceeded && attempts < levelConfig.maxSearchAttempts) {
				budgetExceeded = false;
				fallbackUsed = true;
				found = search(1, firstEntry, levelConfig.maxSearchAttempts, true);
			}
			assert(
				found,
				budgetExceeded
					? `Search budget exhausted after ${attempts} candidates`
					: `No valid route after ${attempts} candidates`,
			);
			container.SetAttribute("SearchAttempts", attempts);
			container.SetAttribute("Backtracks", backtracks);
			container.SetAttribute("FallbackSearch", fallbackUsed);
			if (theme === "SkyJungle") decorateSkyJungle(container, seed);
		});
		if (!ok) {
			container.Destroy();
			error(`Level generation failed: ${reason}`);
		}
		previous?.Destroy();
		container.Parent = workspace;
		setSkyJungleWorld(theme === "SkyJungle" ? container : undefined);
	}
}
