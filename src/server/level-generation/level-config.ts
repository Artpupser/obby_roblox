import { LevelTheme } from "./sky-jungle";

export const levelConfig = {
	seed: 1345,
	moduleCount: 6,
	recipeId: "Beginner_01",
	recipeReference: true,
	theme: "SkyJungle" as LevelTheme,
	maxSearchAttempts: 10000,
	shortcutLandingInset: 1,
	gridSize: new Vector3(4, 4, 4),
	gridOrigin: new Vector3(0, 0, 2),
	debugVisualization: false,
};
