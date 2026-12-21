import React from "@rbxts/react";
import { Avatar, corner, h, Label, stroke } from "./components";
import { useAttributeUpdates } from "./hooks";

const amber = Color3.fromRGB(255, 168, 85);
const bronze = Color3.fromRGB(154, 96, 63);
const ink = Color3.fromRGB(34, 24, 27);
const cream = Color3.fromRGB(255, 233, 201);
const center = new Vector2(0.5, 0.5);

function caption(text: string, y: number, size: number, color: Color3) {
	return h(Label, {
		text,
		color,
		scaled: true,
		textSize: size,
		position: new UDim2(0, 4, y < 0 ? 1 : 0, y),
		size: new UDim2(1, -8, 0, size + 2),
	});
}

export function ProgressTower({ player, total, zone }: { player: Player; total: number; zone: string }) {
	useAttributeUpdates(player, ["CitadelStage", "CitadelComplete"]);
	const value = player.GetAttribute("CitadelStage");
	const stage = typeIs(value, "number") ? math.clamp(value, 0, total) : 0;
	const world = game.GetService("Workspace");
	useAttributeUpdates(world, ["CitadelHeightRange"]);
	const range = world.GetAttribute("CitadelHeightRange");
	const complete = player.GetAttribute("CitadelComplete") === true;
	const [height, setHeight] = React.useBinding(0);
	React.useEffect(() => {
		if (complete) {
			setHeight(1);
			return;
		}
		if (!typeIs(range, "Vector2") || range.Y <= range.X) return;
		let previous = -1;
		const connection = game.GetService("RunService").RenderStepped.Connect(() => {
			const character = player.Character;
			const humanoid = character?.FindFirstChildOfClass("Humanoid");
			const root = humanoid?.RootPart;
			if (!humanoid || !root) return;
			const leg =
				humanoid.RigType === Enum.HumanoidRigType.R6 ? character?.FindFirstChild("Left Leg") : undefined;
			const feet =
				root.Position.Y - root.Size.Y / 2 - humanoid.HipHeight - (leg?.IsA("BasePart") ? leg.Size.Y : 0);
			const fraction = math.clamp((feet - range.X) / (range.Y - range.X), 0, 0.999);
			if (fraction !== previous) {
				previous = fraction;
				setHeight(fraction);
			}
		});
		return () => connection.Disconnect();
	}, [player, range ?? false, complete]);
	return h(
		"frame",
		{
			key: "ProgressTower",
			AnchorPoint: new Vector2(1, 0.5),
			Position: new UDim2(1, -10, 0.45, 0),
			Size: UDim2.fromScale(0.16, 0.59),
			BackgroundColor3: ink,
			BackgroundTransparency: 0.08,
			BorderSizePixel: 0,
		},
		h("uisizeconstraint", { MinSize: new Vector2(76, 182), MaxSize: new Vector2(100, 430) }),
		corner(12),
		stroke(bronze, 2),
		caption(zone, 6, 12, amber),
		caption(complete ? "COMPLETE" : `STAGE ${stage}/${total}`, 22, 16, cream),
		h(
			"frame",
			{
				key: "Track",
				AnchorPoint: new Vector2(0.5, 0),
				Position: new UDim2(0.5, 0, 0, 65),
				Size: new UDim2(0, 8, 1, -122),
				BackgroundColor3: bronze,
				BorderSizePixel: 0,
			},
			h("frame", {
				key: "Fill",
				AnchorPoint: new Vector2(0, 1),
				Position: UDim2.fromScale(0, 1),
				Size: height.map((f) => UDim2.fromScale(1, f)),
				BackgroundColor3: amber,
				BorderSizePixel: 0,
			}),
			h(
				"frame",
				{
					key: "Finish",
					AnchorPoint: center,
					Position: UDim2.fromScale(0.5, 0),
					Size: UDim2.fromOffset(14, 14),
					Rotation: 45,
					BackgroundColor3: cream,
					BorderSizePixel: 0,
				},
				corner(2),
				stroke(amber, 2),
			),
			h(
				"frame",
				{
					key: "Start",
					AnchorPoint: center,
					Position: UDim2.fromScale(0.5, 1),
					Size: UDim2.fromOffset(16, 16),
					BackgroundColor3: amber,
					BorderSizePixel: 0,
				},
				corner(8),
			),
			h(
				"frame",
				{
					key: "Head",
					AnchorPoint: center,
					Position: height.map((f) => UDim2.fromScale(0.5, 1 - f)),
					Size: UDim2.fromOffset(38, 38),
					BackgroundColor3: ink,
					BorderSizePixel: 0,
					ZIndex: 2,
				},
				corner(19),
				stroke(amber, 2),
				h(Avatar, { userId: player.UserId, position: UDim2.fromOffset(2, 2), size: 34 }),
			),
		),
		h("textlabel", {
			key: "Percent",
			Position: new UDim2(0, 0, 1, -32),
			Size: new UDim2(1, 0, 0, 24),
			BackgroundTransparency: 1,
			Font: Enum.Font.GothamBold,
			TextSize: 22,
			TextColor3: amber,
			Text: height.map((f) => `${math.floor(f * 100)}%`),
		}),
	);
}
