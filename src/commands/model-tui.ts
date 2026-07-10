import { emitKeypressEvents } from "node:readline";
import { discoverOpencodeModelOptions } from "./model-discovery.js";
import type {
	EffectiveModelTableRow,
	ModelChange,
	ModelTableRow,
} from "./model.js";
import {
	applyModelChanges,
	listModelTableRows,
	modelOptionsForRows,
} from "./model.js";

export type ModelTuiMode =
	| "table"
	| "provider-picker"
	| "model-picker"
	| "custom"
	| "done";

export interface ModelTuiState {
	mode: ModelTuiMode;
	selectedRow: number;
	selectedOption: number;
	selectedProvider: string | null;
	providerFilter: string;
	modelFilter: string;
	customInput: string;
	message: string;
	rows: Array<ModelTableRow | EffectiveModelTableRow>;
	draftModels: Record<string, string | null>;
	initialModels: Record<string, string | null>;
	options: string[];
	saved: boolean;
}

interface Keypress {
	name?: string;
	sequence?: string;
	ctrl?: boolean;
}

export async function runModelTui(cwd: string): Promise<void> {
	const rows = await listModelTableRows(cwd);
	const discovered = await discoverOpencodeModelOptions();
	let state = createModelTuiState(rows, discovered.models, discovered.message);
	const stdin = process.stdin;
	const stdout = process.stdout;
	emitKeypressEvents(stdin);
	if (stdin.isTTY) {
		stdin.setRawMode(true);
	}
	stdin.resume();

	const render = () => {
		stdout.write("\x1b[?1049h\x1b[2J\x1b[H");
		stdout.write(renderModelTui(state, stdout.columns ?? 100));
	};

	try {
		render();
		await new Promise<void>((resolve, reject) => {
			const onKeypress = async (input: string, key: Keypress = {}) => {
				try {
					state = updateModelTuiState(state, input, key);
					if (state.saved) {
						await applyModelChanges(cwd, modelChangesFromState(state));
						state = { ...state, mode: "done", message: "Saved model changes." };
					}
					render();
					if (state.mode === "done") {
						resolve();
					}
				} catch (error) {
					reject(error);
				}
			};
			stdin.on("keypress", onKeypress);
		});
	} finally {
		if (stdin.isTTY) {
			stdin.setRawMode(false);
		}
		stdin.pause();
		stdout.write("\x1b[?1049l");
	}
}

export function createModelTuiState(
	rows: Array<ModelTableRow | EffectiveModelTableRow>,
	discoveredOptions: string[] = [],
	discoveryMessage?: string,
): ModelTuiState {
	const initialModels = Object.fromEntries(
		rows.map((row) => [rowKey(row), row.model]),
	);
	return {
		mode: "table",
		selectedRow: 0,
		selectedOption: 0,
		selectedProvider: null,
		providerFilter: "",
		modelFilter: "",
		customInput: "",
		message:
			discoveryMessage ??
			"Use ↑/↓ to move, Enter to edit, u to clear, s to save, r to reset, q to quit.",
		rows,
		draftModels: { ...initialModels },
		initialModels,
		options: mergeModelOptions(modelOptionsForRows(rows), discoveredOptions),
		saved: false,
	};
}

export function mergeModelOptions(
	localOptions: string[],
	discoveredOptions: string[],
): string[] {
	return [...new Set([...discoveredOptions, ...localOptions])].sort();
}

export function updateModelTuiState(
	state: ModelTuiState,
	input: string,
	key: Keypress = {},
): ModelTuiState {
	if (key.ctrl && key.name === "c") {
		return { ...state, mode: "done", message: "Cancelled." };
	}
	if (state.mode === "table") {
		return updateTableState(state, input, key);
	}
	if (state.mode === "provider-picker") {
		return updateProviderPickerState(state, input, key);
	}
	if (state.mode === "model-picker") {
		return updateModelPickerState(state, input, key);
	}
	if (state.mode === "custom") {
		return updateCustomState(state, input, key);
	}
	return state;
}

export function modelChangesFromState(state: ModelTuiState): ModelChange[] {
	return state.rows.flatMap((row) => {
		const key = rowKey(row);
		const model = state.draftModels[key];
		if (model === state.initialModels[key]) {
			return [];
		}
		return [{ name: row.name, kind: row.kind, model }];
	});
}

export function renderModelTui(state: ModelTuiState, width: number): string {
	const compact = width < 72;
	const lines = [
		"Ghostbox model configuration",
		"",
		compact ? "Agent / effective model" : tableHeader(),
		compact ? "─".repeat(Math.max(20, Math.min(width, 72))) : tableRule(),
	];
	state.rows.forEach((row, index) => {
		const selected = state.mode === "table" && index === state.selectedRow;
		const marker = selected ? "›" : " ";
		const model = state.draftModels[rowKey(row)] ?? "(unset)";
		const effective =
			"effectiveModel" in row && typeof row.effectiveModel === "string"
				? row.effectiveModel
				: row.model;
		const source =
			"effectiveSource" in row && typeof row.effectiveSource === "string"
				? row.effectiveSource
				: row.source;
		const variant =
			"effectiveVariant" in row && typeof row.effectiveVariant === "string"
				? row.effectiveVariant
				: null;
		lines.push(
			compact
				? `${marker} ${row.name} [${row.mode}] ${effective ?? "(unset)"}`
				: `${marker} ${pad(row.name, 18)} ${pad(row.mode, 10)} ${pad(source, 10)} ${pad(effective ?? "(unset)", 28)} ${pad(variant ?? "(unset)", 10)} ${model}`,
		);
	});
	lines.push("", state.message);
	if (state.mode === "provider-picker") {
		const providers = filteredProviders(state);
		const window = optionWindow(providers, state.selectedOption, 12);
		lines.push(
			"",
			`Select provider (${providers.length === 0 ? 0 : state.selectedOption + 1}/${providers.length || 0})`,
			`Filter: ${state.providerFilter || "(type to filter)"}`,
			"Enter select   Tab custom   Esc/q cancel",
		);
		if (providers.length === 0) {
			lines.push(
				"  No matching providers. Press Tab to enter a custom provider/model value.",
			);
		}
		for (const { item, index } of window.items) {
			lines.push(`${index === state.selectedOption ? "›" : " "} ${item}`);
		}
		if (providers.length > window.items.length) {
			lines.push(
				`  Showing ${window.start + 1}-${window.end} of ${providers.length}`,
			);
		}
	}
	if (state.mode === "model-picker") {
		const models = filteredModelsForSelectedProvider(state);
		const window = optionWindow(models, state.selectedOption, 12);
		lines.push(
			"",
			`Select model for ${state.selectedProvider ?? "provider"} (${models.length === 0 ? 0 : state.selectedOption + 1}/${models.length || 0})`,
			`Filter: ${state.modelFilter || "(type to filter)"}`,
			"Enter select   Tab custom   Esc back   q cancel",
		);
		if (models.length === 0) {
			lines.push("  No matching models. Press Tab to enter a custom value.");
		}
		for (const { item, index } of window.items) {
			lines.push(`${index === state.selectedOption ? "›" : " "} ${item}`);
		}
		if (models.length > window.items.length) {
			lines.push(
				`  Showing ${window.start + 1}-${window.end} of ${models.length}`,
			);
		}
	}
	if (state.mode === "custom") {
		lines.push("", "Enter provider/model:", `› ${state.customInput}`);
	}
	return `${lines.join("\n")}\n`;
}

function updateTableState(
	state: ModelTuiState,
	input: string,
	key: Keypress,
): ModelTuiState {
	if (key.name === "up") {
		return { ...state, selectedRow: Math.max(0, state.selectedRow - 1) };
	}
	if (key.name === "down") {
		return {
			...state,
			selectedRow: Math.min(state.rows.length - 1, state.selectedRow + 1),
		};
	}
	if (key.name === "return") {
		return {
			...state,
			mode: "provider-picker",
			selectedOption: 0,
			selectedProvider: null,
			providerFilter: "",
			modelFilter: "",
			message: `Editing ${state.rows[state.selectedRow].name}.`,
		};
	}
	if (input === "s") {
		const changes = modelChangesFromState(state);
		return changes.length === 0
			? { ...state, message: "No model changes to save." }
			: { ...state, saved: true };
	}
	if (input === "r") {
		return {
			...state,
			draftModels: { ...state.initialModels },
			message: "Reset unsaved model changes.",
		};
	}
	if (input === "u") {
		const row = state.rows[state.selectedRow];
		return {
			...state,
			draftModels: { ...state.draftModels, [rowKey(row)]: null },
			message: `Clear ${row.name} repository override. Press s to save.`,
		};
	}
	if (input === "q") {
		return { ...state, mode: "done", message: "Cancelled without saving." };
	}
	return state;
}

function updateProviderPickerState(
	state: ModelTuiState,
	input: string,
	key: Keypress,
): ModelTuiState {
	const providers = filteredProviders(state);
	if (key.name === "up") {
		return { ...state, selectedOption: Math.max(0, state.selectedOption - 1) };
	}
	if (key.name === "down") {
		return {
			...state,
			selectedOption: Math.max(
				0,
				Math.min(providers.length - 1, state.selectedOption + 1),
			),
		};
	}
	if (key.name === "backspace" || key.name === "delete") {
		return {
			...state,
			providerFilter: state.providerFilter.slice(0, -1),
			selectedOption: 0,
		};
	}
	if (key.name === "tab") {
		return {
			...state,
			mode: "custom",
			customInput: "",
			message: "Type a provider/model value.",
		};
	}
	if (input === "q" || key.name === "escape") {
		return { ...state, mode: "table", message: "Edit cancelled." };
	}
	if (key.name === "return" && providers.length > 0) {
		return {
			...state,
			mode: "model-picker",
			selectedProvider: providers[state.selectedOption],
			selectedOption: 0,
			modelFilter: "",
			message: `Select a ${providers[state.selectedOption]} model.`,
		};
	}
	if (isTextInput(input)) {
		return {
			...state,
			providerFilter: `${state.providerFilter}${input}`,
			selectedOption: 0,
		};
	}
	return state;
}

function updateModelPickerState(
	state: ModelTuiState,
	input: string,
	key: Keypress,
): ModelTuiState {
	const models = filteredModelsForSelectedProvider(state);
	if (key.name === "up") {
		return { ...state, selectedOption: Math.max(0, state.selectedOption - 1) };
	}
	if (key.name === "down") {
		return {
			...state,
			selectedOption: Math.max(
				0,
				Math.min(models.length - 1, state.selectedOption + 1),
			),
		};
	}
	if (key.name === "backspace" || key.name === "delete") {
		return {
			...state,
			modelFilter: state.modelFilter.slice(0, -1),
			selectedOption: 0,
		};
	}
	if (key.name === "tab") {
		return {
			...state,
			mode: "custom",
			customInput: state.selectedProvider ? `${state.selectedProvider}/` : "",
			message: "Type a provider/model value.",
		};
	}
	if (key.name === "escape") {
		return {
			...state,
			mode: "provider-picker",
			selectedOption: 0,
			message: "Choose a provider.",
		};
	}
	if (input === "q") {
		return { ...state, mode: "table", message: "Edit cancelled." };
	}
	if (key.name === "return" && models.length > 0) {
		return setSelectedRowModel(state, models[state.selectedOption]);
	}
	if (isTextInput(input)) {
		return {
			...state,
			modelFilter: `${state.modelFilter}${input}`,
			selectedOption: 0,
		};
	}
	return state;
}

function updateCustomState(
	state: ModelTuiState,
	input: string,
	key: Keypress,
): ModelTuiState {
	if (key.name === "escape") {
		return {
			...state,
			mode: "table",
			customInput: "",
			message: "Edit cancelled.",
		};
	}
	if (key.name === "backspace" || key.name === "delete") {
		return { ...state, customInput: state.customInput.slice(0, -1) };
	}
	if (key.name === "return") {
		if (
			!/^[^/\s]+\/.+\S$/.test(state.customInput) ||
			/\s/.test(state.customInput)
		) {
			return { ...state, message: "Invalid model. Expected provider/model." };
		}
		return setSelectedRowModel(state, state.customInput);
	}
	if (input && input >= " " && input !== "\u007f") {
		return { ...state, customInput: `${state.customInput}${input}` };
	}
	return state;
}

function setSelectedRowModel(
	state: ModelTuiState,
	model: string,
): ModelTuiState {
	const row = state.rows[state.selectedRow];
	return {
		...state,
		mode: "table",
		selectedProvider: null,
		providerFilter: "",
		modelFilter: "",
		customInput: "",
		draftModels: { ...state.draftModels, [rowKey(row)]: model },
		options: [...new Set([...state.options, model])].sort(),
		message: `Set ${row.name} to ${model}. Press s to save or q to quit without saving.`,
	};
}

export function groupModelsByProvider(
	options: string[],
): Record<string, string[]> {
	const groups: Record<string, string[]> = {};
	for (const option of options) {
		const [provider] = option.split("/", 1);
		if (!provider) {
			continue;
		}
		groups[provider] = [...(groups[provider] ?? []), option];
	}
	const entries: Array<[string, string[]]> = Object.entries(groups).map(
		([provider, models]) => [provider, [...new Set(models)].sort()],
	);
	return Object.fromEntries(
		entries.sort(([left], [right]) => left.localeCompare(right)),
	);
}

export function optionWindow<T>(
	items: T[],
	selectedIndex: number,
	maxVisible: number,
): { start: number; end: number; items: Array<{ item: T; index: number }> } {
	if (items.length === 0) {
		return { start: 0, end: 0, items: [] };
	}
	const safeSelected = Math.max(0, Math.min(items.length - 1, selectedIndex));
	const half = Math.floor(maxVisible / 2);
	const start = Math.max(
		0,
		Math.min(items.length - maxVisible, safeSelected - half),
	);
	const end = Math.min(items.length, start + maxVisible);
	return {
		start,
		end,
		items: items.slice(start, end).map((item, offset) => ({
			item,
			index: start + offset,
		})),
	};
}

function filteredProviders(state: ModelTuiState): string[] {
	const providers = Object.keys(groupModelsByProvider(state.options));
	return filterItems(providers, state.providerFilter);
}

function filteredModelsForSelectedProvider(state: ModelTuiState): string[] {
	if (!state.selectedProvider) {
		return [];
	}
	const models =
		groupModelsByProvider(state.options)[state.selectedProvider] ?? [];
	return filterItems(models, state.modelFilter);
}

function filterItems(items: string[], filter: string): string[] {
	const normalized = filter.trim().toLowerCase();
	if (!normalized) {
		return items;
	}
	return items.filter((item) => item.toLowerCase().includes(normalized));
}

function isTextInput(input: string): boolean {
	return input.length === 1 && input >= " " && input !== "\u007f";
}

function rowKey(row: Pick<ModelTableRow, "kind" | "name">): string {
	return `${row.kind}:${row.name}`;
}

function tableHeader(): string {
	return `  ${pad("Agent", 18)} ${pad("Mode", 10)} ${pad("Source", 10)} ${pad("Effective model", 28)} ${pad("Variant", 10)} Repository override`;
}

function tableRule(): string {
	return `  ${"─".repeat(18)} ${"─".repeat(10)} ${"─".repeat(10)} ${"─".repeat(28)} ${"─".repeat(10)} ${"─".repeat(20)}`;
}

function pad(value: string, width: number): string {
	return value.length > width
		? `${value.slice(0, width - 1)}…`
		: value.padEnd(width);
}
