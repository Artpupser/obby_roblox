import React from "@rbxts/react";
import ReactRoblox from "@rbxts/react-roblox";
import { Janitor } from "@rbxts/janitor";

// One isolated React root per controller; portals place GUIs directly in PlayerGui.
export function mountUi(target: Instance, element: React.ReactNode, onUnmount?: () => void) {
	const container = new Instance("Folder");
	const root = ReactRoblox.createRoot(container);
	const janitor = new Janitor();
	let disposed = false;

	const dispose = () => {
		if (disposed) return;
		disposed = true;
		janitor.Destroy();
	};
	janitor.Add(target.Destroying.Connect(dispose));
	janitor.Add(() => {
		root.unmount();
		container.Destroy();
		onUnmount?.();
	}, true);
	root.render(ReactRoblox.createPortal(element, target));
	return dispose;
}
