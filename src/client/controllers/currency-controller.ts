import { Controller, OnStart } from "@flamework/core";
import { h } from "../ui/components";
import { CurrencyHud } from "../ui/currency-hud";
import { mountUi } from "../ui/mount";

@Controller()
export class CurrencyController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		mountUi(player.WaitForChild("PlayerGui"), h(CurrencyHud, { player }));
	}
}
