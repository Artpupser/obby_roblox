import { Controller, OnStart } from "@flamework/core";

import { attachFriendList } from "../friend-list";

function addInviteButton(panel: Frame, player: Player) {
	const button = new Instance("TextButton", panel);
	button.Name = "InviteFriends";
	button.Position = UDim2.fromOffset(12, 120);
	button.Size = UDim2.fromOffset(144, 44);
	button.BackgroundColor3 = Color3.fromRGB(25, 23, 49);
	button.BackgroundTransparency = 0.24;
	button.Font = Enum.Font.GothamMedium;
	button.TextSize = 15;
	button.TextColor3 = Color3.fromRGB(231, 234, 245);
	button.Text = "+  Invite friends";
	new Instance("UICorner", button).CornerRadius = new UDim(0, 14);

	attachFriendList(button, player);
}

@Controller()
export class CurrencyController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		const gui = new Instance("ScreenGui");
		gui.AutoLocalize = false;
		gui.Name = "CurrencyHUD";
		gui.ResetOnSpawn = false;
		gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets;

		const panel = new Instance("Frame");
		panel.Name = "Balances";
		panel.BackgroundTransparency = 1;
		panel.Size = UDim2.fromOffset(188, 164);
		panel.Parent = gui;
		const scale = new Instance("UIScale", panel);
		const resize = () => {
			const size = gui.AbsoluteSize;
			const ratio = math.min(size.X / 1280, size.Y / 720);
			scale.Scale = math.clamp(math.sqrt(ratio), 0.85, 1.5);
		};

		const addRow = (key: "Coins" | "Gems", title: string, color: Color3, y: number) => {
			const row = new Instance("Frame");
			row.Name = key;
			row.Position = UDim2.fromOffset(12, y);
			row.Size = UDim2.fromOffset(176, 46);
			row.BackgroundColor3 = Color3.fromRGB(25, 23, 49);
			row.BackgroundTransparency = 0.08;
			new Instance("UICorner", row).CornerRadius = new UDim(0, 14);
			row.Parent = panel;

			const icon = new Instance("Frame");
			icon.AnchorPoint = new Vector2(0.5, 0.5);
			icon.Position = new UDim2(0, 24, 0.5, 0);
			const coin = key === "Coins";
			const size = coin ? 24 : 20;
			icon.Size = UDim2.fromOffset(size, size);
			icon.Rotation = coin ? 0 : 45;
			icon.BackgroundColor3 = color;
			new Instance("UICorner", icon).CornerRadius = new UDim(0, coin ? 12 : 4);
			const rim = new Instance("UIStroke", icon);
			rim.Color = color.Lerp(Color3.fromRGB(255, 255, 255), 0.55);
			rim.Thickness = 2;
			icon.Parent = row;

			const label = new Instance("TextLabel");
			label.BackgroundTransparency = 1;
			label.TextXAlignment = Enum.TextXAlignment.Left;
			label.Position = UDim2.fromOffset(46, 3);
			label.Size = UDim2.fromOffset(122, 16);
			label.Font = Enum.Font.GothamBold;
			label.TextSize = 13;
			label.TextColor3 = color;
			label.Text = title;
			label.Parent = row;

			const value = label.Clone();
			value.Position = UDim2.fromOffset(46, 19);
			value.Size = UDim2.fromOffset(122, 23);
			value.TextColor3 = Color3.fromRGB(255, 255, 255);
			value.TextScaled = true;
			new Instance("UITextSizeConstraint", value).MaxTextSize = 20;
			value.Parent = row;

			const refresh = () => {
				const amount = player.GetAttribute(key);
				const failed = player.GetAttribute("CurrencyError") === true;
				label.Text = failed && amount !== undefined ? title + " ⚠" : title;
				value.Text = amount !== undefined ? tostring(amount) : failed ? "Unavailable" : "…";
			};
			player.GetAttributeChangedSignal(key).Connect(refresh);
			player.GetAttributeChangedSignal("CurrencyError").Connect(refresh);
			refresh();
		};
		addRow("Coins", "Coins", Color3.fromRGB(255, 197, 50), 12);
		addRow("Gems", "Gems", Color3.fromRGB(85, 229, 255), 66);
		addInviteButton(panel, player);
		gui.Parent = player.WaitForChild("PlayerGui");
		gui.GetPropertyChangedSignal("AbsoluteSize").Connect(resize);
		resize();
	}
}
