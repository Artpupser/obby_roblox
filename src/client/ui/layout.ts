// Pure layout calculations (also tested outside Studio).
function min(a: number, b: number) {
	return a < b ? a : b;
}

function max(a: number, b: number) {
	return a > b ? a : b;
}

export function fitScale(
	width: number,
	height: number,
	cardWidth: number,
	cardHeight: number,
	maximum = 1,
	marginX = 24,
	marginY = 24,
) {
	const availableWidth = max(1, width - marginX);
	const availableHeight = max(1, height - marginY);
	return min(maximum, min(availableWidth / cardWidth, availableHeight / cardHeight));
}

export function hudScale(width: number, height: number) {
	const normal = max(0.85, min(1.5, min(width / 1280, height / 720) ** 0.5));
	return fitScale(width, height, 188, 164, normal, 0, 0);
}

export function friendLayout(width: number, height: number) {
	const scale = fitScale(width, height, 408, 300, 1, 20, 16);
	return { scale, height: min(490, max(1, height - 16) / scale) };
}

export function nextPageLimit(limit: number, count: number) {
	return min(limit + 25, count);
}
