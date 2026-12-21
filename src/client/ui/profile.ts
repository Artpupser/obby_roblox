import React from "@rbxts/react";
import { useEventListener, useInterval } from "@rbxts/pretty-react-hooks";
import { Avatar, Button, corner, h, Label, ModalPanel, Screen, stroke } from "./components";
import { useAttributeUpdates, useScreenSize } from "./hooks";
import { fitScale } from "./layout";
import { citadel, colors } from "./theme";

const players = game.GetService("Players");
const input = game.GetService("UserInputService");
const world = game.GetService("Workspace");
const { amber, bronze, cream } = citadel;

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

function caption(text: string, x: number, y: number, width: number, textSize: number, color = colors.white) {
	return h(Label, {
		text,
		position: UDim2.fromOffset(x, y),
		size: UDim2.fromOffset(width, textSize + 8),
		textSize,
		color,
		align: Enum.TextXAlignment.Left,
		truncate: true,
	});
}

function profileStat(title: string, value: string, x: number, color: Color3) {
	return h(
		"frame",
		{
			key: title,
			Position: UDim2.fromOffset(x, 154),
			Size: UDim2.fromOffset(172, 76),
			BackgroundColor3: citadel.row,
		},
		corner(12),
		stroke(bronze),
		caption(title, 14, 9, 146, 14, cream),
		caption(value, 14, 31, 146, 23, color),
	);
}

export function PlayerProfile() {
	const [selected, setSelected] = React.useState<Player>();
	const [screenRef, size] = useScreenSize();
	const outline = React.useRef<Highlight>();
	const [, setMinute] = React.useState(0);
	useAttributeUpdates(selected, ["CompletedLevels", "RankSaveError", "PlaytimeOrigin", "CurrencyError"]);

	React.useEffect(() => {
		const highlight = new Instance("Highlight");
		highlight.Name = "ProfileHover";
		highlight.FillTransparency = 1;
		highlight.OutlineColor = colors.white;
		highlight.OutlineTransparency = 0;
		highlight.DepthMode = Enum.HighlightDepthMode.Occluded;
		highlight.Enabled = false;
		highlight.Parent = world;
		outline.current = highlight;
		return () => {
			outline.current = undefined;
			highlight.Destroy();
		};
	}, []);

	const hide = () => setSelected(undefined);
	const pick = (point: Vector2) => {
		const model = characterAt(point);
		setSelected(model && players.GetPlayerFromCharacter(model));
	};
	useEventListener(players.PlayerRemoving, (player) => {
		if (player === selected) hide();
	});
	useEventListener(input.InputBegan, (event, processed) => {
		if (processed) return;
		if (event.UserInputType === Enum.UserInputType.MouseButton1) pick(input.GetMouseLocation());
		if (event.KeyCode === Enum.KeyCode.ButtonB || event.KeyCode === Enum.KeyCode.Escape) hide();
	});
	useEventListener(input.TouchTap, (points, processed) => {
		if (!processed && points.size() === 1) pick(points[0]);
	});

	// Hover does not need a raycast every rendered frame. While a profile is
	// open it is cleared and the interval is stopped.
	React.useEffect(() => {
		if (selected && outline.current) {
			outline.current.Adornee = undefined;
			outline.current.Enabled = false;
		}
	}, [selected ?? false]);
	useInterval(
		() => {
			const highlight = outline.current;
			if (!highlight) return;
			const target = input.MouseEnabled ? characterAt(input.GetMouseLocation()) : undefined;
			if (highlight.Adornee !== target) {
				highlight.Adornee = target;
				highlight.Enabled = target !== undefined;
			}
		},
		selected ? undefined : 0.1,
	);

	const count = selected?.GetAttribute("CompletedLevels");
	const origin = selected?.GetAttribute("PlaytimeOrigin");
	const seconds = typeIs(origin, "number") ? math.max(0, math.floor(world.GetServerTimeNow() - origin)) : undefined;
	// Only the displayed minute can cause a playtime update; no closed-modal loop.
	useInterval(
		() => {
			if (typeIs(origin, "number")) setMinute(math.floor(math.max(0, world.GetServerTimeNow() - origin) / 60));
		},
		selected && typeIs(origin, "number") ? 1 : undefined,
	);

	const levels = typeIs(count, "number")
		? tostring(count)
		: selected?.GetAttribute("RankSaveError") === true
		? "Unavailable"
		: "Loading…";
	const time =
		seconds !== undefined
			? string.format("%dh %02dm", math.floor(seconds / 3600), math.floor(seconds / 60) % 60)
			: selected?.GetAttribute("CurrencyError") === true
			? "Unavailable"
			: "Loading…";

	return h(
		Screen,
		{ name: "PlayerProfile", enabled: selected !== undefined, order: 10, screenRef },
		h(
			ModalPanel,
			{
				width: 396,
				height: 250,
				scale: fitScale(size.X, size.Y, 396, 250, 1.2),
				radius: 20,
				outline: true,
				background: citadel.panel,
				outlineColor: bronze,
			},
			caption("PLAYER PROFILE", 22, 14, 240, 14, amber),
			h(Button, {
				text: "×",
				size: UDim2.fromOffset(44, 44),
				position: UDim2.fromOffset(346, 4),
				transparency: 1,
				textSize: 30,
				color: colors.white,
				font: Enum.Font.GothamBold,
				onActivated: hide,
			}),
			h(Avatar, {
				userId: selected?.UserId,
				position: UDim2.fromOffset(22, 51),
				size: 84,
				imageSize: 180,
				outlineColor: amber,
				outline: true,
			}),
			caption(selected?.DisplayName ?? "", 124, 65, 252, 23),
			caption(selected ? "@" + selected.Name : "", 124, 99, 252, 15, cream),
			profileStat("Levels completed", levels, 20, amber),
			profileStat("Time played", time, 204, amber),
		),
	);
}
