import React from "@rbxts/react";
import { useDebounceEffect, useEventListener, useLatestCallback } from "@rbxts/pretty-react-hooks";
import { Avatar, Button, corner, h, Label, ModalPanel, Screen, stroke } from "./ui/components";
import { useScreenSize } from "./ui/hooks";
import { friendLayout, nextPageLimit } from "./ui/layout";
import { citadel, colors } from "./ui/theme";
import { friendListStatus, friendRowState } from "./ui/friend-state";

const players = game.GetService("Players");
const social = game.GetService("SocialService");
const input = game.GetService("UserInputService");

interface Friend {
	Id: number;
	Username: string;
}

interface FriendRowProps {
	id: number;
	username: string;
	index: number;
	status: string;
	disabled: boolean;
	onInvite: (id: number) => void;
}

// Stable keys and memoization reuse existing rows when an invite state changes.
const FriendRow = React.memo((props: FriendRowProps) =>
	h(
		"frame",
		{
			BackgroundColor3: citadel.row,
			BorderSizePixel: 0,
			Size: UDim2.fromOffset(368, 56),
			LayoutOrder: props.index,
		},
		corner(12),
		h(Avatar, {
			userId: props.id,
			position: UDim2.fromOffset(8, 8),
			size: 40,
			outline: true,
			outlineColor: citadel.bronze,
		}),
		h(Label, {
			text: "@" + props.username,
			position: UDim2.fromOffset(58, 0),
			size: UDim2.fromOffset(198, 56),
			color: citadel.cream,
			font: Enum.Font.GothamMedium,
			align: Enum.TextXAlignment.Left,
			truncate: true,
		}),
		h(Button, {
			text: props.status,
			position: UDim2.fromOffset(264, 7),
			size: UDim2.fromOffset(96, 42),
			disabled: props.disabled,
			background: props.disabled ? citadel.panel : citadel.amber,
			color: props.disabled ? citadel.muted : citadel.panel,
			font: Enum.Font.GothamBold,
			onActivated: () => props.onInvite(props.id),
		}),
	),
);

interface FriendListProps {
	player: Player;
	enabled: boolean;
	onClose: () => void;
}

export function FriendList({ player, enabled, onClose }: FriendListProps) {
	const [screenRef, viewport] = useScreenSize();
	const listRef = React.useRef<ScrollingFrame>();
	const [friends, setFriends] = React.useState<Friend[]>([]);
	const [search, setSearch] = React.useState("");
	const [query, setQuery] = React.useState("");
	const [limit, setLimit] = React.useState(25);
	const [loading, setLoading] = React.useState(false);
	const [failed, setFailed] = React.useState(false);
	const [pending, setPending] = React.useState<number>();
	const [heading, setHeading] = React.useState("Invite friends");
	const [, setRevision] = React.useState(0);
	const sent = React.useRef(new Set<number>());
	const loadingRef = React.useRef(false);
	const expires = React.useRef(0);
	const pendingRef = React.useRef<number>();
	const promptOpen = React.useRef(false);
	const inviteGeneration = React.useRef(0);
	const headingGeneration = React.useRef(0);
	const alive = React.useRef(true);
	const isOpen = React.useRef(enabled);
	isOpen.current = enabled;

	React.useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
			inviteGeneration.current++;
			headingGeneration.current++;
		};
	}, []);

	const resetScroll = () => {
		if (listRef.current) listRef.current.CanvasPosition = Vector2.zero;
	};
	const loadFriends = useLatestCallback(() => {
		if (loadingRef.current || !alive.current) return;
		loadingRef.current = true;
		setLoading(true);
		setFailed(false);
		setFriends([]);
		task.spawn(() => {
			const loaded: Friend[] = [];
			const [ok] = pcall(() => {
				const pages = players.GetFriendsAsync(player.UserId);
				for (;;) {
					for (const friend of pages.GetCurrentPage()) loaded.push(friend);
					if (pages.IsFinished) break;
					pages.AdvanceToNextPageAsync();
				}
			});
			loadingRef.current = false;
			if (!alive.current) return;
			setLoading(false);
			setFailed(!ok);
			if (ok) {
				expires.current = os.clock() + 60;
				setFriends(loaded);
			}
		});
	});

	React.useEffect(() => {
		if (!enabled) return;
		setSearch("");
		setQuery("");
		setLimit(25);
		resetScroll();
		if (os.clock() >= expires.current) loadFriends();
	}, [enabled, player]);

	// The input updates immediately; only filtering and rebuilding the result array wait.
	useDebounceEffect(
		() => {
			setQuery(search.lower());
			setLimit(25);
			resetScroll();
		},
		[search],
		{ wait: 0.15 },
	);

	const close = useLatestCallback(() => {
		isOpen.current = false;
		// Invalidate outstanding eligibility checks, but retain an already opened prompt
		// until the platform sends its closure event.
		if (!promptOpen.current) {
			inviteGeneration.current++;
			pendingRef.current = undefined;
			setPending(undefined);
		}
		onClose();
	});

	const invite = useLatestCallback((id: number) => {
		if (
			!isOpen.current ||
			pendingRef.current !== undefined ||
			sent.current.has(id) ||
			players.GetPlayerByUserId(id)
		)
			return;
		const generation = ++inviteGeneration.current;
		pendingRef.current = id;
		setPending(id);
		task.spawn(() => {
			const [ok, opened] = pcall(() => {
				if (!social.CanSendGameInviteAsync(player, id)) return false;
				if (
					!alive.current ||
					!isOpen.current ||
					generation !== inviteGeneration.current ||
					pendingRef.current !== id ||
					players.GetPlayerByUserId(id)
				)
					return false;
				const options = new Instance("ExperienceInviteOptions");
				options.InviteUser = id;
				promptOpen.current = true;
				social.PromptGameInvite(player, options);
				return true;
			});
			if (!alive.current || generation !== inviteGeneration.current || pendingRef.current !== id) return;
			if (!ok || !opened) {
				promptOpen.current = false;
				pendingRef.current = undefined;
				setPending(undefined);
				setHeading("Invite unavailable");
				const message = ++headingGeneration.current;
				task.delay(3, () => {
					if (alive.current && message === headingGeneration.current) setHeading("Invite friends");
				});
			}
		});
	});

	useEventListener(social.GameInvitePromptClosed, (sender, ids) => {
		if (sender !== player || !promptOpen.current) return;
		for (const id of ids) sent.current.add(id);
		promptOpen.current = false;
		pendingRef.current = undefined;
		inviteGeneration.current++;
		setPending(undefined);
		setRevision((value) => value + 1);
	});
	useEventListener(players.PlayerAdded, () => setRevision((value) => value + 1), { connected: enabled });
	useEventListener(players.PlayerRemoving, () => setRevision((value) => value + 1), { connected: enabled });
	useEventListener(
		input.InputBegan,
		(event, processed) => {
			if (!processed && (event.KeyCode === Enum.KeyCode.ButtonB || event.KeyCode === Enum.KeyCode.Escape))
				close();
		},
		{ connected: enabled },
	);

	const matches = React.useMemo(
		() => friends.filter((friend) => query === "" || friend.Username.lower().find(query, 1, true)[0] !== undefined),
		[friends, query],
	);
	const visible = React.useMemo(() => {
		const page: Friend[] = [];
		if (enabled) {
			for (const friend of matches) {
				if (page.size() >= limit) break;
				page.push(friend);
			}
		}
		return page;
	}, [matches, limit, enabled]);
	const more = matches.size() > limit;
	const status = friendListStatus(loading, failed, friends.size(), matches.size(), limit);
	const layout = friendLayout(viewport.X, viewport.Y);

	return h(
		Screen,
		{ name: "FriendList", enabled, order: 12, screenRef },
		h("textbutton", {
			key: "Backdrop",
			Text: "",
			Size: UDim2.fromScale(1, 1),
			BackgroundTransparency: 0.8,
			BackgroundColor3: colors.black,
			AutoButtonColor: false,
			Selectable: false,
			Event: { Activated: close },
		}),
		h(
			ModalPanel,
			{
				key: "Card",
				width: 408,
				height: layout.height,
				scale: layout.scale,
				background: citadel.panel,
				outline: true,
				outlineColor: citadel.bronze,
			},
			h(Label, {
				text: heading,
				position: UDim2.fromOffset(20, 8),
				size: UDim2.fromOffset(300, 42),
				textSize: 20,
				color: citadel.amber,
				align: Enum.TextXAlignment.Left,
			}),
			h(Button, {
				text: "×",
				color: citadel.cream,
				position: UDim2.fromOffset(356, 7),
				size: UDim2.fromOffset(44, 42),
				transparency: 1,
				textSize: 26,
				onActivated: close,
			}),
			h(
				"textbox",
				{
					key: "Search",
					Position: UDim2.fromOffset(16, 56),
					Size: UDim2.fromOffset(376, 42),
					Text: search,
					PlaceholderText: "Search by username",
					PlaceholderColor3: citadel.muted,
					BackgroundColor3: citadel.row,
					TextColor3: citadel.cream,
					TextSize: 16,
					Font: Enum.Font.GothamMedium,
					ClearTextOnFocus: false,
					Change: { Text: (box: TextBox) => setSearch(box.Text) },
				},
				corner(),
				stroke(citadel.bronze),
			),
			h(
				"scrollingframe",
				{
					key: "FriendRows",
					ref: listRef,
					Position: UDim2.fromOffset(16, 110),
					Size: new UDim2(1, -32, 1, -124),
					BackgroundTransparency: 1,
					BorderSizePixel: 0,
					ScrollBarThickness: 4,
					ScrollBarImageColor3: citadel.amber,
					ScrollingDirection: Enum.ScrollingDirection.Y,
					AutomaticCanvasSize: Enum.AutomaticSize.Y,
					CanvasSize: UDim2.fromOffset(0, 0),
				},
				h("uilistlayout", { SortOrder: Enum.SortOrder.LayoutOrder, Padding: new UDim(0, 6) }),
				visible.map((friend, index) => {
					const here = players.GetPlayerByUserId(friend.Id) !== undefined;
					const invited = sent.current.has(friend.Id);
					return h(FriendRow, {
						key: tostring(friend.Id),
						id: friend.Id,
						username: friend.Username,
						index,
						...friendRowState(friend.Id, here, invited, pending),
						onInvite: invite,
					});
				}),
				enabled && status !== ""
					? h(Button, {
							key: "Status",
							text: status,
							background: citadel.row,
							color: failed || more ? citadel.amber : citadel.muted,
							size: UDim2.fromOffset(368, 42),
							layoutOrder: 100000,
							disabled: !failed && !more,
							transparency: failed || more ? 0 : 1,
							onActivated: failed
								? loadFriends
								: more
								? () => setLimit((value) => nextPageLimit(value, matches.size()))
								: undefined,
					  })
					: undefined,
			),
		),
	);
}
