export type LevelTheme = "Default" | "SkyJungle";

const storage = game.GetService("ServerStorage");
const workspace = game.GetService("Workspace");
const lighting = game.GetService("Lighting");
const players = game.GetService("Players");
const runService = game.GetService("RunService");
const sandstone = Color3.fromRGB(191, 176, 138);

function part(parent: Instance, name: string) {
	const instance = parent.FindFirstChild(name);
	assert(instance?.IsA("BasePart"), `Missing ${name} in ${parent.Name}`);
	return instance;
}

function copyArt(library: Instance, name: string) {
	const model = library.FindFirstChild(name);
	assert(model?.IsA("Model"), `Sky Jungle art is missing ${name}`);
	return model.Clone();
}

export function getSkyJungleVariant(template: Model, id: string) {
	const art = storage.FindFirstChild("SkyJungleArt")?.FindFirstChild(id);
	assert(art?.IsA("Model") && art.GetAttribute("ModuleId") === id, `Missing Sky Jungle variant for ${id}`);
	const entry = part(template, "Entry").CFrame;
	const variantEntry = part(art, "Entry").CFrame;
	for (const marker of ["Exit", "Bounds"]) {
		const a = part(template, marker);
		const b = part(art, marker);
		const expected = entry.ToObjectSpace(a.CFrame);
		const actual = variantEntry.ToObjectSpace(b.CFrame);
		assert(
			a.Size === b.Size &&
				actual.Position.sub(expected.Position).Magnitude < 0.001 &&
				actual.RightVector.sub(expected.RightVector).Magnitude < 0.001 &&
				actual.UpVector.sub(expected.UpVector).Magnitude < 0.001,
			`Sky Jungle ${id} changes the ${marker} contract`,
		);
	}
	const decor = art.FindFirstChild("Decor");
	assert(art.FindFirstChild("Geometry") && decor?.IsA("Folder"), `Invalid Sky Jungle variant for ${id}`);
	for (const detail of decor.GetDescendants()) {
		assert(
			detail.IsA("BasePart") && detail.Anchored && !detail.CanCollide && !detail.CanTouch && !detail.CanQuery,
			`Unsafe Sky Jungle detail in ${id}`,
		);
	}
	return art;
}

function cloud(parent: Instance, position: Vector3, spread: Vector3, size: number) {
	const puff = new Instance("Part");
	puff.Name = "CloudVolume";
	puff.Size = spread;
	puff.Position = position;
	puff.Transparency = 1;
	puff.Anchored = true;
	puff.CanCollide = false;
	puff.CanTouch = false;
	puff.CanQuery = false;
	puff.CastShadow = false;
	const mist = new Instance("ParticleEmitter");
	mist.Name = "SoftClouds";
	mist.Texture = "rbxasset://textures/particles/smoke_main.dds";
	mist.Color = new ColorSequence(Color3.fromRGB(193, 220, 241), Color3.fromRGB(243, 249, 253));
	mist.Size = new NumberSequence([
		new NumberSequenceKeypoint(0, size * 0.78, size * 0.16),
		new NumberSequenceKeypoint(1, size, size * 0.18),
	]);
	mist.Transparency = new NumberSequence([
		new NumberSequenceKeypoint(0, 1),
		new NumberSequenceKeypoint(0.13, 0.18),
		new NumberSequenceKeypoint(0.73, 0.26),
		new NumberSequenceKeypoint(1, 1),
	]);
	mist.Lifetime = new NumberRange(19, 24);
	mist.Speed = new NumberRange(0.12, 0.38);
	mist.Rotation = new NumberRange(-180, 180);
	mist.RotSpeed = new NumberRange(-1, 1);
	mist.LightInfluence = 0;
	mist.Rate = 0.42;
	mist.Parent = puff;
	puff.Parent = parent;
}

export function decorateSkyJungle(level: Model, seed: number) {
	const library = storage.FindFirstChild("SkyJungleArt");
	assert(library, "SkyJungleArt must be synced into ServerStorage");
	const scenery = new Instance("Folder");
	scenery.Name = "Scenery";
	scenery.Parent = level;

	const start = part(level, "Start");
	const finish = part(level, "Finish");
	start.Color = sandstone;
	finish.Color = sandstone;
	let min = start.Position.Min(finish.Position);
	let max = start.Position.Max(finish.Position);
	for (const child of level.GetChildren()) {
		if (!child.IsA("Model")) continue;
		const bounds = part(child, "Bounds");
		// Bounds are upright and use quarter turns. Convert local extents to world axes.
		const x = bounds.CFrame.RightVector;
		const z = bounds.CFrame.LookVector;
		const half = new Vector3(
			math.abs(x.X) * bounds.Size.X + math.abs(z.X) * bounds.Size.Z,
			bounds.Size.Y,
			math.abs(x.Z) * bounds.Size.X + math.abs(z.Z) * bounds.Size.Z,
		).div(2);
		min = min.Min(bounds.Position.sub(half));
		max = max.Max(bounds.Position.add(half));
	}

	for (const landing of [start, finish]) {
		const landmark = copyArt(library, landing.Name);
		landmark.PivotTo(landing.CFrame.mul(new CFrame(0, landing.Size.Y / 2, 0)));
		landmark.Parent = scenery;
	}

	const random = new Random(seed);
	const middle = min.add(max).div(2);
	const y = start.Position.Y;
	const locations = [
		new Vector3(min.X - 79, y + 22, middle.Z - 14),
		new Vector3(middle.X + 8, y + 11, max.Z + 83),
		new Vector3(max.X + 94, y + 34, middle.Z + 5),
		new Vector3(middle.X - 7, y - 4, min.Z - 102),
		new Vector3(max.X + 145, y + 58, max.Z + 79),
	];
	for (let i = 0; i < locations.size(); i++) {
		const island = copyArt(library, i < 2 ? "WaterfallIsland" : i < 4 ? "ScenicIsland" : "DistantIsland");
		island.ScaleTo(i === 0 ? 1.65 : i === 1 ? 1.9 : i === 4 ? 1.65 : 1.32);
		const offset = new Vector3(random.NextInteger(-7, 7), random.NextInteger(-5, 6), random.NextInteger(-7, 7));
		island.PivotTo(new CFrame(locations[i].add(offset)).mul(CFrame.Angles(0, random.NextNumber(-0.65, 0.65), 0)));
		island.Name = `${island.Name}_${i + 1}`;
		island.Parent = scenery;
	}

	const horizon = new Instance("Folder");
	horizon.Name = "JungleHorizon";
	horizon.Parent = scenery;
	const radius = math.max(max.X - min.X, max.Z - min.Z) * 0.54 + 190;
	for (let i = 0; i < 10; i++) {
		const angle = (i / 10) * math.pi * 2 + random.NextNumber(-0.15, 0.15);
		const distance = radius + random.NextNumber(0, 93);
		const position = new Vector3(
			middle.X + math.cos(angle) * distance,
			y + random.NextNumber(-25, 82),
			middle.Z + math.sin(angle) * distance,
		);
		const silhouette = copyArt(library, i % 3 === 1 ? "HorizonFalls" : "HorizonGrove");
		silhouette.ScaleTo(random.NextNumber(1.35, 2.85));
		silhouette.PivotTo(new CFrame(position).mul(CFrame.Angles(0, -angle - math.pi / 2, 0)));
		silhouette.Parent = horizon;
	}
	const cloudBank = new Instance("Folder");
	cloudBank.Name = "CloudBank";
	cloudBank.Parent = scenery;
	const stretchX = math.max(45, (max.X - min.X) / 2);
	const stretchZ = math.max(45, (max.Z - min.Z) / 2);
	// A soft layer below the route keeps jumps free of cloud particles.
	for (let ix = -1; ix <= 1; ix++) {
		for (let iz = -1; iz <= 1; iz++) {
			const x = middle.X + ix * stretchX * 1.23 + random.NextNumber(-13, 13);
			const z = middle.Z + iz * stretchZ * 1.23 + random.NextNumber(-13, 13);
			const position = new Vector3(x, y - 110 + random.NextNumber(-10, 7), z);
			cloud(
				cloudBank,
				position,
				new Vector3(stretchX, 15, stretchZ),
				math.clamp((stretchX + stretchZ) * 0.89, 80, 146),
			);
		}
	}

	const spawn = new Instance("SpawnLocation");
	spawn.Name = "SkyJungleSpawn";
	spawn.Size = new Vector3(5, 1, 5);
	spawn.CFrame = start.CFrame.mul(CFrame.Angles(0, -math.pi / 2, 0));
	spawn.Transparency = 1;
	spawn.Anchored = true;
	spawn.CanCollide = false;
	spawn.CanTouch = false;
	spawn.CanQuery = false;
	spawn.Neutral = true;
	spawn.Duration = 0;
	spawn.Parent = level;
}

let restoreWorld: (() => void) | undefined;
let fallConnection: RBXScriptConnection | undefined;

export function setSkyJungleWorld(level?: Model) {
	fallConnection?.Disconnect();
	fallConnection = undefined;
	if (!level) {
		restoreWorld?.();
		restoreWorld = undefined;
		return;
	}
	if (!restoreWorld) {
		const baseplate = workspace.FindFirstChild("Baseplate");
		const originalTransparency = baseplate?.IsA("BasePart") ? baseplate.Transparency : undefined;
		const baseplateTextures = new Map<Texture, number>();
		if (baseplate?.IsA("BasePart")) {
			for (const child of baseplate.GetChildren()) {
				if (child.IsA("Texture")) {
					baseplateTextures.set(child, child.Transparency);
					child.Transparency = 1;
				}
			}
		}
		const reviewScenes = ["SkyJungleShowcase", "SkyJungleStage01"].map((name) => workspace.FindFirstChild(name));
		for (const review of reviewScenes) {
			if (review?.IsA("Folder")) review.Parent = storage;
		}
		const previousSpawn = workspace.FindFirstChild("SpawnLocation");
		const previousEnabled = previousSpawn?.IsA("SpawnLocation") ? previousSpawn.Enabled : undefined;
		const clock = lighting.ClockTime;
		const brightness = lighting.Brightness;
		const ambient = lighting.OutdoorAmbient;
		const softness = lighting.ShadowSoftness;
		const existingAtmosphere = lighting.FindFirstChildOfClass("Atmosphere");
		const atmosphere = existingAtmosphere ?? new Instance("Atmosphere");
		const density = atmosphere.Density;
		const color = atmosphere.Color;
		const decay = atmosphere.Decay;
		const haze = atmosphere.Haze;
		const glare = atmosphere.Glare;

		if (baseplate?.IsA("BasePart")) baseplate.Transparency = 1;
		if (previousSpawn?.IsA("SpawnLocation")) previousSpawn.Enabled = false;
		lighting.ClockTime = 14.2;
		lighting.Brightness = 2.4;
		lighting.OutdoorAmbient = Color3.fromRGB(155, 162, 162);
		lighting.ShadowSoftness = 0.72;
		atmosphere.Color = Color3.fromRGB(189, 225, 251);
		atmosphere.Decay = Color3.fromRGB(222, 231, 230);
		atmosphere.Density = 0.25;
		atmosphere.Haze = 1.28;
		atmosphere.Glare = 0.12;
		atmosphere.Parent = lighting;
		restoreWorld = () => {
			if (baseplate?.IsA("BasePart") && originalTransparency !== undefined)
				baseplate.Transparency = originalTransparency;
			baseplateTextures.forEach((transparency, texture) => {
				texture.Transparency = transparency;
			});
			for (const review of reviewScenes) {
				if (review?.Parent === storage) review.Parent = workspace;
			}
			if (previousSpawn?.IsA("SpawnLocation") && previousEnabled !== undefined)
				previousSpawn.Enabled = previousEnabled;
			lighting.ClockTime = clock;
			lighting.Brightness = brightness;
			lighting.OutdoorAmbient = ambient;
			lighting.ShadowSoftness = softness;
			if (existingAtmosphere) {
				atmosphere.Density = density;
				atmosphere.Color = color;
				atmosphere.Decay = decay;
				atmosphere.Haze = haze;
				atmosphere.Glare = glare;
			} else atmosphere.Destroy();
		};
	}

	const spawn = part(level, "SkyJungleSpawn");
	const resetHeight = spawn.Position.Y - 86;
	level.SetAttribute("FallResetHeight", resetHeight);
	for (const player of players.GetPlayers()) {
		const character = player.Character;
		if (character && (character.FindFirstChildOfClass("Humanoid")?.Health ?? 0) > 0) {
			character.PivotTo(spawn.CFrame.add(new Vector3(0, 4, 0)));
			const body = character.FindFirstChild("HumanoidRootPart");
			if (body?.IsA("BasePart")) body.AssemblyLinearVelocity = Vector3.zero;
		}
	}
	let elapsed = 0;
	fallConnection = runService.Heartbeat.Connect((delta) => {
		elapsed += delta;
		if (elapsed < 0.2) return;
		elapsed = 0;
		for (const player of players.GetPlayers()) {
			const character = player.Character;
			const body = character?.FindFirstChild("HumanoidRootPart");
			const humanoid = character?.FindFirstChildOfClass("Humanoid");
			if (humanoid && body?.IsA("BasePart") && body.Position.Y < resetHeight) humanoid.Health = 0;
		}
	});
}
