import { Controller, OnStart } from "@flamework/core";
import { periods, RankRow } from "shared/leaderboard";

const gold = Color3.fromRGB(255, 197, 50);
const cyan = Color3.fromRGB(85, 229, 255);
const dark = Color3.fromRGB(18, 23, 42);
const slate = Color3.fromRGB(36, 45, 73);

function label(parent: Instance, text: string, x: number, y: number, width: number, height: number, size = 22) {
	const item = new Instance("TextLabel");
	item.Text = text;
	item.Position = UDim2.fromOffset(x, y);
	item.Size = UDim2.fromOffset(width, height);
	item.TextColor3 = Color3.fromRGB(245, 248, 255);
	item.BackgroundTransparency = 1;
	item.Font = Enum.Font.GothamBold;
	item.TextSize = size;
	item.Parent = parent;
	return item;
}

@Controller()
export class LeaderboardController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		const gui = player.WaitForChild("PlayerGui");
		const board = new Instance("Part");
		board.Name = "GlobalLeaderboard";
		board.Anchored = true;
		board.CanCollide = false;
		board.CanTouch = false;
		board.Size = new Vector3(12, 14, 0.5);
		board.Position = new Vector3(-1, 7.5, -25);
		board.Color = dark;
		board.Parent = game.Workspace;

		const surface = new Instance("SurfaceGui");
		surface.AutoLocalize = false;
		surface.Adornee = board;
		surface.Face = Enum.NormalId.Back;
		surface.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize;
		surface.CanvasSize = new Vector2(600, 700);
		surface.LightInfluence = 0;
		surface.Active = true;
		surface.Parent = gui;
		const panel = new Instance("Frame", surface);
		panel.Size = UDim2.fromScale(1, 1);
		panel.BackgroundColor3 = dark;
		panel.BorderSizePixel = 0;
		label(panel, "TOP 100   /   LEVELS", 0, 10, 600, 60, 35).TextColor3 = gold;
		label(panel, "Rank", 18, 140, 90, 35, 18).TextColor3 = cyan;
		label(panel, "Player", 120, 140, 180, 35, 18).TextXAlignment = Enum.TextXAlignment.Left;
		label(panel, "Completed", 430, 140, 140, 35, 18).TextColor3 = cyan;
		const list = new Instance("ScrollingFrame", panel);
		list.Position = UDim2.fromOffset(18, 180);
		list.Size = UDim2.fromOffset(564, 460);
		list.BackgroundTransparency = 1;
		list.BorderSizePixel = 0;
		list.ScrollBarThickness = 10;
		list.ScrollBarImageColor3 = cyan;
		list.ScrollingDirection = Enum.ScrollingDirection.Y;
		list.Selectable = true;
		const status = label(panel, "Loading…", 0, 650, 600, 35, 18);
		const empty = label(panel, "", 0, 335, 600, 50);
		const folder = game.GetService("ReplicatedStorage").WaitForChild("GlobalRanks");
		const snapshots = [0, 1].map((i) => folder.WaitForChild(tostring(i)) as StringValue);
		let selected = 0;
		const tabs: TextButton[] = [];
		let last = "";
		const render = () => {
			const snapshot = snapshots[selected];
			const period = periods(os.time())[selected];
			const ready = snapshot.GetAttribute("Period") === period;
			const failed = snapshot.GetAttribute("Failed") === true;
			const updated = snapshot.GetAttribute("Updated");
			status.Text = failed
				? "Update failed • Retrying…"
				: ready && typeIs(updated, "number")
				? os.date("!Updated at %H:%M UTC", updated)
				: "Loading…";
			const data = ready ? snapshot.Value : "";
			const token = period + data;
			if (last === token) return;
			last = token;
			tabs.forEach((tab, i) => {
				tab.BackgroundColor3 = i === selected ? cyan : slate;
				tab.TextColor3 = i === selected ? dark : Color3.fromRGB(255, 255, 255);
			});
			list.ClearAllChildren();
			const rows = data !== "" ? (game.GetService("HttpService").JSONDecode(data) as RankRow[]) : [];
			empty.Text = ready && rows.isEmpty() ? "No levels completed yet" : "";
			list.CanvasSize = UDim2.fromOffset(0, rows.size() * 52);
			rows.forEach((row, index) => {
				const line = new Instance("Frame", list);
				line.Position = UDim2.fromOffset(0, index * 52);
				line.Size = UDim2.fromOffset(548, 48);
				line.BackgroundColor3 = row.id === player.UserId ? Color3.fromRGB(24, 93, 110) : slate;
				new Instance("UICorner", line);
				label(line, tostring(index + 1), 0, 0, 90, 48).TextColor3 = index < 3 ? gold : cyan;
				label(line, row.name, 102, 0, 320, 48).TextXAlignment = Enum.TextXAlignment.Left;
				label(line, tostring(row.score), 425, 0, 110, 48).TextColor3 = gold;
			});
		};
		["Weekly", "Monthly"].forEach((title, index) => {
			const tab = new Instance("TextButton", panel);
			tab.Position = UDim2.fromOffset(18 + index * 288, 78);
			tab.Size = UDim2.fromOffset(276, 54);
			tab.Font = Enum.Font.GothamBold;
			tab.TextSize = 24;
			tab.Text = title;
			new Instance("UICorner", tab);
			tabs.push(tab);
			tab.Activated.Connect(() => {
				selected = index;
				list.CanvasPosition = Vector2.zero;
				render();
			});
		});
		while (surface.Parent) {
			render();
			task.wait(1);
		}
		board.Destroy();
	}
}
