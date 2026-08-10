export interface GhostboxAgentModelPolicy {
	name: string;
	model: string;
	variant: string;
}

/**
 * Provider-specific defaults owned by the managed global Ghostbox profile.
 * Agent templates stay provider-neutral; repository configuration may override
 * any of these fields through OpenCode's later project configuration layers.
 */
export const GHOSTBOX_AGENT_MODEL_POLICY = Object.freeze([
	{ name: "tela", model: "openai/gpt-5.6-sol", variant: "high" },
	{ name: "icculus", model: "openai/gpt-5.6-sol", variant: "high" },
	{ name: "forbin", model: "openai/gpt-5.6-sol", variant: "high" },
	{ name: "gb-builder", model: "openai/gpt-5.6-terra", variant: "medium" },
	{ name: "gb-commit-pusher", model: "openai/gpt-5.6-luna", variant: "low" },
	{ name: "gb-committer", model: "openai/gpt-5.6-luna", variant: "low" },
	{ name: "gb-librarian", model: "openai/gpt-5.6-terra", variant: "medium" },
	{ name: "gb-oracle", model: "openai/gpt-5.6-sol", variant: "high" },
	{ name: "gb-reviewer", model: "openai/gpt-5.6-sol", variant: "high" },
	{ name: "gb-scout", model: "openai/gpt-5.6-luna", variant: "low" },
	{ name: "gb-task-runner", model: "openai/gpt-5.6-terra", variant: "high" },
	{ name: "gb-split-reviser", model: "openai/gpt-5.6-terra", variant: "high" },
	{ name: "gb-tester", model: "openai/gpt-5.6-terra", variant: "medium" },
	{ name: "scribe", model: "openai/gpt-5.6-terra", variant: "high" },
] satisfies readonly GhostboxAgentModelPolicy[]);
