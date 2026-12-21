import { Controller, OnStart } from "@flamework/core";
import { h } from "../ui/components";
import { CurrencyHud } from "../ui/currency-hud";
import { mountUi } from "../ui/mount";

@Controller()
export class CurrencyController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		const gui = player.WaitForChild("PlayerGui");
		// CitadelHUDClient positions the Studio-owned wallet and its UIScale.
		const wallet = gui.WaitForChild("CurrencyHUD").WaitForChild("Balances");
		const coins = wallet.WaitForChild("Coins").WaitForChild("Amount");
		const diamonds = wallet.WaitForChild("Diamonds").WaitForChild("Amount");
		const invite = wallet.WaitForChild("InviteFriends");
		if (!coins.IsA("TextLabel") || !diamonds.IsA("TextLabel") || !invite.IsA("GuiButton")) return;
		mountUi(gui, h(CurrencyHud, { player, coins, diamonds, invite }));
	}
}
