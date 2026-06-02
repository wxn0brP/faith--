export function quote(value: string): string {
	return JSON.stringify(value);
}

export function quoteNullable(value: string | null): string {
	return value === null ? "null" : quote(value);
}

export function indent(value: string, spaces: number): string {
	const pad = " ".repeat(spaces);
	return value
		.split("\n")
		.map((line) => (line.length > 0 ? `${pad}${line}` : line))
		.join("\n");
}
