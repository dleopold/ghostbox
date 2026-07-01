export function upsertManagedBlock(
	content: string,
	name: string,
	body: string,
): string {
	const start = `<!-- ghostbox:start ${name} -->`;
	const end = `<!-- ghostbox:end ${name} -->`;
	const block = `${start}\n${body.trim()}\n${end}`;
	const pattern = new RegExp(
		`${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}`,
	);

	if (pattern.test(content)) {
		return content.replace(pattern, block);
	}

	const trimmed = content.trimEnd();
	return trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
}

export function removeManagedBlock(content: string, name: string): string {
	const start = `<!-- ghostbox:start ${name} -->`;
	const end = `<!-- ghostbox:end ${name} -->`;
	const pattern = new RegExp(
		`\n?${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}\n?`,
	);
	return content.replace(pattern, content.startsWith(start) ? "" : "\n");
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
