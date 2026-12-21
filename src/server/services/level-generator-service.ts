import { OnStart, Service } from "@flamework/core";
import { GridOccupancy } from "../level-generation/grid-occupancy";
import { levelConfig } from "../level-generation/level-config";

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

@Service()
export class LevelGeneratorService implements OnStart {
	onStart() {
		this.regenerate();
	}

	public regenerate(
		seed = levelConfig.seed,
		moduleCount = levelConfig.moduleCount,
		debug = levelConfig.debugVisualization,
	) {
		assert(seed >= 0 && seed <= 2147483647 && seed % 1 === 0, "Seed must be a nonnegative 32-bit integer");
		assert(moduleCount >= 1 && moduleCount <= 100 && moduleCount % 1 === 0, "Invalid module count");
		assert(levelConfig.maxAttemptsPerModule >= 1, "Retry limit must be positive");
		const previous = workspace.FindFirstChild(containerName);
		if (previous) {
			assert(
				previous.IsA("Model") && previous.GetAttribute("Stage1POC") === true,
				"GeneratedLevel belongs to another system",
			);
		}

		const container = new Instance("Model");
		container.Name = containerName;
		container.SetAttribute("Stage1POC", true);
		container.SetAttribute("Seed", seed);
		container.SetAttribute("ModuleCount", moduleCount);
		container.SetAttribute("DebugVisualization", debug);
		const [ok, reason] = pcall(() => {
			const catalog = getCatalog();
			const grid = new GridOccupancy(levelConfig.gridSize, levelConfig.gridOrigin);
			const random = new Random(seed);
			const firstEntry = new CFrame(0, 8, 40);
			const start = landing("Start", firstEntry, -4, container);
			grid.reserve(grid.cellsFor(start, false), "Start");
			let nextEntry = firstEntry;
			let previousId: string | undefined;
			for (let index = 0; index < moduleCount; index++) {
				const preferred = catalog.filter((item) => item.id !== previousId);
				const fallback = catalog.filter((item) => item.id === previousId);
				let placed = false;
				for (let attempt = 0; attempt < levelConfig.maxAttemptsPerModule; attempt++) {
					const pool = !preferred.isEmpty() ? preferred : fallback;
					if (pool.isEmpty()) break;
					const choice = random.NextInteger(0, pool.size() - 1);
					const selected = pool[choice];
					pool.remove(choice);
					const candidate = align(selected, nextEntry, index + 1, debug);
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
					grid.reserve(cells, candidate.model.Name);
					candidate.model.Parent = container;
					nextEntry = candidate.exit;
					previousId = selected.id;
					placed = true;
					break;
				}
				assert(placed, `No valid module at segment ${index + 1}`);
			}
			const finish = landing("Finish", nextEntry, 4, container);
			grid.reserve(grid.cellsFor(finish, false), "Finish");
		});
		if (!ok) {
			container.Destroy();
			error(`Level generation failed: ${reason}`);
		}
		previous?.Destroy();
		container.Parent = workspace;
	}
}
