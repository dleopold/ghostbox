export const MODEL_ROUTER_MANAGED_MARKER =
	"<!-- ghostbox:managed model-router -->";

export interface ProviderCatalog {
	providers?: Array<{
		id?: string;
		name?: string;
		models?: Record<string, unknown>;
	}>;
}

export interface SessionOverrideState {
	overrides: Record<string, string>;
}

export function parseModelRef(model: string): {
	providerID: string;
	modelID: string;
} {
	const match = /^([^/\s]+)\/(.+\S)$/.exec(model);
	if (!match || /\s/.test(model)) {
		throw new Error(
			`Invalid model "${model}". Expected a provider/model value such as openai/gpt-5.5.`,
		);
	}
	return { providerID: match[1], modelID: match[2] };
}

export function validateModelRefAgainstCatalog(
	model: string,
	catalog: ProviderCatalog,
): { providerID: string; modelID: string } {
	const ref = parseModelRef(model);
	const provider = catalog.providers?.find(
		(candidate) =>
			candidate.id === ref.providerID || candidate.name === ref.providerID,
	);
	if (!provider) {
		throw new Error(`Unknown provider "${ref.providerID}".`);
	}
	if (provider.models && !(ref.modelID in provider.models)) {
		throw new Error(
			`Unknown model "${ref.modelID}" for provider "${ref.providerID}".`,
		);
	}
	return ref;
}

export function setSessionOverride(
	state: SessionOverrideState,
	agent: string,
	model: string,
): SessionOverrideState {
	if (agent.trim() === "") {
		throw new Error("Agent name must not be empty.");
	}
	parseModelRef(model);
	return { overrides: { ...state.overrides, [agent]: model } };
}

export function clearSessionOverride(
	state: SessionOverrideState,
	agent: string,
): SessionOverrideState {
	const { [agent]: _removed, ...overrides } = state.overrides;
	return { overrides };
}

export function modelRouterPluginTemplate(): string {
	return `import { type Plugin, tool } from "@opencode-ai/plugin"

// ${MODEL_ROUTER_MANAGED_MARKER}

type ModelRef = { providerID: string; modelID: string }
type ProviderCatalog = { providers?: Array<{ id?: string; name?: string; models?: Record<string, unknown> }> }

const overrides = new Map<string, ModelRef>()
const observed = new Map<string, ModelRef>()
const configured = new Map<string, string>()
let catalog: ProviderCatalog | null = null

function parseModelRef(model: string): ModelRef {
  const match = /^([^/\\s]+)\\/(.+\\S)$/.exec(model)
  if (!match || /\\s/.test(model)) {
    throw new Error(\`Invalid model "\${model}". Expected provider/model, for example openai/gpt-5.5.\`)
  }
  return { providerID: match[1], modelID: match[2] }
}

function formatModelRef(ref: ModelRef): string {
  return \`\${ref.providerID}/\${ref.modelID}\`
}

function validateModelRef(model: string): ModelRef {
  const ref = parseModelRef(model)
  const provider = catalog?.providers?.find((candidate) => candidate.id === ref.providerID || candidate.name === ref.providerID)
  if (catalog?.providers && !provider) {
    throw new Error(\`Unknown provider "\${ref.providerID}". Run gb_models_list to inspect available providers.\`)
  }
  if (provider?.models && !(ref.modelID in provider.models)) {
    throw new Error(\`Unknown model "\${ref.modelID}" for provider "\${ref.providerID}".\`)
  }
  return ref
}

function rememberConfig(cfg: Record<string, unknown>) {
  configured.clear()
  if (typeof cfg.model === "string") configured.set("default", cfg.model)
  if (typeof cfg.small_model === "string") configured.set("small_model", cfg.small_model)
  const agents = cfg.agent
  if (agents && typeof agents === "object" && !Array.isArray(agents)) {
    for (const [name, value] of Object.entries(agents as Record<string, unknown>)) {
      if (value && typeof value === "object" && !Array.isArray(value) && typeof (value as { model?: unknown }).model === "string") {
        configured.set(name, (value as { model: string }).model)
      }
    }
  }
}

function listState() {
  const agents = [...new Set([...configured.keys(), ...observed.keys(), ...overrides.keys()])].sort()
  return agents.map((agent) => ({
    agent,
    configured: configured.get(agent) ?? null,
    observed: observed.get(agent) ? formatModelRef(observed.get(agent)!) : null,
    override: overrides.get(agent) ? formatModelRef(overrides.get(agent)!) : null,
  }))
}

export default (async ({ client }) => {
  async function providers() {
    catalog = (await client.config.providers()).data
    return catalog
  }

  return {
    config: (cfg) => rememberConfig(cfg as Record<string, unknown>),

    "chat.message": async (input) => {
      if (input.agent && input.model) observed.set(input.agent, input.model)
    },

    "chat.params": async (input, output) => {
      const agent = input.agent ?? input.mode
      if (!agent) return
      const override = overrides.get(agent)
      if (!override) return
      if ("modelID" in output && "providerID" in output) {
        output.modelID = override.modelID
        output.providerID = override.providerID
        return
      }
      if ("model" in output && output.model && typeof output.model === "object") {
        output.model.providerID = override.providerID
        output.model.modelID = override.modelID
        output.model.id = override.modelID
        return
      }
      throw new Error("gb-model-router could not apply the override because opencode chat.params output has an unsupported shape.")
    },

    tool: {
      gb_models_list: tool({
        description: "List available providers/models plus configured, observed, and temporary session model assignments.",
        args: {},
        async execute() {
          const providerCatalog = await providers()
          return JSON.stringify({
            note: "Session overrides are temporary and do not edit .opencode/opencode.json. Use gb model for persistent repo defaults.",
            providers: providerCatalog.providers ?? [],
            agents: listState(),
          }, null, 2)
        },
      }),
      gb_model_set_session: tool({
        description: "Temporarily override the model for an agent/subagent in the active opencode process.",
        args: {
          agent: tool.schema.string(),
          model: tool.schema.string(),
        },
        async execute(args) {
          await providers()
          const ref = validateModelRef(args.model)
          overrides.set(args.agent, ref)
          return \`Temporary session override set: \${args.agent} -> \${formatModelRef(ref)}. This does not edit .opencode/opencode.json and disappears when opencode exits.\`
        },
      }),
      gb_model_clear_session: tool({
        description: "Clear a temporary active-session model override for an agent/subagent.",
        args: {
          agent: tool.schema.string(),
        },
        async execute(args) {
          overrides.delete(args.agent)
          return \`Temporary session override cleared for \${args.agent}. Persistent config was not changed.\`
        },
      }),
    },
  }
}) satisfies Plugin
`;
}
