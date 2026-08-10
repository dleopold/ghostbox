import { emitKeypressEvents } from "node:readline";
import { discoverOpencodeModelOptions } from "./model-discovery.js";
import {
	type ModelSessionEvidence,
	formatModelSessionEvidence,
	modelSessionEvidenceInput,
	observeModelSessionEvidence,
} from "./model-session-evidence.js";
import type {
	EffectiveModelTableRow,
	ModelChange,
	ModelCommandResult,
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
	| "variant-picker"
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
	pendingModel: string | null;
	message: string;
	rows: Array<ModelTableRow | EffectiveModelTableRow>;
	draftModels: Record<string, string | null>;
	initialModels: Record<string, string | null>;
	draftVariants: Record<string, string | null>;
	initialVariants: Record<string, string | null>;
	variantsByModel: Record<string, string[]> | null;
	options: string[];
	saved: boolean;
	sessionEvidence: ModelSessionEvidence;
}

interface Keypress {
	name?: string;
	sequence?: string;
	ctrl?: boolean;
}

export interface ModelTuiInput {
	isTTY?: boolean;
	setRawMode?(enabled: boolean): void;
	resume(): void;
	pause(): void;
	on(event: "keypress", listener: (input: string, key: Keypress) => void): void;
	removeListener(
		event: "keypress",
		listener: (input: string, key: Keypress) => void,
	): void;
}

export interface ModelTuiOutput {
	columns?: number;
	write(value: string): void;
	on(event: "resize", listener: () => void): void;
	removeListener(event: "resize", listener: () => void): void;
}

export interface ModelTuiRuntime {
	input: ModelTuiInput;
	output: ModelTuiOutput;
	initializeInput(input: ModelTuiInput): void;
	applyChanges(
		cwd: string,
		changes: ModelChange[],
	): Promise<ModelCommandResult>;
}

export async function runModelTui(
	cwd: string,
	options: { serverUrl?: string; session?: string } = {},
): Promise<void> {
	const rows = await listModelTableRows(cwd);
	const [discovered, sessionEvidence] = await Promise.all([
		discoverOpencodeModelOptions(),
		observeModelSessionEvidence(
			modelSessionEvidenceInput(options.serverUrl, options.session),
		),
	]);
	return runModelTuiSession(
		cwd,
		createModelTuiState(
			rows,
			discovered.models,
			discovered.message,
			discovered.variantsByModel,
			sessionEvidence,
		),
	);
}

export async function runModelTuiSession(
	cwd: string,
	initialState: ModelTuiState,
	runtime: ModelTuiRuntime = defaultModelTuiRuntime(),
): Promise<void> {
	let state = initialState;
	const { input, output } = runtime;

	const render = () => {
		output.write("\x1b[2J\x1b[H");
		output.write(renderModelTui(state, output.columns ?? 100));
	};

	let completionMessage: string | null = null;
	let rawModeEnabled = false;
	let resumed = false;
	let alternateScreenEnabled = false;
	let resolveCompletion: (() => void) | null = null;
	let rejectCompletion: ((error: unknown) => void) | null = null;
	const onResize = () => render();
	const onKeypress = async (inputValue: string, key: Keypress = {}) => {
		try {
			state = updateModelTuiState(state, inputValue, key);
			if (state.saved) {
				const result = await runtime.applyChanges(
					cwd,
					modelChangesFromState(state),
				);
				completionMessage = modelTuiCompletionMessage(result);
				state = { ...state, mode: "done", message: completionMessage };
			}
			render();
			if (state.mode === "done") resolveCompletion?.();
		} catch (error) {
			rejectCompletion?.(error);
		}
	};
	try {
		runtime.initializeInput(input);
		if (input.isTTY) {
			input.setRawMode?.(true);
			rawModeEnabled = true;
		}
		input.resume();
		resumed = true;
		output.write("\x1b[?1049h");
		alternateScreenEnabled = true;
		input.on("keypress", onKeypress);
		output.on("resize", onResize);
		render();
		await new Promise<void>((resolve, reject) => {
			resolveCompletion = resolve;
			rejectCompletion = reject;
		});
	} finally {
		input.removeListener("keypress", onKeypress);
		output.removeListener("resize", onResize);
		if (rawModeEnabled) input.setRawMode?.(false);
		if (resumed) input.pause();
		if (alternateScreenEnabled) output.write("\x1b[?1049l");
		if (completionMessage) output.write(`${completionMessage}\n`);
	}
}

function defaultModelTuiRuntime(): ModelTuiRuntime {
	const input = process.stdin;
	return {
		input,
		output: process.stdout,
		initializeInput: (stream) =>
			emitKeypressEvents(stream as NodeJS.ReadStream),
		applyChanges: applyModelChanges,
	};
}

export function modelTuiCompletionMessage(result: ModelCommandResult): string {
	return result.message;
}

export function createModelTuiState(
	rows: Array<ModelTableRow | EffectiveModelTableRow>,
	discoveredOptions: string[] = [],
	discoveryMessage?: string,
	variantsByModel: Record<string, string[]> | null = null,
	sessionEvidence: ModelSessionEvidence = { status: "not-requested" },
): ModelTuiState {
	const initialModels = Object.fromEntries(
		rows.map((row) => [
			rowKey(row),
			"overrideModel" in row ? row.overrideModel : row.model,
		]),
	);
	const initialVariants: Record<string, string | null> = Object.fromEntries(
		rows.map((row) => [rowKey(row), row.variant ?? null]),
	);
	return {
		mode: "table",
		selectedRow: 0,
		selectedOption: 0,
		selectedProvider: null,
		providerFilter: "",
		modelFilter: "",
		customInput: "",
		pendingModel: null,
		message:
			discoveryMessage ??
			"Use ↑/↓ to move, Enter to edit, u to clear, s to save, r to reset, q to quit.",
		rows,
		draftModels: { ...initialModels },
		initialModels,
		draftVariants: { ...initialVariants },
		initialVariants,
		variantsByModel,
		options: mergeModelOptions(modelOptionsForRows(rows), discoveredOptions),
		saved: false,
		sessionEvidence,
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
	if (state.mode === "variant-picker") {
		return updateVariantPickerState(state, input, key);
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
		const variant = state.draftVariants[key];
		if (
			model === state.initialModels[key] &&
			variant === state.initialVariants[key]
		) {
			return [];
		}
		return [
			{
				name: row.name,
				kind: row.kind,
				...(model !== state.initialModels[key] ? { model } : {}),
				...(row.kind === "agent" &&
				(model !== null || model === state.initialModels[key]) &&
				variant !== state.initialVariants[key]
					? { variant }
					: {}),
			},
		];
	});
}

export function renderModelTui(state: ModelTuiState, width: number): string {
	const compact = width < 72;
	const lines = [
		"Ghostbox model configuration",
		"",
		compact ? "Agent / configured model" : tableHeader(),
		compact ? "─".repeat(Math.max(20, Math.min(width, 72))) : tableRule(),
	];
	state.rows.forEach((row, index) => {
		const selected = state.mode === "table" && index === state.selectedRow;
		const marker = selected ? "›" : " ";
		const draftModel = displayedDraftModel(state, row);
		const source = displayedDraftSource(state, row);
		const draftVariant = displayedDraftVariant(state, row);
		const compatibility = variantCompatibilityLabel(
			state,
			row,
			draftModel,
			draftVariant,
		);
		lines.push(
			compact
				? `${marker} ${row.name} [${row.mode}] ${draftModel ?? "(unset)"} (${draftVariant ?? "no variant"}; ${compatibility})`
				: `${marker} ${pad(row.name, 18)} ${pad(row.mode, 10)} ${pad(source, 10)} ${pad(draftModel ?? "(unset)", 28)} ${pad(draftVariant ?? "(unset)", 10)} ${compatibility}`,
		);
	});
	lines.push(
		"",
		formatModelSessionEvidence(state.sessionEvidence),
		state.message,
	);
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
	if (state.mode === "variant-picker") {
		const variants = variantsForPendingModel(state);
		lines.push(
			"",
			`Select variant for ${state.pendingModel ?? "model"}`,
			"Enter select   u no variant   Esc back   q cancel",
		);
		for (const [index, variant] of variants.entries()) {
			lines.push(`${index === state.selectedOption ? "›" : " "} ${variant}`);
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
			pendingModel: null,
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
			draftVariants: { ...state.initialVariants },
			message: "Reset unsaved model changes.",
		};
	}
	if (input === "u") {
		const row = state.rows[state.selectedRow];
		return {
			...state,
			draftModels: { ...state.draftModels, [rowKey(row)]: null },
			draftVariants: { ...state.draftVariants, [rowKey(row)]: null },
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
		return selectModel(state, models[state.selectedOption]);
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
		return selectModel(state, state.customInput);
	}
	if (input && input >= " " && input !== "\u007f") {
		return { ...state, customInput: `${state.customInput}${input}` };
	}
	return state;
}

function selectModel(state: ModelTuiState, model: string): ModelTuiState {
	const row = state.rows[state.selectedRow];
	if (row.kind !== "agent") return setSelectedRowModel(state, model, null);
	if (state.variantsByModel !== null) {
		const variants = state.variantsByModel[model];
		if (variants === undefined) {
			return {
				...setSelectedRowModel(state, model, null),
				message: `Set ${row.name} to ${model} without a variant; OpenCode metadata is unverified for this model. Press s to save or q to quit without saving.`,
			};
		}
		if (variants.length > 0) {
			return {
				...state,
				mode: "variant-picker",
				pendingModel: model,
				selectedOption: 0,
				message: `Select a variant supported by ${model}.`,
			};
		}
		return {
			...setSelectedRowModel(state, model, null),
			message: `Set ${row.name} to ${model}; OpenCode metadata reports no supported variants. Press s to save or q to quit without saving.`,
		};
	}
	return {
		...setSelectedRowModel(state, model, null),
		message: `Set ${row.name} to ${model} without a variant; OpenCode metadata is unavailable, so variant compatibility is unverified. Press s to save or q to quit without saving.`,
	};
}

function updateVariantPickerState(
	state: ModelTuiState,
	input: string,
	key: Keypress,
): ModelTuiState {
	const variants = variantsForPendingModel(state);
	if (key.name === "up") {
		return { ...state, selectedOption: Math.max(0, state.selectedOption - 1) };
	}
	if (key.name === "down") {
		return {
			...state,
			selectedOption: Math.min(variants.length - 1, state.selectedOption + 1),
		};
	}
	if (key.name === "escape")
		return { ...state, mode: "model-picker", pendingModel: null };
	if (input === "q")
		return {
			...state,
			mode: "table",
			pendingModel: null,
			message: "Edit cancelled.",
		};
	if (input === "u" && state.pendingModel) {
		return {
			...setSelectedRowModel(state, state.pendingModel, null),
			message: `Set ${state.rows[state.selectedRow].name} to ${state.pendingModel} with no variant. Press s to save or q to quit without saving.`,
		};
	}
	if (key.name === "return" && state.pendingModel && variants.length > 0) {
		return setSelectedRowModel(
			state,
			state.pendingModel,
			variants[state.selectedOption],
		);
	}
	return state;
}

function setSelectedRowModel(
	state: ModelTuiState,
	model: string,
	variant: string | null,
): ModelTuiState {
	const row = state.rows[state.selectedRow];
	const key = rowKey(row);
	const modelOverride =
		row.kind === "agent" &&
		variant === null &&
		state.initialModels[key] === null &&
		model === effectiveModelForRow(row)
			? null
			: model;
	return {
		...state,
		mode: "table",
		selectedProvider: null,
		providerFilter: "",
		modelFilter: "",
		customInput: "",
		pendingModel: null,
		draftModels: { ...state.draftModels, [key]: modelOverride },
		draftVariants: { ...state.draftVariants, [key]: variant },
		options: [...new Set([...state.options, model])].sort(),
		message: `Set ${row.name} to ${model}${variant ? ` (${variant})` : ""}. Press s to save or q to quit without saving.`,
	};
}

function variantsForPendingModel(state: ModelTuiState): string[] {
	if (!state.pendingModel || !state.variantsByModel) return [];
	return state.variantsByModel[state.pendingModel] ?? [];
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
	return `  ${pad("Agent", 18)} ${pad("Mode", 10)} ${pad("Source", 10)} ${pad("Draft model", 28)} ${pad("Variant", 10)} Compatibility`;
}

function tableRule(): string {
	return `  ${"─".repeat(18)} ${"─".repeat(10)} ${"─".repeat(10)} ${"─".repeat(28)} ${"─".repeat(10)} ${"─".repeat(20)}`;
}

function effectiveModelForRow(
	row: ModelTableRow | EffectiveModelTableRow,
): string | null {
	return "effectiveModel" in row ? row.effectiveModel : row.model;
}

function displayedDraftModel(
	state: ModelTuiState,
	row: ModelTableRow | EffectiveModelTableRow,
): string | null {
	const key = rowKey(row);
	const override = state.draftModels[key];
	if (override !== null) return override;
	if ("effectiveModel" in row) {
		if ("inheritedModel" in row) {
			if (typeof row.inheritedModel === "string") return row.inheritedModel;
			if (row.inheritedModel === null) return null;
		}
		return state.initialModels[key] === null &&
			typeof row.effectiveModel === "string"
			? row.effectiveModel
			: null;
	}
	return state.initialModels[key] === null ? effectiveModelForRow(row) : null;
}

function displayedDraftVariant(
	state: ModelTuiState,
	row: ModelTableRow | EffectiveModelTableRow,
): string | null {
	const override = state.draftVariants[rowKey(row)];
	if (override !== null) return override;
	if ("effectiveModel" in row && "inheritedVariant" in row) {
		if (typeof row.inheritedVariant === "string") return row.inheritedVariant;
		if (row.inheritedVariant === null) return null;
	}
	if (
		"effectiveVariant" in row &&
		typeof row.effectiveVariant === "string" &&
		state.initialVariants[rowKey(row)] === null
	)
		return row.effectiveVariant;
	return null;
}

function displayedDraftSource(
	state: ModelTuiState,
	row: ModelTableRow | EffectiveModelTableRow,
): string {
	if (!("effectiveModel" in row)) return row.source;
	const override = state.draftModels[rowKey(row)];
	if (override !== null) return "repository";
	if ("inheritedSource" in row && typeof row.inheritedSource === "string")
		return row.inheritedSource;
	return state.initialModels[rowKey(row)] === null &&
		typeof row.effectiveSource === "string"
		? row.effectiveSource
		: "unset";
}

function variantCompatibilityLabel(
	state: ModelTuiState,
	row: ModelTableRow | EffectiveModelTableRow,
	model: string | null,
	variant: string | null,
): string {
	if (row.kind !== "agent") return "not applicable";
	if (state.variantsByModel === null) return "metadata unavailable";
	if (model === null || state.variantsByModel[model] === undefined)
		return "metadata unverified";
	const variants = state.variantsByModel[model];
	if (variants.length === 0) return "no variants";
	if (variant !== null && !variants.includes(variant))
		return "unsupported variant";
	return variant === null ? "no variant" : "supported";
}

function pad(value: string, width: number): string {
	return value.length > width
		? `${value.slice(0, width - 1)}…`
		: value.padEnd(width);
}
