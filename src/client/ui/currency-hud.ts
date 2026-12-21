import React from "@rbxts/react";
import { useEventListener } from "@rbxts/pretty-react-hooks";
import { h } from "./components";
import { useAttributeUpdates } from "./hooks";
import { FriendList } from "../friend-list";

interface CurrencyHudProps {
	player: Player;
	invite: GuiButton;
	coins: TextLabel;
	diamonds: TextLabel;
}

export function CurrencyHud({ player, invite, coins, diamonds }: CurrencyHudProps) {
	const [friendListOpen, setFriendListOpen] = React.useState(false);
	useEventListener(invite.Activated, () => setFriendListOpen(true));
	useAttributeUpdates(player, ["Coins", "Gems", "CurrencyError"]);
	const coinAmount = player.GetAttribute("Coins");
	const gemAmount = player.GetAttribute("Gems");
	const failed = player.GetAttribute("CurrencyError") === true;
	React.useEffect(() => {
		const format = (amount: AttributeValue | undefined) =>
			typeIs(amount, "number") ? tostring(amount) + (failed ? " !" : "") : failed ? "Unavailable" : "...";
		coins.Text = format(coinAmount);
		diamonds.Text = format(gemAmount);
	}, [coinAmount ?? false, gemAmount ?? false, failed, coins, diamonds]);

	return h(FriendList, { player, enabled: friendListOpen, onClose: () => setFriendListOpen(false) });
}
