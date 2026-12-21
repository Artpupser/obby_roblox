import React from "@rbxts/react";
import { colors } from "./theme";

// roblox-ts 2.3's JSX transform is Roact-specific. Direct, typed React calls
// avoid upgrading the project's compiler and Flamework stack.
export const h = React.createElement;

export function corner(radius: number | UDim = 8) {
	return h("uicorner", { CornerRadius: typeIs(radius, "number") ? new UDim(0, radius) : radius });
}

export function stroke(color: Color3, thickness = 1) {
	return h("uistroke", { Color: color, Thickness: thickness });
}

interface LabelProps {
	text: string;
	position: UDim2;
	size: UDim2;
	textSize?: number;
	color?: Color3;
	font?: Enum.Font;
	align?: Enum.TextXAlignment;
	truncate?: boolean;
	scaled?: boolean;
}

export function Label(props: LabelProps) {
	return h(
		"textlabel",
		{
			Text: props.text,
			Position: props.position,
			Size: props.size,
			BackgroundTransparency: 1,
			TextColor3: props.color ?? colors.white,
			TextSize: props.textSize ?? 15,
			Font: props.font ?? Enum.Font.GothamBold,
			TextXAlignment: props.align ?? Enum.TextXAlignment.Center,
			TextTruncate: props.truncate ? Enum.TextTruncate.AtEnd : Enum.TextTruncate.None,
			TextScaled: props.scaled ?? false,
		},
		props.scaled ? h("uitextsizeconstraint", { MaxTextSize: props.textSize ?? 20 }) : undefined,
	);
}

interface ButtonProps {
	text: string;
	position?: UDim2;
	size: UDim2;
	color?: Color3;
	background?: Color3;
	transparency?: number;
	textSize?: number;
	font?: Enum.Font;
	radius?: number;
	disabled?: boolean;
	layoutOrder?: number;
	onActivated?: () => void;
}

export function Button(props: ButtonProps) {
	const active = !props.disabled && props.onActivated !== undefined;
	return h(
		"textbutton",
		{
			Text: props.text,
			Position: props.position,
			Size: props.size,
			BackgroundColor3: props.background ?? colors.slate,
			BackgroundTransparency: props.transparency ?? 0,
			TextColor3: props.color ?? colors.light,
			TextSize: props.textSize ?? 15,
			Font: props.font ?? Enum.Font.GothamMedium,
			Active: active,
			Selectable: active,
			AutoButtonColor: active,
			LayoutOrder: props.layoutOrder,
			Event: {
				Activated: () => {
					if (active) props.onActivated?.();
				},
			},
		},
		corner(props.radius ?? 8),
	);
}

interface AvatarProps {
	outlineColor?: Color3;
	userId?: number;
	position: UDim2;
	size: number;
	imageSize?: number;
	outline?: boolean;
}

export function Avatar(props: AvatarProps) {
	return h(
		"imagelabel",
		{
			Position: props.position,
			Size: UDim2.fromOffset(props.size, props.size),
			BackgroundColor3: colors.slate,
			Image:
				props.userId !== undefined
					? `rbxthumb://type=AvatarHeadShot&id=${props.userId}&w=${props.imageSize ?? 100}&h=${
							props.imageSize ?? 100
					  }`
					: "",
		},
		corner(new UDim(0.5, 0)),
		props.outline ? stroke(props.outlineColor ?? colors.cyan) : undefined,
	);
}

interface ScreenProps extends React.PropsWithChildren {
	name: string;
	enabled?: boolean;
	order?: number;
	screenRef?: React.Ref<ScreenGui>;
}

export function Screen(props: ScreenProps) {
	return h(
		"screengui",
		{
			key: props.name,
			ref: props.screenRef,
			AutoLocalize: false,
			ResetOnSpawn: false,
			ScreenInsets: Enum.ScreenInsets.CoreUISafeInsets,
			Enabled: props.enabled ?? true,
			DisplayOrder: props.order ?? 0,
		},
		props.children,
	);
}

interface PanelProps extends React.PropsWithChildren {
	background?: Color3;
	outlineColor?: Color3;
	width: number;
	height: number;
	scale: number;
	radius?: number;
	outline?: boolean;
}

export function ModalPanel(props: PanelProps) {
	return h(
		"frame",
		{
			AnchorPoint: new Vector2(0.5, 0.5),
			Position: UDim2.fromScale(0.5, 0.5),
			Size: UDim2.fromOffset(props.width, props.height),
			BackgroundColor3: props.background ?? colors.dark,
			Active: true,
		},
		corner(props.radius ?? 18),
		props.outline ? stroke(props.outlineColor ?? colors.slate) : undefined,
		h("uiscale", { Scale: props.scale }),
		props.children,
	);
}
