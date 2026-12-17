/**
 * Params each custom rule type takes, as documented by the scoring engine.
 * `knowledge_source` rules can only be added from the library.
 */

export interface RuleParamField {
	key: string;
	label: string;
	kind: "text" | "number" | "select" | "value" | "boolean";
	required?: boolean;
	initial?: string;
	options?: readonly string[];
	hint?: string;
	min?: number;
	max?: number;
}

export interface RuleTypeDefinition {
	value: string;
	label: string;
	description: string;
	fields: RuleParamField[];
}

/** Form values keyed by param key; booleans are "true" or "". */
export type RuleParamValues = Record<string, string>;

const COMPARE_OPERATORS = ["eq", "neq", "gt", "gte", "lt", "lte"] as const;

const WINDOW: RuleParamField = {
	key: "window_min",
	label: "Time window (minutes)",
	kind: "number",
	required: true,
	initial: "1440",
	min: 1,
	max: 525_600,
};

const MIN_HISTORY: RuleParamField = {
	key: "min_history",
	label: "Minimum past transactions",
	kind: "number",
	min: 1,
};

const GRAPH_PATH_FIELDS: RuleParamField[] = [
	{
		key: "motif",
		label: "Pattern",
		kind: "select",
		required: true,
		initial: "layering",
		options: ["layering", "circular", "peel_chain"],
	},
	{
		key: "score",
		label: "Score (0–1)",
		kind: "number",
		min: 0,
		max: 1,
		hint: "Defaults to 0.5.",
	},
];

export const RULE_TYPE_DEFINITIONS: RuleTypeDefinition[] = [
	{
		value: "amount",
		label: "Amount threshold",
		description: "Fires when the amount reaches a limit.",
		fields: [
			{
				key: "gte",
				label: "Amount at least",
				kind: "number",
				required: true,
				min: 0,
			},
			{ key: "flag", label: "Flag", kind: "text" },
		],
	},
	{
		value: "compare",
		label: "Field comparison",
		description: "Compares one field you send with a value.",
		fields: [
			{ key: "field", label: "Field", kind: "text", required: true },
			{
				key: "op",
				label: "Operator",
				kind: "select",
				required: true,
				initial: "eq",
				options: COMPARE_OPERATORS,
			},
			{
				key: "value",
				label: "Value",
				kind: "value",
				required: true,
				hint: "A number, true, false or text. Text works with eq and neq only.",
			},
		],
	},
	{
		value: "range",
		label: "Value range",
		description: "Fires when a number falls inside (or outside) a range.",
		fields: [
			{
				key: "field",
				label: "Field",
				kind: "text",
				required: true,
				initial: "amount",
			},
			{ key: "min", label: "Minimum", kind: "number" },
			{ key: "max", label: "Maximum", kind: "number" },
			{ key: "outside", label: "Fire outside the range", kind: "boolean" },
		],
	},
	{
		value: "velocity",
		label: "Velocity",
		description: "Too many transactions from the same value in a time window.",
		fields: [
			{
				key: "field",
				label: "Group by field",
				kind: "text",
				required: true,
				initial: "customer_ref",
			},
			{
				key: "count",
				label: "Transaction count",
				kind: "number",
				required: true,
				min: 1,
				hint: "Includes the transaction being scored.",
			},
			{ ...WINDOW, initial: "60" },
		],
	},
	{
		value: "sum",
		label: "Cumulative sum",
		description: "A running total reaches a limit in a time window.",
		fields: [
			{
				key: "field",
				label: "Group by field",
				kind: "text",
				required: true,
				initial: "customer_ref",
			},
			{
				key: "value_field",
				label: "Field to add up",
				kind: "text",
				required: true,
				initial: "amount",
			},
			{
				key: "gte",
				label: "Total at least",
				kind: "number",
				required: true,
				min: 0,
			},
			WINDOW,
			{
				key: "filter_field",
				label: "Only where field",
				kind: "text",
				hint: "Optional, e.g. channel.",
			},
			{
				key: "filter_value",
				label: "Equals",
				kind: "text",
				hint: "Optional, e.g. cash.",
			},
		],
	},
	{
		value: "graph",
		label: "Shared connections",
		description: "One value linked to many different others.",
		fields: [
			{ key: "field", label: "Shared field", kind: "text", required: true },
			{
				key: "distinct",
				label: "Count different",
				kind: "text",
				required: true,
				initial: "customer_ref",
			},
			{
				key: "threshold",
				label: "At least this many",
				kind: "number",
				required: true,
				min: 1,
			},
			WINDOW,
		],
	},
	{
		value: "graph_path",
		label: "Money path pattern",
		description: "Needs customer_ref and counterparty_account.",
		fields: GRAPH_PATH_FIELDS,
	},
	{
		value: "graph_ring",
		label: "Money ring pattern",
		description: "Needs customer_ref and counterparty_account.",
		fields: GRAPH_PATH_FIELDS,
	},
	{
		value: "geo",
		label: "Location mismatch",
		description: "Fires when two location fields are present and differ.",
		fields: [
			{
				key: "a",
				label: "First field",
				kind: "text",
				required: true,
				initial: "country",
			},
			{
				key: "b",
				label: "Second field",
				kind: "text",
				required: true,
				initial: "card_country",
			},
		],
	},
	{
		value: "baseline_dev",
		label: "Unusual amount",
		description:
			"Amount far from the customer's usual spend. Needs customer_ref.",
		fields: [
			{
				key: "z",
				label: "Deviation (z-score)",
				kind: "number",
				required: true,
				initial: "4",
				min: 0,
			},
			MIN_HISTORY,
		],
	},
	{
		value: "time_anomaly",
		label: "Unusual time",
		description:
			"Activity at a time the customer rarely uses. Needs customer_ref.",
		fields: [
			{
				key: "rarity",
				label: "Rarity (0–1)",
				kind: "number",
				required: true,
				initial: "0.85",
				min: 0,
				max: 1,
			},
			MIN_HISTORY,
		],
	},
	{
		value: "ml_gate",
		label: "Model score gate",
		description: "Needs a model_score field on every score request.",
		fields: [
			{
				key: "value",
				label: "Model score at least (0–1)",
				kind: "number",
				required: true,
				initial: "0.85",
				min: 0,
				max: 1,
			},
		],
	},
];

export function getRuleTypeDefinition(type: string) {
	return RULE_TYPE_DEFINITIONS.find((definition) => definition.value === type);
}

export function formatRuleType(type: string) {
	return getRuleTypeDefinition(type)?.label ?? type.replace(/_/g, " ");
}

export function getInitialParamValues(type: string): RuleParamValues {
	return Object.fromEntries(
		(getRuleTypeDefinition(type)?.fields ?? []).map((field) => [
			field.key,
			field.initial ?? "",
		]),
	);
}

function parseValue(raw: string): string | number | boolean {
	if (raw === "true") return true;
	if (raw === "false") return false;
	const number = Number(raw);
	return Number.isFinite(number) ? number : raw;
}

/** Validates the form and shapes it into the `params` object the engine expects. */
export function buildRuleParams(
	type: string,
	values: RuleParamValues,
): { params: Record<string, unknown> } | { error: string } {
	const definition = getRuleTypeDefinition(type);
	if (!definition) return { error: "Choose a rule type" };

	const params: Record<string, unknown> = {};
	for (const field of definition.fields) {
		const raw = (values[field.key] ?? "").trim();
		if (!raw) {
			if (field.required) return { error: `${field.label} is required` };
			continue;
		}
		if (field.kind === "number") {
			const number = Number(raw);
			if (!Number.isFinite(number)) {
				return { error: `${field.label} must be a number` };
			}
			if (field.min !== undefined && number < field.min) {
				return { error: `${field.label} must be at least ${field.min}` };
			}
			if (field.max !== undefined && number > field.max) {
				return { error: `${field.label} must be at most ${field.max}` };
			}
			params[field.key] = number;
		} else if (field.kind === "value") {
			params[field.key] = parseValue(raw);
		} else if (field.kind === "boolean") {
			params[field.key] = true;
		} else {
			params[field.key] = raw;
		}
	}

	if (
		type === "compare" &&
		typeof params.value === "string" &&
		params.op !== "eq" &&
		params.op !== "neq"
	) {
		return { error: "Text values only work with eq and neq" };
	}
	if (type === "range" && !("min" in params) && !("max" in params)) {
		return { error: "Set a minimum, a maximum or both" };
	}
	if (type === "sum") {
		const { filter_field: field, filter_value: value, ...rest } = params;
		if (Boolean(field) !== Boolean(value)) {
			return { error: "Fill in both filter boxes or neither" };
		}
		return { params: field ? { ...rest, filter: { field, value } } : rest };
	}

	return { params };
}
