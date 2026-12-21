export function quote(value: string) {
	return JSON.stringify(value);
}

export function quoteNullable(value: string | null) {
	return value === null ? "null" : quote(value);
}

export function indent(value: string, spaces: number) {
	const pad = " ".repeat(spaces);
	return value
		.split("\n")
		.map(line => (line.length > 0 ? `${pad}${line}` : line))
		.join("\n");
}
