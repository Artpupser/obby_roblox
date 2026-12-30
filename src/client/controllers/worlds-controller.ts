import { Controller, OnStart } from "@flamework/core";
import React from "@rbxts/react";
import { Button, corner, h, Label, ModalPanel, Screen, stroke } from "../ui/components";
import { useScreenSize } from "../ui/hooks";
import { fitScale } from "../ui/layout";
import { mountUi } from "../ui/mount";
import { citadel } from "../ui/theme";

const worlds = [
	{
		id: "SkyJungle",
		name: "Sky Jungle",
		description: "Jump between floating islands high above the jungle canopy.",
		color: Color3.fromHex("81E6B0"),
	},
	{
		id: "Ironworks",
		name: "Ironworks",
		description: "Follow the steel beams through a towering industrial skyline.",
		color: citadel.amber,
	},
	{
		id: "FrostPeaks",
		name: "Frost Peaks",
		description: "Cross icy ledges on your way to the snow-covered summit.",
		color: Color3.fromHex("8BDBFF"),
	},
	{
		id: "PrismRun",
		name: "Prism Run",
		description: "Leap across a trail of glowing prisms in a sky full of color.",
		color: Color3.fromHex("D7ADFF"),
	},
];

type World = typeof worlds[number];
const difficulties = [
	["Beginner", "8AE6B0"],
	["Easy", "80D9FF"],
	["Intermediate", "FFDA79"],
	["Advanced", "FFA36F"],
	["Expert", "FF8895"],
] as const;

function WorldDetails(props: {
	world: World;
	width: number;
	level?: string;
	onChoose: (level: string) => void;
	onBack: () => void;
}) {
	const { world, width } = props;
	const left = math.floor((width - 48) * 0.5);
	const right = width - 48 - left;
	return h(
		React.Fragment,
		{},
		h(Button, {
			text: "‹ Back",
			position: UDim2.fromOffset(14, 12),
			size: UDim2.fromOffset(72, 40),
			background: citadel.row,
			color: citadel.cream,
			onActivated: props.onBack,
		}),
		h(Label, {
			text: world.name,
			position: UDim2.fromOffset(90, 12),
			size: UDim2.fromOffset(width - 150, 40),
			textSize: 22,
			color: world.color,
		}),
		h(
			"imagelabel",
			{
				key: "Preview",
				Image: "",
				BackgroundColor3: citadel.row,
				Position: UDim2.fromOffset(16, 66),
				Size: UDim2.fromOffset(left, 148),
				ScaleType: Enum.ScaleType.Crop,
			},
			corner(12),
			stroke(world.color),
			h("uigradient", {
				Rotation: 60,
				Color: new ColorSequence(world.color.Lerp(citadel.row, 0.68), citadel.row),
			}),
			h(Label, {
				text: "◇",
				textSize: 50,
				color: world.color,
				position: UDim2.fromOffset(0, 30),
				size: UDim2.fromOffset(left, 54),
			}),
			h(Label, {
				text: "Preview coming soon",
				textSize: 14,
				color: citadel.cream,
				position: UDim2.fromOffset(0, 88),
				size: UDim2.fromOffset(left, 24),
			}),
		),
		h("textlabel", {
			Text: world.description,
			TextWrapped: true,
			TextXAlignment: Enum.TextXAlignment.Left,
			TextYAlignment: Enum.TextYAlignment.Top,
			Font: Enum.Font.GothamMedium,
			TextSize: 15,
			TextColor3: citadel.cream,
			BackgroundTransparency: 1,
			Position: UDim2.fromOffset(16, 226),
			Size: UDim2.fromOffset(left, 94),
		}),
		h(Label, {
			text: "Difficulty",
			align: Enum.TextXAlignment.Left,
			position: UDim2.fromOffset(left + 32, 62),
			size: UDim2.fromOffset(right, 24),
			textSize: 17,
			color: citadel.cream,
		}),
		...difficulties.map(([level, hex], index) => {
			const active = props.level === level;
			const color = Color3.fromHex(hex);
			return h(
				"textbutton",
				{
					key: level,
					Position: UDim2.fromOffset(left + 32, 94 + index * 47),
					Size: UDim2.fromOffset(right, 40),
					BackgroundColor3: active ? color : citadel.row,
					TextColor3: active ? citadel.panel : color,
					Font: Enum.Font.GothamBold,
					TextSize: 15,
					Text: tostring(index + 1) + ". " + level + (active ? " ✓" : ""),
					Event: { Activated: () => props.onChoose(level) },
				},
				corner(9),
				stroke(color),
			);
		}),
	);
}

function Worlds({ trigger }: { trigger: GuiButton }) {
	const [screen, size] = useScreenSize();
	const [open, setOpen] = React.useState(false);
	const [detail, setDetail] = React.useState<World>();
	const [choice, setChoice] = React.useState<{ id: string; level: string }>();
	const width = detail ? math.clamp(size.X - 24, 380, 560) : 400;
	const height = detail ? 340 : 314;
	const [selected, selectWorld] = React.useState<string>();
	const [missing, setMissing] = React.useState(false);
	const [sign, setSign] = React.useState<BasePart>();
	React.useEffect(() => {
		const connection = trigger.Activated.Connect(() => {
			setDetail(undefined);
			setMissing(false);
			setOpen((value) => !value);
		});
		return () => connection.Disconnect();
	}, [trigger]);

	const current = worlds.find((world) => world.id === selected);
	return h(
		React.Fragment,
		{},
		sign && current
			? h(
					"billboardgui",
					{
						Adornee: sign,
						AlwaysOnTop: true,
						Size: UDim2.fromOffset(150, 44),
						StudsOffsetWorldSpace: new Vector3(0, 3, 0),
						ResetOnSpawn: false,
					},
					h(Label, {
						text: current.name + " ▼",
						color: current.color,
						position: UDim2.fromOffset(0, 0),
						size: UDim2.fromScale(1, 1),
						textSize: 18,
					}),
			  )
			: undefined,
		h(
			Screen,
			{ name: "Worlds", enabled: open, screenRef: screen, order: 20 },
			h(Button, {
				text: "",
				size: UDim2.fromScale(1, 1),
				background: citadel.panel,
				transparency: 0.4,
				onActivated: () => setOpen(false),
			}),
			h(
				ModalPanel,
				{
					width,
					height,
					scale: fitScale(size.X, size.Y, width, height),
					background: citadel.panel,
					outline: true,
					outlineColor: citadel.bronze,
				},
				h(Label, {
					text: detail ? "" : "Worlds",
					position: UDim2.fromOffset(20, 12),
					size: UDim2.fromOffset(280, 32),
					textSize: 25,
					color: citadel.cream,
					align: Enum.TextXAlignment.Left,
				}),
				h(Button, {
					text: "×",
					position: UDim2.fromOffset(width - 54, 12),
					size: UDim2.fromOffset(40, 40),
					background: citadel.row,
					color: citadel.cream,
					textSize: 26,
					onActivated: () => setOpen(false),
				}),
				detail
					? h(WorldDetails, {
							world: detail,
							width,
							level: choice?.id === detail.id ? choice.level : undefined,
							onChoose: (level: string) => setChoice({ id: detail.id, level }),
							onBack: () => setDetail(undefined),
					  })
					: h(
							React.Fragment,
							{},
							h(Label, {
								text: missing
									? "Portal unavailable. Try again shortly."
									: "Select a world to choose its difficulty.",
								position: UDim2.fromOffset(20, 45),
								size: UDim2.fromOffset(320, 22),
								color: citadel.muted,
								align: Enum.TextXAlignment.Left,
							}),
							...worlds.map((world, index) =>
								h(
									"textbutton",
									{
										key: world.id,
										Text: "",
										BackgroundColor3: citadel.row,
										Size: UDim2.fromOffset(360, 48),
										Position: UDim2.fromOffset(20, 78 + index * 56),
										Event: {
											Activated: () => {
												setMissing(false);
												setDetail(world);
											},
										},
									},
									corner(10),
									stroke(choice?.id === world.id ? world.color : citadel.bronze),
									h(Label, {
										text: world.name,
										color: world.color,
										textSize: 18,
										align: Enum.TextXAlignment.Left,
										position: UDim2.fromOffset(16, 0),
										size: UDim2.fromOffset(132, 48),
									}),
									h(Label, {
										text: choice?.id === world.id ? choice.level + " ›" : "›",
										color: citadel.cream,
										position: UDim2.fromOffset(148, 0),
										size: UDim2.fromOffset(117, 48),
									}),
									h(Button, {
										text: selected === world.id ? "Clear" : "Mark",
										position: UDim2.fromOffset(272, 5),
										size: UDim2.fromOffset(80, 38),
										background: citadel.panel,
										color: citadel.muted,
										onActivated: () => {
											const target = game
												.GetService("Workspace")
												.FindFirstChild("FloatingLobby")
												?.FindFirstChild("WorldPortals")
												?.FindFirstChild(world.id)
												?.FindFirstChild("WorldSign");
											if (selected !== world.id && !target?.IsA("BasePart")) {
												setMissing(true);
												return;
											}
											setSign(
												selected !== world.id && target?.IsA("BasePart") ? target : undefined,
											);
											selectWorld(selected === world.id ? undefined : world.id);
											setOpen(false);
										},
									}),
								),
							),
					  ),
			),
		),
	);
}

@Controller()
export class WorldsController implements OnStart {
	onStart() {
		const gui = game.GetService("Players").LocalPlayer.WaitForChild("PlayerGui");
		const trigger = gui.WaitForChild("CitadelHUD", 10)?.WaitForChild("Menu", 10)?.WaitForChild("Worlds", 10);
		if (trigger?.IsA("GuiButton")) mountUi(gui, h(Worlds, { trigger }));
	}
}
