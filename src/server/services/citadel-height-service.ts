import { OnStart, Service } from "@flamework/core";

// The finish may be streamed out on clients near the spawn.
@Service()
export class CitadelHeightService implements OnStart {
	onStart() {
		const world = game.GetService("Workspace");
		const spawn = world.FindFirstChild("SpawnLocation");
		const course = world.FindFirstChild("AshenCitadel");
		if (!spawn?.IsA("BasePart") || !course) return;
		let last = 0;
		let finish: BasePart | undefined;
		for (const part of course.GetDescendants()) {
			const index = part.GetAttribute("Checkpoint");
			if (part.IsA("BasePart") && typeIs(index, "number") && index > last) {
				last = index;
				finish = part;
			}
		}
		if (!finish) return;
		const bottom = spawn.Position.Y + spawn.Size.Y / 2;
		const top = finish.Position.Y + finish.Size.Y / 2;
		if (top > bottom) world.SetAttribute("CitadelHeightRange", new Vector2(bottom, top));
	}
}
