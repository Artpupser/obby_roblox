import { Controller, OnStart } from "@flamework/core";
import { h } from "../ui/components";
import { mountUi } from "../ui/mount";
import { ProgressTower } from "../ui/progress-tower";

@Controller()
export class ProgressController implements OnStart {
	onStart() {
		const player = game.GetService("Players").LocalPlayer;
		const gui = player.WaitForChild("PlayerGui").WaitForChild("CitadelHUD", 10);
		if (!gui?.IsA("ScreenGui")) return;
		const header = gui.FindFirstChild("Header");
		const rail = gui.FindFirstChild("Progress");
		const zone = header?.FindFirstChild("Zone");
		const total = gui.GetAttribute("TotalStages");
		if (!header?.IsA("GuiObject") || !rail?.IsA("GuiObject") || !typeIs(total, "number") || total <= 0) return;

		// CitadelHUDClient still references these panels while managing the other controls.
		const preview = gui.FindFirstChild("ProgressTowerPreview");
		mountUi(gui, h(ProgressTower, { player, total, zone: zone?.IsA("TextLabel") ? zone.Text : "" }));
		if (preview?.IsA("Frame")) preview.Visible = false;
		header.Visible = false;
		rail.Visible = false;
	}
}
