export class GridOccupancy {
	private readonly occupied = new Map<string, string>();

	public constructor(private readonly size: Vector3, private readonly origin: Vector3) {
		assert(size.X > 0 && size.Y > 0 && size.Z > 0, "Grid cell size must be positive");
	}

	private index(value: number, origin: number, size: number, aligned: boolean, upper: boolean) {
		const coordinate = (value - origin) / size;
		if (aligned) {
			const rounded = math.floor(coordinate + 0.5);
			assert(math.abs(coordinate - rounded) < 0.001, "Bounds are not aligned to the grid");
			return rounded;
		}
		return upper ? math.ceil(coordinate - 0.000001) : math.floor(coordinate + 0.000001);
	}

	public cellsFor(part: BasePart, aligned = true): string[] {
		const half = part.Size.div(2);
		const points: Vector3[] = [];
		for (const x of [-half.X, half.X])
			for (const y of [-half.Y, half.Y])
				for (const z of [-half.Z, half.Z]) points.push(part.CFrame.PointToWorldSpace(new Vector3(x, y, z)));
		const min = new Vector3(
			math.min(...points.map((point) => point.X)),
			math.min(...points.map((point) => point.Y)),
			math.min(...points.map((point) => point.Z)),
		);
		const max = new Vector3(
			math.max(...points.map((point) => point.X)),
			math.max(...points.map((point) => point.Y)),
			math.max(...points.map((point) => point.Z)),
		);
		const x0 = this.index(min.X, this.origin.X, this.size.X, aligned, false);
		const x1 = this.index(max.X, this.origin.X, this.size.X, aligned, true);
		const y0 = this.index(min.Y, this.origin.Y, this.size.Y, aligned, false);
		const y1 = this.index(max.Y, this.origin.Y, this.size.Y, aligned, true);
		const z0 = this.index(min.Z, this.origin.Z, this.size.Z, aligned, false);
		const z1 = this.index(max.Z, this.origin.Z, this.size.Z, aligned, true);
		assert(x1 > x0 && y1 > y0 && z1 > z0, "Bounds occupy no grid cells");
		const cells: string[] = [];
		for (let x = x0; x < x1; x++)
			for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) cells.push(`${x},${y},${z}`);
		return cells;
	}

	public canReserve(cells: string[]) {
		return cells.every((cell) => !this.occupied.has(cell));
	}

	public reserve(cells: string[], owner: string) {
		assert(this.canReserve(cells), `${owner} overlaps occupied grid cells`);
		for (const cell of cells) this.occupied.set(cell, owner);
	}

	public release(cells: string[], owner: string) {
		for (const cell of cells) assert(this.occupied.get(cell) === owner, `${owner} does not own ${cell}`);
		for (const cell of cells) this.occupied.delete(cell);
	}
}
