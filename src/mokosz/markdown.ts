export interface FaithMeta {
	version: string | null;
	requires: string[];
}

export function extractFaithBlock(markdown: string) {
	const blocks = extractFaithBlocks(markdown);
	return blocks.length === 0 ? null : blocks.join("\n");
}

export function extractFaithBlocks(markdown: string) {
	const source = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
	const blocks: string[] = [];
	const pattern =
		/^[ \t]*```(?:faith--|faith)[ \t]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gim;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(source)) !== null) {
		blocks.push(match[1].trim());
	}
	return blocks;
}

export function parseFaithMeta(source: string): FaithMeta {
	const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
	const version = text.match(/^[ \t]*#[ \t]*version:[ \t]*(\S+)/m)?.[1] ?? null;
	const requiresLine =
		text.match(/^[ \t]*#[ \t]*requires:[ \t]*(.*)$/m)?.[1] ?? "";
	return {
		version,
		requires: requiresLine.split(/\s+/).filter(Boolean),
	};
}
