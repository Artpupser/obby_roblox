import { Controller, OnStart } from "@flamework/core";
import { h } from "../ui/components";
import { Leaderboard } from "../ui/leaderboard";
import { mountUi } from "../ui/mount";
import { colors } from "../ui/theme";

@Controller()
export class LeaderboardController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		const gui = player.WaitForChild("PlayerGui");
		const folder = game.GetService("ReplicatedStorage").WaitForChild("GlobalRanks");
		const snapshots = [0, 1].map((i) => folder.WaitForChild(tostring(i)) as StringValue);

		const board = new Instance("Part");
		board.Name = "GlobalLeaderboard";
		board.Anchored = true;
		board.CanCollide = false;
		board.CanTouch = false;
		board.Size = new Vector3(12, 14, 0.5);
		board.Position = new Vector3(-1, 7.5, -25);
		board.Color = colors.dark;
		board.Parent = game.Workspace;
		mountUi(gui, h(Leaderboard, { player, board, snapshots }), () => board.Destroy());
	}
}
