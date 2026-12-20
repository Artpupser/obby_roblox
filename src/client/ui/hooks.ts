import React from "@rbxts/react";
import { Janitor } from "@rbxts/janitor";

export function useScreenSize() {
	const screen = React.useRef<ScreenGui>();
	const [size, setSize] = React.useState(new Vector2(1280, 720));

	React.useEffect(() => {
		const gui = screen.current;
		if (!gui) return;
		const update = () => {
			const measured = gui.AbsoluteSize;
			if (measured.X > 0 && measured.Y > 0) setSize(measured);
		};
		const connection = gui.GetPropertyChangedSignal("AbsoluteSize").Connect(update);
		update();
		return () => connection.Disconnect();
	}, []);
	return $tuple(screen, size);
}

// Subscribe only to the attributes needed by a component; a player can change.
export function useAttributeUpdates(instance: Instance | undefined, names: readonly string[]) {
	const [, setRevision] = React.useState(0);
	React.useEffect(() => {
		if (!instance) return;
		const janitor = new Janitor();
		for (const name of names) {
			janitor.Add(instance.GetAttributeChangedSignal(name).Connect(() => setRevision((value) => value + 1)));
		}
		setRevision((value) => value + 1);
		return () => janitor.Destroy();
	}, [instance ?? false, ...names]);
}
