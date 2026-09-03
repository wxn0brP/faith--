export function extractFaithBlock(markdown: string): string | null {
	const match = markdown.match(/```faith--\n([\s\S]*?)```/);
	return match ? match[1].trim() : null;
}
