import { Controller, OnStart } from "@flamework/core";

const players = game.GetService("Players");
const input = game.GetService("UserInputService");
const world = game.GetService("Workspace");
const white = Color3.fromRGB(255, 255, 255);
const cyan = Color3.fromRGB(85, 229, 255);
const muted = Color3.fromRGB(178, 190, 218);
const slate = Color3.fromRGB(36, 45, 73);

function characterAt(point: Vector2) {
	const camera = world.CurrentCamera;
	if (!camera) return;
	const ray = camera.ViewportPointToRay(point.X, point.Y);
	let hit: Instance | undefined = world.Raycast(ray.Origin, ray.Direction.mul(512))?.Instance;
	while (hit && hit !== world) {
		if (hit.IsA("Model") && players.GetPlayerFromCharacter(hit)) return hit;
		hit = hit.Parent;
	}
}

function caption(parent: GuiObject, text: string, x: number, y: number, width: number, size: number, color = white) {
	const label = new Instance("TextLabel", parent);
	label.BackgroundTransparency = 1;
	label.Position = UDim2.fromOffset(x, y);
	label.Size = UDim2.fromOffset(width, size + 8);
	label.Font = Enum.Font.GothamBold;
	label.TextSize = size;
	label.TextColor3 = color;
	label.TextXAlignment = Enum.TextXAlignment.Left;
	label.TextTruncate = Enum.TextTruncate.AtEnd;
	label.Text = text;
	return label;
}

@Controller()
export class ProfileController implements OnStart {
	onStart() {
		const gui = new Instance("ScreenGui");
		gui.Name = "PlayerProfile";
		gui.ResetOnSpawn = false;
		gui.AutoLocalize = false;
		gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets;
		gui.DisplayOrder = 10;
		gui.Enabled = false;
		gui.Parent = players.LocalPlayer.WaitForChild("PlayerGui");

		const card = new Instance("Frame", gui);
		card.AnchorPoint = new Vector2(0.5, 0.5);
		card.Position = UDim2.fromScale(0.5, 0.5);
		card.Size = UDim2.fromOffset(396, 250);
		card.BackgroundColor3 = Color3.fromRGB(18, 23, 42);
		card.Active = true;
		new Instance("UICorner", card).CornerRadius = new UDim(0, 20);
		new Instance("UIStroke", card).Color = slate;
		const scale = new Instance("UIScale", card);
		const resize = () => {
			scale.Scale = math.min(1.2, (gui.AbsoluteSize.X - 24) / 396, (gui.AbsoluteSize.Y - 24) / 250);
		};
		gui.GetPropertyChangedSignal("AbsoluteSize").Connect(resize);
		resize();

		caption(card, "PLAYER PROFILE", 22, 14, 240, 14, cyan);
		const close = new Instance("TextButton", card);
		close.Size = UDim2.fromOffset(44, 44);
		close.Position = UDim2.fromOffset(346, 4);
		close.BackgroundTransparency = 1;
		close.Text = "×";
		close.TextSize = 30;
		close.TextColor3 = white;
		close.Font = Enum.Font.GothamBold;

		const avatar = new Instance("ImageLabel", card);
		avatar.Size = UDim2.fromOffset(84, 84);
		avatar.Position = UDim2.fromOffset(22, 51);
		avatar.BackgroundColor3 = slate;
		new Instance("UICorner", avatar).CornerRadius = new UDim(0.5, 0);
		new Instance("UIStroke", avatar).Color = cyan;
		const name = caption(card, "", 124, 65, 252, 23);
		const handle = caption(card, "", 124, 99, 252, 15, muted);
		const stat = (title: string, x: number, color: Color3) => {
			const box = new Instance("Frame", card);
			box.Position = UDim2.fromOffset(x, 154);
			box.Size = UDim2.fromOffset(172, 76);
			box.BackgroundColor3 = slate;
			new Instance("UICorner", box).CornerRadius = new UDim(0, 12);
			caption(box, title, 14, 9, 146, 14, muted);
			return caption(box, "", 14, 31, 146, 23, color);
		};
		const levels = stat("Levels completed", 20, Color3.fromRGB(255, 197, 50));
		const time = stat("Time played", 204, cyan);

		const outline = new Instance("Highlight");
		outline.Name = "ProfileHover";
		outline.FillTransparency = 1;
		outline.OutlineColor = white;
		outline.OutlineTransparency = 0;
		outline.DepthMode = Enum.HighlightDepthMode.Occluded;
		outline.Enabled = false;
		outline.Parent = world;
		let selected: Player | undefined;
		const hide = () => {
			selected = undefined;
			gui.Enabled = false;
			avatar.Image = "";
		};
		const refresh = () => {
			if (!selected) return;
			const count = selected.GetAttribute("CompletedLevels");
			levels.Text = typeIs(count, "number")
				? tostring(count)
				: selected.GetAttribute("RankSaveError") === true
				? "Unavailable"
				: "Loading…";
			const origin = selected.GetAttribute("PlaytimeOrigin");
			if (typeIs(origin, "number")) {
				const seconds = math.max(0, math.floor(world.GetServerTimeNow() - origin));
				time.Text = string.format("%dh %02dm", math.floor(seconds / 3600), math.floor(seconds / 60) % 60);
			} else time.Text = selected.GetAttribute("CurrencyError") === true ? "Unavailable" : "Loading…";
		};
		const pick = (point: Vector2) => {
			const model = characterAt(point);
			const player = model && players.GetPlayerFromCharacter(model);
			if (!player) return hide();
			selected = player;
			name.Text = player.DisplayName;
			handle.Text = "@" + player.Name;
			avatar.Image = `rbxthumb://type=AvatarHeadShot&id=${player.UserId}&w=180&h=180`;
			refresh();
			gui.Enabled = true;
		};
		close.Activated.Connect(hide);
		players.PlayerRemoving.Connect((player) => {
			if (player === selected) hide();
		});
		input.InputBegan.Connect((event, processed) => {
			if (processed) return;
			if (event.UserInputType === Enum.UserInputType.MouseButton1) pick(input.GetMouseLocation());
			if (event.KeyCode === Enum.KeyCode.ButtonB) hide();
		});
		input.TouchTap.Connect((points, processed) => {
			if (!processed && points.size() === 1) pick(points[0]);
		});
		game.GetService("RunService").RenderStepped.Connect(() => {
			const target = input.MouseEnabled && !selected ? characterAt(input.GetMouseLocation()) : undefined;
			if (outline.Adornee !== target) {
				outline.Adornee = target;
				outline.Enabled = target !== undefined;
			}
		});
		while (gui.Parent) {
			task.wait(1);
			refresh();
		}
	}
}
