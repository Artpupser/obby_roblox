import { OnStart, Service } from "@flamework/core";
import { periods, RankRow } from "shared/leaderboard";

const players = game.GetService("Players");
const stores = game.GetService("DataStoreService");
const tags = game.GetService("CollectionService");
const prefix = game.GetService("RunService").IsStudio() ? "ObbyStudio_v1" : "Obby_v1";
interface Progress {
	stage: number;
	scores: Record<string, number>;
}
interface Completion {
	stage: number;
	time: number;
}

function rankings(period: string) {
	return stores.GetOrderedDataStore(prefix + "_Ranks", period);
}

@Service()
export class LeaderboardService implements OnStart {
	private readonly sessions = new Map<Player, Completion[]>();
	private readonly active = new Set<Player>();
	private closing = false;

	onStart() {
		const folder = new Instance("Folder", game.GetService("ReplicatedStorage"));
		folder.Name = "GlobalRanks";
		for (const index of [0, 1]) {
			const snapshot = new Instance("StringValue", folder);
			snapshot.Name = tostring(index);
			task.spawn(() => {
				while (!this.closing) {
					const period = periods(os.time())[index];
					const [ok, result] = pcall(() => this.readRanks(period));
					if (ok) {
						snapshot.Value = game.GetService("HttpService").JSONEncode(result);
						snapshot.SetAttribute("Period", period);
						snapshot.SetAttribute("Updated", os.time());
					} else warn("Rank refresh failed", result);
					snapshot.SetAttribute("Failed", !ok);
					for (let i = 0; i < (ok ? 60 : 15) && periods(os.time())[index] === period; i++) task.wait(1);
				}
			});
		}

		const connections = new Map<Instance, RBXScriptConnection>();
		const bind = (part: Instance) => {
			if (!part.IsA("BasePart") || connections.has(part)) return;
			connections.set(
				part,
				part.Touched.Connect((hit) => {
					const character = hit.Parent;
					const player = character?.IsA("Model") ? players.GetPlayerFromCharacter(character) : undefined;
					const root = character?.FindFirstChild("HumanoidRootPart");
					const level = part.GetAttribute("Level");
					if (!player || !root?.IsA("BasePart") || !typeIs(level, "number")) return;
					if ((character?.FindFirstChildOfClass("Humanoid")?.Health ?? 0) <= 0) return;
					const pos = part.CFrame.PointToObjectSpace(root.Position);
					if (
						math.abs(pos.X) > part.Size.X / 2 + 5 ||
						math.abs(pos.Z) > part.Size.Z / 2 + 5 ||
						math.abs(pos.Y) > part.Size.Y / 2 + 7
					)
						return;
					this.completeLevel(player, level);
				}),
			);
		};
		tags.GetInstanceAddedSignal("LevelFinish").Connect(bind);
		tags.GetInstanceRemovedSignal("LevelFinish").Connect((part) => {
			connections.get(part)?.Disconnect();
			connections.delete(part);
		});
		for (const part of tags.GetTagged("LevelFinish")) bind(part);
		game.BindToClose(() => {
			this.closing = true;
			while (!this.active.isEmpty()) task.wait();
		});
		players.PlayerAdded.Connect((player) => this.run(player));
		for (const player of players.GetPlayers()) task.spawn(() => this.run(player));
	}

	public completeLevel(player: Player, level: number) {
		const queue = this.sessions.get(player);
		const current = player.GetAttribute("CompletedLevels");
		if (this.closing || !queue || !typeIs(current, "number") || level !== current + 1) return false;
		queue.push({ stage: level, time: os.time() });
		player.SetAttribute("CompletedLevels", level);
		return true;
	}

	private run(player: Player) {
		if (this.active.has(player) || this.closing) return;
		this.active.add(player);
		const queue: Completion[] = [];
		let loaded = false;
		let pending: Progress | undefined;
		let failures = 0;
		const key = tostring(player.UserId);
		while (!this.closing || pending || !queue.isEmpty()) {
			const leaving = this.closing || player.Parent !== players;
			if (leaving && queue.isEmpty() && !pending) break;
			const [ok, reason] = pcall(() => {
				const store = stores.GetDataStore(prefix + "_Progress");
				if (!loaded) {
					const [record] = store.GetAsync<Progress>(key);
					player.SetAttribute("CompletedLevels", record?.stage ?? 0);
					this.sessions.set(player, queue);
					loaded = true;
					pending = record;
				}
				if (!queue.isEmpty()) {
					const batch = [...queue];
					const [saved] = store.UpdateAsync<Progress, Progress>(key, (old) => {
						const progress = old ?? { stage: 0, scores: {} as Record<string, number> };
						for (const item of batch) {
							if (item.stage <= progress.stage) continue;
							assert(item.stage === progress.stage + 1);
							progress.stage = item.stage;
							for (const period of periods(item.time))
								progress.scores[period] = (progress.scores[period] ?? 0) + 1;
						}
						const keep = periods(batch[batch.size() - 1].time);
						const scores: Record<string, number> = {};
						for (const period of keep) scores[period] = progress.scores[period] ?? 0;
						progress.scores = scores;
						return $tuple(progress);
					});
					assert(saved);

					for (let i = 0; i < batch.size(); i++) queue.remove(0);
					pending = saved;
				}
				if (pending) {
					// Retrying a mirror write or replaying a batch cannot double-count a stage.
					for (const period of periods(os.time())) {
						const score = pending.scores[period];
						if (score === undefined || score <= 0) continue;
						rankings(period).UpdateAsync(key, (old) => math.max(old ?? 0, score));
					}
					pending = undefined;
				}
			});
			player.SetAttribute("RankSaveError", !ok);
			if (!ok) {
				warn("Progress save failed", key, reason);
				failures++;
				if (leaving && failures >= 5) break;
				task.wait(leaving ? 1 : math.min(failures * 2, 8));
			} else {
				failures = 0;
				for (let i = 0; i < 30 && !this.closing && player.Parent === players; i++) task.wait(0.5);
			}
		}
		this.sessions.delete(player);
		this.active.delete(player);
	}

	private readRanks(period: string) {
		const rows: RankRow[] = [];
		const ids: number[] = [];
		for (const entry of rankings(period).GetSortedAsync(false, 100, 1).GetCurrentPage()) {
			const id = tonumber(entry.key);
			if (id === undefined || !typeIs(entry.value, "number")) continue;
			ids.push(id);
			rows.push({ id, name: "ID " + entry.key, score: entry.value });
		}
		if (!ids.isEmpty()) {
			const [ok, users] = pcall(() => game.GetService("UserService").GetUserInfosByUserIdsAsync(ids));
			if (ok)
				for (const user of users) {
					const row = rows.find((item) => item.id === user.Id);
					if (row) row.name = user.Username;
				}
		}
		return rows;
	}
}
