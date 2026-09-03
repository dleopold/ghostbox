export const CONTEXT7_MCP_ENTRY = Object.freeze({
	type: "remote",
	url: "https://mcp.context7.com/mcp",
	enabled: true,
});

export function isGhostboxContext7McpEntry(value: unknown): boolean {
	if (!isPlainObject(value)) return false;
	return (
		Object.keys(value).length === 3 &&
		value.type === CONTEXT7_MCP_ENTRY.type &&
		value.url === CONTEXT7_MCP_ENTRY.url &&
		value.enabled === CONTEXT7_MCP_ENTRY.enabled
	);
}

export function isSupportedContext7McpEntry(value: unknown): boolean {
	if (!isPlainObject(value)) return false;
	if (
		value.type !== CONTEXT7_MCP_ENTRY.type ||
		value.url !== CONTEXT7_MCP_ENTRY.url ||
		value.enabled !== CONTEXT7_MCP_ENTRY.enabled
	)
		return false;
	if (value.headers === undefined) return Object.keys(value).length === 3;
	if (!isPlainObject(value.headers)) return false;
	return (
		Object.keys(value).length === 4 &&
		Object.keys(value.headers).length === 1 &&
		typeof value.headers.Authorization === "string" &&
		value.headers.Authorization.startsWith("Bearer ") &&
		value.headers.Authorization.length > "Bearer ".length
	);
}

export function hasContext7ApiKey(value: unknown): boolean {
	return (
		isSupportedContext7McpEntry(value) && !isGhostboxContext7McpEntry(value)
	);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
