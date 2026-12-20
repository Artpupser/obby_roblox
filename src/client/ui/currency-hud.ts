import React from "@rbxts/react";
import { Button, corner, h, Label, Screen, stroke } from "./components";
import { useAttributeUpdates, useScreenSize } from "./hooks";
import { colors } from "./theme";
import { hudScale } from "./layout";
import { FriendList } from "../friend-list";

interface CurrencyRowProps {
	player: Player;
	currency: "Coins" | "Gems";
	y: number;
	color: Color3;
}

const CurrencyRow = React.memo((props: CurrencyRowProps) => {
	useAttributeUpdates(props.player, [props.currency, "CurrencyError"]);
	const amount = props.player.GetAttribute(props.currency);
	const failed = props.player.GetAttribute("CurrencyError") === true;
	const coin = props.currency === "Coins";
	const iconSize = coin ? 24 : 20;
	return h(
		"frame",
		{
			key: props.currency,
			Position: UDim2.fromOffset(12, props.y),
			Size: UDim2.fromOffset(176, 46),
			BackgroundColor3: colors.hud,
			BackgroundTransparency: 0.08,
		},
		corner(14),
		h(
			"frame",
			{
				key: "Icon",
				AnchorPoint: new Vector2(0.5, 0.5),
				Position: new UDim2(0, 24, 0.5, 0),
				Size: UDim2.fromOffset(iconSize, iconSize),
				Rotation: coin ? 0 : 45,
				BackgroundColor3: props.color,
			},
			corner(coin ? 12 : 4),
			stroke(props.color.Lerp(colors.white, 0.55), 2),
		),
		h(Label, {
			text: failed && amount !== undefined ? props.currency + " ⚠" : props.currency,
			position: UDim2.fromOffset(46, 3),
			size: UDim2.fromOffset(122, 16),
			textSize: 13,
			color: props.color,
			align: Enum.TextXAlignment.Left,
		}),
		h(Label, {
			text: amount !== undefined ? tostring(amount) : failed ? "Unavailable" : "…",
			position: UDim2.fromOffset(46, 19),
			size: UDim2.fromOffset(122, 23),
			textSize: 20,
			align: Enum.TextXAlignment.Left,
			scaled: true,
		}),
	);
});

export function CurrencyHud({ player }: { player: Player }) {
	const [friendListOpen, setFriendListOpen] = React.useState(false);
	const [screenRef, size] = useScreenSize();
	return h(
		React.Fragment,
		{},
		h(
			Screen,
			{ name: "CurrencyHUD", screenRef },
			h(
				"frame",
				{
					key: "Balances",
					BackgroundTransparency: 1,
					Size: UDim2.fromOffset(188, 164),
				},
				h("uiscale", { Scale: hudScale(size.X, size.Y) }),
				h(CurrencyRow, { key: "Coins", player, currency: "Coins", color: colors.gold, y: 12 }),
				h(CurrencyRow, { key: "Gems", player, currency: "Gems", color: colors.cyan, y: 66 }),
				h(Button, {
					key: "InviteFriends",
					text: "+  Invite friends",
					position: UDim2.fromOffset(12, 120),
					size: UDim2.fromOffset(144, 44),
					background: colors.hud,
					transparency: 0.24,
					radius: 14,
					color: Color3.fromRGB(231, 234, 245),
					onActivated: () => setFriendListOpen(true),
				}),
			),
		),
		h(FriendList, { player, enabled: friendListOpen, onClose: () => setFriendListOpen(false) }),
	);
}
