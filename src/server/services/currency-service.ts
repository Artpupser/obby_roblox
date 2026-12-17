import { OnStart, Service } from "@flamework/core";

const players = game.GetService("Players");
const stores = game.GetService("DataStoreService");
const storeName = game.GetService("RunService").IsStudio() ? "CurrencyStudio_v1" : "Currency_v1";

type Currency = "Coins" | "Gems";
interface Wallet {
	playedSeconds?: number;
	Coins: number;
	Gems: number;
	owner: string;
	expires: number;
}

function validAmount(value: unknown): value is number {
	return typeIs(value, "number") && value >= 0 && value <= 9007199254740991 && value % 1 === 0;
}

function validWallet(value: unknown): value is Wallet {
	return (
		typeIs(value, "table") &&
		(!("playedSeconds" in value) || validAmount(value.playedSeconds)) &&
		"Coins" in value &&
		validAmount(value.Coins) &&
		"Gems" in value &&
		validAmount(value.Gems) &&
		"owner" in value &&
		typeIs(value.owner, "string") &&
		"expires" in value &&
		validAmount(value.expires)
	);
}

@Service()
export class CurrencyService implements OnStart {
	private readonly wallets = new Map<Player, Wallet>();
	private readonly active = new Set<Player>();
	private closing = false;

	onStart() {
		game.BindToClose(() => {
			this.closing = true;
			while (!this.active.isEmpty()) task.wait();
		});
		players.PlayerAdded.Connect((player) => this.run(player));
		for (const player of players.GetPlayers()) task.spawn(() => this.run(player));
	}

	public change(player: Player, currency: Currency, delta: number): boolean {
		const wallet = this.wallets.get(player);
		if (!wallet || this.closing || player.Parent !== players || wallet.expires <= os.time()) return false;
		const amount = wallet[currency] + delta;
		if (!validAmount(amount)) return false;
		wallet[currency] = amount;
		player.SetAttribute(currency, amount);
		return true;
	}

	// A single worker per player serializes loading, lease renewal and release.
	private run(player: Player) {
		if (this.closing || this.active.has(player)) return;
		this.active.add(player);
		const joined = os.time();
		const owner = game.GetService("HttpService").GenerateGUID(false);
		const wallet = this.update(player, owner);
		if (wallet) {
			// Share the session lease and autosave with balances. Older saves have no playtime.
			const origin = joined - (wallet.playedSeconds ?? 0);
			player.SetAttribute("PlaytimeOrigin", origin);
			this.wallets.set(player, wallet);
			player.SetAttribute("Coins", wallet.Coins);
			player.SetAttribute("Gems", wallet.Gems);
			let nextSave = os.time() + 60;
			while (!this.closing && player.Parent === players) {
				task.wait(0.5);
				if (os.time() >= nextSave && !this.closing && player.Parent === players) {
					wallet.playedSeconds = os.time() - origin;
					const saved = this.update(player, owner, wallet);
					player.SetAttribute("CurrencyError", saved === undefined);
					if (saved) wallet.expires = saved.expires;
					nextSave = os.time() + (saved ? 60 : 15);
				}
			}
			this.wallets.delete(player);
			wallet.playedSeconds = os.time() - origin;
			this.update(player, owner, wallet, true);
		} else {
			player.SetAttribute("CurrencyError", true);
		}
		this.active.delete(player);
	}

	private update(player: Player, owner: string, wallet?: Wallet, release = false): Wallet | undefined {
		for (let attempt = 1; attempt <= 4; attempt++) {
			const [ok, result] = pcall(() => {
				const store = stores.GetDataStore(storeName);
				const [record] = store.UpdateAsync<unknown, Wallet>(`user_${player.UserId}`, (old) => {
					if (old !== undefined && !validWallet(old)) return $tuple(undefined);
					if (wallet) {
						if (old?.owner !== owner) return $tuple(undefined);
					} else if (old && old.owner !== owner && old.expires > os.time()) {
						return $tuple(undefined);
					}
					const balance = wallet ?? old;
					return $tuple({
						Coins: balance?.Coins ?? 0,
						Gems: balance?.Gems ?? 0,
						playedSeconds: balance?.playedSeconds ?? 0,
						owner: release ? "" : owner,
						expires: release ? 0 : os.time() + 180,
					});
				});
				return record;
			});
			if (ok && result) return result;
			if (!ok) warn("Currency DataStore", player.UserId, result);
			if (attempt < 4) task.wait(attempt);
		}
		warn("Currency transaction failed", player.UserId, release);
	}
}
