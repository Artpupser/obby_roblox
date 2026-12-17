const players = game.GetService("Players");
const social = game.GetService("SocialService");
const slate = Color3.fromRGB(36, 45, 73);
const white = Color3.fromRGB(240, 244, 255);
const cyan = Color3.fromRGB(85, 229, 255);
interface Friend {
	Id: number;
	Username: string;
}

function action(parent: Instance, title: string, x: number, y: number, width: number) {
	const item = new Instance("TextButton", parent);
	item.Text = title;
	item.Size = UDim2.fromOffset(width, 42);
	item.Position = UDim2.fromOffset(x, y);
	item.BackgroundColor3 = slate;
	item.TextColor3 = white;
	item.Font = Enum.Font.GothamMedium;
	item.TextSize = 15;
	new Instance("UICorner", item);
	return item;
}

export function attachFriendList(trigger: TextButton, player: Player) {
	const gui = new Instance("ScreenGui");
	gui.Name = "FriendList";
	gui.Enabled = false;
	gui.ResetOnSpawn = false;
	gui.AutoLocalize = false;
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets;
	gui.DisplayOrder = 12;
	gui.Parent = player.WaitForChild("PlayerGui");
	const backdrop = new Instance("TextButton", gui);
	backdrop.Size = UDim2.fromScale(1, 1);
	backdrop.Text = "";
	backdrop.BackgroundTransparency = 0.8;
	backdrop.BackgroundColor3 = Color3.fromRGB(0, 0, 0);
	backdrop.AutoButtonColor = false;
	const card = new Instance("Frame", gui);
	card.Active = true;
	card.AnchorPoint = new Vector2(0.5, 0.5);
	card.Position = UDim2.fromScale(0.5, 0.5);
	card.BackgroundColor3 = Color3.fromRGB(18, 23, 42);
	new Instance("UICorner", card).CornerRadius = new UDim(0, 18);
	const scale = new Instance("UIScale", card);
	const resize = () => {
		scale.Scale = math.clamp((gui.AbsoluteSize.X - 20) / 408, 0.5, 1);
		card.Size = UDim2.fromOffset(408, math.min(490, (gui.AbsoluteSize.Y - 16) / scale.Scale));
	};
	gui.GetPropertyChangedSignal("AbsoluteSize").Connect(resize);
	const heading = new Instance("TextLabel", card);
	heading.Position = UDim2.fromOffset(20, 8);
	heading.Size = UDim2.fromOffset(300, 42);
	heading.BackgroundTransparency = 1;
	heading.TextXAlignment = Enum.TextXAlignment.Left;
	heading.Text = "Invite friends";
	heading.Font = Enum.Font.GothamBold;
	heading.TextSize = 20;
	heading.TextColor3 = white;
	const close = action(card, "×", 356, 7, 44);
	close.BackgroundTransparency = 1;
	close.TextSize = 26;
	const search = new Instance("TextBox", card);
	search.Name = "Search";
	search.Position = UDim2.fromOffset(16, 56);
	search.Size = UDim2.fromOffset(376, 42);
	search.Text = "";
	search.PlaceholderText = "Search by username";
	search.PlaceholderColor3 = Color3.fromRGB(177, 190, 214);
	search.BackgroundColor3 = slate;
	search.TextColor3 = white;
	search.TextSize = 16;
	search.Font = Enum.Font.GothamMedium;
	search.ClearTextOnFocus = false;
	new Instance("UICorner", search);
	const list = new Instance("ScrollingFrame", card);
	list.Position = UDim2.fromOffset(16, 110);
	list.Size = new UDim2(1, -32, 1, -124);
	list.BackgroundTransparency = 1;
	list.BorderSizePixel = 0;
	list.ScrollBarThickness = 4;
	list.ScrollBarImageColor3 = cyan;
	list.ScrollingDirection = Enum.ScrollingDirection.Y;
	const sent = new Set<number>();
	let pending: number | undefined;
	let friends: Friend[] = [];
	let loading = false;
	let failed = false;
	let expires = 0;
	let limit = 25;

	function invite(id: number) {
		if (pending !== undefined || sent.has(id) || players.GetPlayerByUserId(id)) return;
		pending = id;
		render();
		const [ok, opened] = pcall(() => {
			if (!social.CanSendGameInviteAsync(player, id) || !gui.Enabled || pending !== id) return false;
			const options = new Instance("ExperienceInviteOptions");
			options.InviteUser = id;
			social.PromptGameInvite(player, options);
			return true;
		});
		if ((!ok || !opened) && pending === id) {
			pending = undefined;
			heading.Text = "Invite unavailable";
			render();
			task.delay(3, () => {
				heading.Text = "Invite friends";
			});
		}
	}

	function render() {
		if (!gui.Enabled) return;
		list.ClearAllChildren();
		const query = search.Text.lower();
		let count = 0;
		let more = false;
		for (const friend of friends) {
			if (query !== "" && friend.Username.lower().find(query, 1, true)[0] === undefined) continue;
			if (count >= limit) {
				more = true;
				break;
			}
			const id = friend.Id;
			const row = new Instance("Frame", list);
			row.BackgroundTransparency = 1;
			row.Size = UDim2.fromOffset(368, 56);
			row.Position = UDim2.fromOffset(0, count * 58);
			count++;
			const avatar = new Instance("ImageLabel", row);
			avatar.Position = UDim2.fromOffset(2, 6);
			avatar.Size = UDim2.fromOffset(44, 44);
			avatar.BackgroundColor3 = slate;
			avatar.Image = `rbxthumb://type=AvatarHeadShot&id=${id}&w=100&h=100`;
			new Instance("UICorner", avatar).CornerRadius = new UDim(0.5, 0);
			const name = new Instance("TextLabel", row);
			name.Position = UDim2.fromOffset(58, 0);
			name.Size = UDim2.fromOffset(208, 56);
			name.BackgroundTransparency = 1;
			name.TextXAlignment = Enum.TextXAlignment.Left;
			name.TextTruncate = Enum.TextTruncate.AtEnd;
			name.Text = "@" + friend.Username;
			name.TextColor3 = white;
			name.Font = Enum.Font.GothamMedium;
			name.TextSize = 15;
			const here = players.GetPlayerByUserId(id) !== undefined;
			const button = action(
				row,
				here ? "In game" : sent.has(id) ? "Invited" : pending === id ? "Checking…" : "Invite",
				272,
				7,
				96,
			);
			button.Active = !here && !sent.has(id) && pending === undefined;
			button.AutoButtonColor = button.Active;
			button.TextColor3 = button.Active ? cyan : white;
			if (button.Active) button.Activated.Connect(() => invite(id));
		}
		const status = loading
			? "Loading friends…"
			: failed
			? "Couldn't load friends · Retry"
			: more
			? "Show more"
			: count === 0
			? friends.isEmpty()
				? "No friends to invite"
				: "No matching friends"
			: "";
		if (status !== "") {
			const footer = action(list, status, 0, count * 58, 368);
			if (failed) footer.Activated.Connect(loadFriends);
			else if (more)
				footer.Activated.Connect(() => {
					limit += 25;
					render();
				});
			else {
				footer.BackgroundTransparency = 1;
				footer.AutoButtonColor = false;
			}
			count++;
		}
		list.CanvasSize = UDim2.fromOffset(0, count * 58);
	}

	function loadFriends() {
		if (loading) return;
		loading = true;
		failed = false;
		friends = [];
		render();
		const [ok] = pcall(() => {
			const pages = players.GetFriendsAsync(player.UserId);
			for (;;) {
				for (const friend of pages.GetCurrentPage()) friends.push(friend);
				if (pages.IsFinished) break;
				pages.AdvanceToNextPageAsync();
			}
		});
		loading = false;
		failed = !ok;
		if (ok) expires = os.clock() + 60;
		render();
	}

	social.GameInvitePromptClosed.Connect((sender, ids) => {
		if (sender !== player || pending === undefined) return;
		for (const id of ids) sent.add(id);
		pending = undefined;
		render();
	});
	const hide = () => {
		gui.Enabled = false;
		pending = undefined;
	};
	backdrop.Activated.Connect(hide);
	close.Activated.Connect(hide);
	search.GetPropertyChangedSignal("Text").Connect(() => {
		limit = 25;
		list.CanvasPosition = Vector2.zero;
		render();
	});
	trigger.Activated.Connect(() => {
		search.Text = "";
		limit = 25;
		list.CanvasPosition = Vector2.zero;
		gui.Enabled = true;
		resize();
		if (!loading && os.clock() >= expires) loadFriends();
		else render();
	});
}
