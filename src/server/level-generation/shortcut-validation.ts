export interface WalkableSurface {
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
	y: number;
}

export interface RouteSection {
	index: number;
	surfaces: WalkableSurface[];
}

export interface JumpProfile {
	gravity: number;
	walkSpeed: number;
	jumpVelocity: number;
	landingInset: number;
}

export function currentJumpProfile(landingInset: number): JumpProfile {
	const starterPlayer = game.GetService("StarterPlayer");
	const gravity = game.GetService("Workspace").Gravity;
	const walkSpeed = starterPlayer.CharacterWalkSpeed;
	assert(gravity > 0 && walkSpeed > 0 && landingInset >= 0, "Invalid shortcut physics");
	const jumpHeight = starterPlayer.CharacterUseJumpPower
		? starterPlayer.CharacterJumpPower ** 2 / (2 * gravity)
		: starterPlayer.CharacterJumpHeight;
	assert(jumpHeight >= 0, "Invalid shortcut jump height");
	return { gravity, walkSpeed, jumpVelocity: math.sqrt(2 * gravity * jumpHeight), landingInset };
}

function walkableSurface(part: BasePart): WalkableSurface | undefined {
	if (!part.Anchored || !part.CanCollide || part.CFrame.UpVector.Y < 0.98) return undefined;
	const half = part.Size.div(2);
	let minX = math.huge;
	let maxX = -math.huge;
	let minZ = math.huge;
	let maxZ = -math.huge;
	let topY = 0;
	for (const x of [-half.X, half.X])
		for (const z of [-half.Z, half.Z]) {
			const corner = part.CFrame.PointToWorldSpace(new Vector3(x, half.Y, z));
			minX = math.min(minX, corner.X);
			maxX = math.max(maxX, corner.X);
			minZ = math.min(minZ, corner.Z);
			maxZ = math.max(maxZ, corner.Z);
			topY += corner.Y / 4;
		}
	return { minX, maxX, minZ, maxZ, y: topY };
}

export function landingSurfaces(part: BasePart): WalkableSurface[] {
	const surface = walkableSurface(part);
	assert(surface, `${part.Name} has no walkable top surface`);
	return [surface];
}

export function moduleSurfaces(model: Model): WalkableSurface[] {
	const geometry = model.FindFirstChild("Geometry");
	assert(geometry, `${model.Name} is missing Geometry`);
	const surfaces: WalkableSurface[] = [];
	for (const child of geometry.GetDescendants()) {
		if (child.IsA("BasePart")) {
			const surface = walkableSurface(child);
			if (surface) surfaces.push(surface);
		}
	}
	assert(!surfaces.isEmpty(), `${model.Name} has no walkable platforms`);
	return surfaces;
}

function insetRange(min: number, max: number, inset: number): [number, number] {
	const margin = math.min(inset, math.max(0, (max - min) / 2 - 0.05));
	return [min + margin, max - margin];
}

function canReach(from: WalkableSurface, to: WalkableSurface, profile: JumpProfile): boolean {
	const elevation = to.y - from.y;
	const discriminant = profile.jumpVelocity ** 2 - 2 * profile.gravity * elevation;
	if (discriminant < 0) return false;
	const flightTime = (profile.jumpVelocity + math.sqrt(discriminant)) / profile.gravity;
	const [fromMinX, fromMaxX] = insetRange(from.minX, from.maxX, profile.landingInset);
	const [fromMinZ, fromMaxZ] = insetRange(from.minZ, from.maxZ, profile.landingInset);
	const [toMinX, toMaxX] = insetRange(to.minX, to.maxX, profile.landingInset);
	const [toMinZ, toMaxZ] = insetRange(to.minZ, to.maxZ, profile.landingInset);
	const gapX = math.max(0, toMinX - fromMaxX, fromMinX - toMaxX);
	const gapZ = math.max(0, toMinZ - fromMaxZ, fromMinZ - toMaxZ);
	return math.sqrt(gapX ** 2 + gapZ ** 2) <= profile.walkSpeed * flightTime + 0.001;
}

export function hasShortcut(candidate: RouteSection, placed: RouteSection[], profile: JumpProfile): boolean {
	for (const section of placed) {
		if (math.abs(candidate.index - section.index) <= 1) continue;
		for (const a of candidate.surfaces)
			for (const b of section.surfaces) if (canReach(a, b, profile) || canReach(b, a, profile)) return true;
	}
	return false;
}
