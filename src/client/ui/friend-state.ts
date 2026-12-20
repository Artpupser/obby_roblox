// Display state is kept separate from Roblox's asynchronous social API.
export function friendRowState(id: number, here: boolean, invited: boolean, pending: number | undefined) {
	return {
		status: here ? "In game" : invited ? "Invited" : pending === id ? "Checking…" : "Invite",
		disabled: here || invited || pending !== undefined,
	};
}

export function friendListStatus(loading: boolean, failed: boolean, total: number, matched: number, limit: number) {
	if (loading) return "Loading friends…";
	if (failed) return "Couldn't load friends · Retry";
	if (matched > limit) return "Show more";
	if (matched === 0) return total === 0 ? "No friends to invite" : "No matching friends";
	return "";
}
