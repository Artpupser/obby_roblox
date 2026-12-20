import React from "@rbxts/react";
import { useEventListener, useInterval } from "@rbxts/pretty-react-hooks";
import { periods, RankRow } from "shared/leaderboard";
import { Button, corner, h, Label } from "./components";
import { colors } from "./theme";

const http = game.GetService("HttpService");

function boardLabel(
	text: string,
	x: number,
	y: number,
	width: number,
	height: number,
	size = 22,
	color = colors.light,
	align: Enum.TextXAlignment = Enum.TextXAlignment.Center,
) {
	return h(Label, {
		text,
		position: UDim2.fromOffset(x, y),
		size: UDim2.fromOffset(width, height),
		textSize: size,
		color,
		align,
		truncate: align === Enum.TextXAlignment.Left,
	});
}

interface RankProps {
	id: number;
	name: string;
	score: number;
	rank: number;
	localPlayer: boolean;
}

const RankLine = React.memo((row: RankProps) =>
	h(
		"frame",
		{
			Size: UDim2.fromOffset(548, 48),
			LayoutOrder: row.rank,
			BackgroundColor3: row.localPlayer ? colors.localRank : colors.slate,
		},
		corner(),
		boardLabel(tostring(row.rank), 0, 0, 90, 48, 22, row.rank <= 3 ? colors.gold : colors.cyan),
		boardLabel(row.name, 102, 0, 320, 48, 22, colors.light, Enum.TextXAlignment.Left),
		boardLabel(tostring(row.score), 425, 0, 110, 48, 22, colors.gold),
	),
);

// Decode once per changed snapshot, and protect the UI from malformed data.
function decodeRanks(data: string): RankRow[] | undefined {
	if (data === "") return [];
	const [ok, decoded] = pcall(() => http.JSONDecode(data));
	if (!ok || !typeIs(decoded, "table")) return undefined;
	const result: RankRow[] = [];
	const seen = new Set<number>();
	for (const item of decoded as unknown[]) {
		if (
			!typeIs(item, "table") ||
			!("id" in item) ||
			!("name" in item) ||
			!("score" in item) ||
			!typeIs(item.id, "number") ||
			!typeIs(item.name, "string") ||
			!typeIs(item.score, "number")
		)
			return undefined;
		if (seen.has(item.id)) continue;
		seen.add(item.id);
		result.push({ id: item.id, name: item.name, score: item.score });
		if (result.size() >= 100) break;
	}
	return result;
}

interface LeaderboardProps {
	player: Player;
	board: Part;
	snapshots: StringValue[];
}

export function Leaderboard({ player, board, snapshots }: LeaderboardProps) {
	const [selected, setSelected] = React.useState(0);
	const [, setRevision] = React.useState(0);
	const [, setPeriodKey] = React.useState(periods(os.time()).join("|"));
	const scrollRef = React.useRef<ScrollingFrame>();

	const snapshot = snapshots[selected];
	const update = () => setRevision((value) => value + 1);
	// React updates only on relevant server changes, not once per second.
	useEventListener(snapshot.GetPropertyChangedSignal("Value"), update);
	useEventListener(snapshot.GetAttributeChangedSignal("Period"), update);
	useEventListener(snapshot.GetAttributeChangedSignal("Updated"), update);
	useEventListener(snapshot.GetAttributeChangedSignal("Failed"), update);
	// A string identical to the last period is ignored by React until rollover.
	useInterval(() => setPeriodKey(periods(os.time()).join("|")), 1);

	const period = periods(os.time())[selected];
	const ready = snapshot.GetAttribute("Period") === period;
	const failed = snapshot.GetAttribute("Failed") === true;
	const updated = snapshot.GetAttribute("Updated");
	const data = ready ? snapshot.Value : "";
	const rows = React.useMemo(() => decodeRanks(data), [data]);
	const status = failed
		? "Update failed • Retrying…"
		: rows === undefined
		? "Invalid ranking data • Retrying…"
		: ready && typeIs(updated, "number")
		? os.date("!Updated at %H:%M UTC", updated)
		: "Loading…";
	const chooseTab = (index: number) => {
		setSelected(index);
		if (scrollRef.current) scrollRef.current.CanvasPosition = Vector2.zero;
	};
	return h(
		"surfacegui",
		{
			key: "GlobalLeaderboard",
			Adornee: board,
			Face: Enum.NormalId.Back,
			SizingMode: Enum.SurfaceGuiSizingMode.FixedSize,
			CanvasSize: new Vector2(600, 700),
			AutoLocalize: false,
			LightInfluence: 0,
			Active: true,
			ResetOnSpawn: false,
		},
		h(
			"frame",
			{ Size: UDim2.fromScale(1, 1), BackgroundColor3: colors.dark, BorderSizePixel: 0 },
			boardLabel("TOP 100   /   LEVELS", 0, 10, 600, 60, 35, colors.gold),
			["Weekly", "Monthly"].map((title, index) =>
				h(Button, {
					key: title,
					text: title,
					position: UDim2.fromOffset(18 + index * 288, 78),
					size: UDim2.fromOffset(276, 54),
					font: Enum.Font.GothamBold,
					textSize: 24,
					background: selected === index ? colors.cyan : colors.slate,
					color: selected === index ? colors.dark : colors.white,
					onActivated: () => chooseTab(index),
				}),
			),
			boardLabel("Rank", 18, 140, 90, 35, 18, colors.cyan),
			boardLabel("Player", 120, 140, 180, 35, 18, colors.light, Enum.TextXAlignment.Left),
			boardLabel("Completed", 430, 140, 140, 35, 18, colors.cyan),
			h(
				"scrollingframe",
				{
					key: "RankRows",
					ref: scrollRef,
					Position: UDim2.fromOffset(18, 180),
					Size: UDim2.fromOffset(564, 460),
					BackgroundTransparency: 1,
					BorderSizePixel: 0,
					ScrollBarThickness: 10,
					ScrollBarImageColor3: colors.cyan,
					ScrollingDirection: Enum.ScrollingDirection.Y,
					Selectable: true,
					AutomaticCanvasSize: Enum.AutomaticSize.Y,
					CanvasSize: UDim2.fromOffset(0, 0),
				},
				h("uilistlayout", { SortOrder: Enum.SortOrder.LayoutOrder, Padding: new UDim(0, 4) }),
				(rows ?? []).map((row, index) =>
					h(RankLine, {
						key: tostring(row.id),
						id: row.id,
						name: row.name,
						score: row.score,
						rank: index + 1,
						localPlayer: row.id === player.UserId,
					}),
				),
			),
			boardLabel(ready && rows?.isEmpty() ? "No levels completed yet" : "", 0, 335, 600, 50),
			boardLabel(status, 0, 650, 600, 35, 18),
		),
	);
}
