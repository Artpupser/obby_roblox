export interface RankRow {
	id: number;
	name: string;
	score: number;
}

export function periods(time: number) {
	// Unix epoch started on Thursday. Weeks start on Monday at midnight UTC.
	return [`Week_${math.floor((time + 3 * 86400) / 604800)}`, os.date("!Month_%Y_%m", time)];
}
