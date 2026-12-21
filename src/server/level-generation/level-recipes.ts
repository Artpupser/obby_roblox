export interface RecipeSlot {
	reference: string;
	alternatives: string[];
}

export interface LevelRecipe {
	id: string;
	slots: RecipeSlot[];
}

export const levelRecipes: LevelRecipe[] = [
	{
		id: "Beginner_01",
		slots: [
			{ reference: "Module_Straight", alternatives: [] },
			{ reference: "Module_Up", alternatives: [] },
			{ reference: "Module_Zigzag", alternatives: ["Module_PrecisionJump"] },
			{ reference: "Module_Turn", alternatives: [] },
			{ reference: "Module_BalanceBeam", alternatives: [] },
			{ reference: "Module_Straight", alternatives: [] },
			{ reference: "Module_PrecisionJump", alternatives: ["Module_Zigzag"] },
			{ reference: "Module_Turn", alternatives: [] },
			{ reference: "Module_BalanceBeam", alternatives: [] },
			{ reference: "Module_PrecisionJump", alternatives: ["Module_Zigzag"] },
		],
	},
	{
		id: "Beginner_02",
		slots: [
			{ reference: "Module_Straight", alternatives: [] },
			{ reference: "Module_Up", alternatives: [] },
			{ reference: "Module_Zigzag", alternatives: [] },
			{ reference: "Module_Up", alternatives: [] },
			{ reference: "Module_Turn", alternatives: [] },
			{ reference: "Module_BalanceBeam", alternatives: [] },
			{ reference: "Module_Up", alternatives: [] },
			{ reference: "Module_PrecisionJump", alternatives: ["Module_Zigzag"] },
			{ reference: "Module_Straight", alternatives: [] },
			{ reference: "Module_Turn", alternatives: [] },
			{ reference: "Module_Up", alternatives: [] },
			{ reference: "Module_PrecisionJump", alternatives: ["Module_Zigzag"] },
		],
	},
];

export function getLevelRecipe(id: string): LevelRecipe {
	const matches = levelRecipes.filter((recipe) => recipe.id === id);
	assert(matches.size() === 1, `Unknown or duplicate level recipe: ${id}`);
	return matches[0];
}
