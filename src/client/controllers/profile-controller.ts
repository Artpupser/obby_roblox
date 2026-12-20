import { Controller, OnStart } from "@flamework/core";
import { h } from "../ui/components";
import { mountUi } from "../ui/mount";
import { PlayerProfile } from "../ui/profile";

@Controller()
export class ProfileController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		mountUi(player.WaitForChild("PlayerGui"), h(PlayerProfile));
	}
}
