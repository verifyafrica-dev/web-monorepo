import { defaultStringifySearch } from "@tanstack/react-router";
import type {
	TmCase,
	TmCasePriority,
	TmCaseStatus,
	TmCreateCasePayload,
	TmCreateMonitorPayload,
	TmFeature,
	TmIndustry,
	TmMonitorStatus,
	TmReportStatus,
	TmVerdict,
	TmWebhookEventStatus,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { z } from "zod";

/* -------------------------------------------------------------------------- */
/* Tabs / search params                                                       */
/* -------------------------------------------------------------------------- */

export const TM_TABS = [
	"overview",
	"templates",
	"monitors",
	"scores",
	"cases",
	"reports",
	"playground",
] as const;
export type TmTab = (typeof TM_TABS)[number];

export const tmSearchSchema = z.object({
	tab: z.enum(TM_TABS).optional(),
	/** The case, report or transaction to open on that tab. */
	id: z.string().max(128).optional().catch(undefined),
});

export type TmSearchParams = z.infer<typeof tmSearchSchema>;

export function getTmItemUrl(
	tab: "scores" | "cases" | "reports",
	id: string,
): string {
	// The router's own format, which keeps an all-digit transaction id as text.
	return `${window.location.origin}/app/products/transaction-monitoring${defaultStringifySearch({ tab, id })}`;
}

/** Changing tab drops the linked item, which only means something on its own tab. */
export function mergeTmSearchParams(
	current: TmSearchParams,
	patch: Partial<TmSearchParams>,
): TmSearchParams {
	const nextTab = patch.tab ?? current.tab ?? "overview";
	return nextTab === "overview" ? {} : { tab: nextTab };
}

/* -------------------------------------------------------------------------- */
/* Labels                                                                     */
/* -------------------------------------------------------------------------- */

export const TM_EVENT_OPTIONS = [
	{ value: "transfer", label: "Transfer" },
	{ value: "payout", label: "Payout" },
	{ value: "wallet_funding", label: "Wallet funding" },
	{ value: "checkout", label: "Checkout" },
	{ value: "login", label: "Login" },
	{ value: "registration", label: "Registration" },
] as const;

/** Industry slugs Autogon (and the backend) use for the hardcoded templates. */
export const TM_INDUSTRY_OPTIONS = [
	{ value: "banking", label: "Banking" },
	{ value: "fintech", label: "Fintech / PSP" },
	{ value: "igaming", label: "Sports betting / iGaming" },
	{ value: "marketplace", label: "E-commerce / Marketplace" },
	{ value: "crypto", label: "Crypto / Digital assets" },
	{ value: "lending", label: "Lending / BNPL" },
	{ value: "insurance", label: "Insurance" },
	{ value: "ecommerce", label: "E-commerce" },
	{ value: "card", label: "Card / Payments" },
	{ value: "health", label: "Healthcare" },
	{ value: "energy", label: "Energy / Utilities" },
	{ value: "education", label: "Education / EdTech" },
	{ value: "general", label: "General / other" },
] as const;

export const TM_APP_LABELS: Record<string, string> = {
	web: "Web",
	mobile: "Mobile",
	api: "API",
};

export function formatAppLabel(app: string | null | undefined) {
	if (!app) return "—";
	return TM_APP_LABELS[app] ?? titleCase(app);
}

export const TM_FEATURE_GROUP_META: Record<
	string,
	{ label: string; description: string }
> = {
	aml: {
		label: "AML & fraud",
		description:
			"Structuring, layering, mule networks, sanctions and geo checks.",
	},
	card: {
		label: "Card & e-commerce",
		description:
			"Card testing, shared cards, chargebacks and card/IP mismatches.",
	},
	lending: {
		label: "Lending",
		description: "Loan stacking and bust-out rings.",
	},
	crypto: {
		label: "Crypto",
		description: "Risky counterparties, mixers, drainers and ramp layering.",
	},
	identity: {
		label: "Identity",
		description: "Credential dumps and synthetic-identity signals.",
	},
};

export function getFeatureGroupLabel(group: string) {
	return TM_FEATURE_GROUP_META[group]?.label ?? titleCase(group);
}

export function titleCase(value: string) {
	return value
		.replace(/[_-]+/g, " ")
		.replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatEventLabel(event: string | null | undefined) {
	if (!event) return "Any event";
	return (
		TM_EVENT_OPTIONS.find((option) => option.value === event)?.label ??
		titleCase(event)
	);
}

export interface TmSelectOption {
	value: string;
	label: string;
}

/**
 * Prefer the industries served by the API (so new packs show up without a
 * deploy) and fall back to the bundled list. A `current` value the API doesn't
 * know about (legacy monitor/template) is kept so the select can still show it.
 */
export function resolveIndustryOptions(
	apiIndustries: readonly TmIndustry[] | undefined,
	current?: string,
): TmSelectOption[] {
	const options: TmSelectOption[] =
		apiIndustries && apiIndustries.length > 0
			? apiIndustries.map((industry) => ({
					value: industry.slug,
					label: industry.label,
				}))
			: TM_INDUSTRY_OPTIONS.map((option) => ({
					value: option.value,
					label: option.label,
				}));
	if (current && !options.some((option) => option.value === current)) {
		options.push({ value: current, label: formatIndustryLabel(current) });
	}
	return options;
}

export function formatIndustryLabel(industry: string | null | undefined) {
	if (!industry) return "—";
	return (
		TM_INDUSTRY_OPTIONS.find((option) => option.value === industry)?.label ??
		titleCase(industry)
	);
}

/** Field keys in the data contract are snake_case (`customer_ref`). */
export function formatFieldLabel(field: string) {
	return titleCase(field);
}

export function formatWeight(weight: number) {
	return weight.toFixed(2);
}

export function formatDateTime(value: string | null | undefined) {
	if (!value) return "—";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return date.toLocaleString(undefined, {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function formatAmount(amount: number | null | undefined) {
	if (amount === null || amount === undefined) return "—";
	return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/* -------------------------------------------------------------------------- */
/* Badge styling                                                              */
/* -------------------------------------------------------------------------- */

export const VERDICT_BADGE_CLASS: Record<TmVerdict, string> = {
	allow: "border-emerald-200 bg-emerald-50 text-emerald-700",
	review: "border-amber-300 bg-amber-50 text-amber-800",
	block: "border-red-200 bg-red-50 text-red-700",
};

export const MONITOR_STATUS_BADGE_CLASS: Record<TmMonitorStatus, string> = {
	active: "border-emerald-200 bg-emerald-50 text-emerald-700",
	disabled: "border-border bg-muted text-muted-foreground",
};

export const CASE_STATUS_BADGE_CLASS: Record<TmCaseStatus, string> = {
	open: "border-blue-200 bg-blue-50 text-blue-700",
	investigating: "border-amber-300 bg-amber-50 text-amber-800",
	escalated: "border-red-200 bg-red-50 text-red-700",
	closed: "border-border bg-muted text-muted-foreground",
	sar_filed: "border-violet-200 bg-violet-50 text-violet-700",
};

export const CASE_PRIORITY_BADGE_CLASS: Record<TmCasePriority, string> = {
	low: "border-border bg-muted text-muted-foreground",
	medium: "border-blue-200 bg-blue-50 text-blue-700",
	high: "border-amber-300 bg-amber-50 text-amber-800",
	critical: "border-red-200 bg-red-50 text-red-700",
};

export function formatCaseStatus(status: string) {
	return status === "sar_filed" ? "SAR filed" : titleCase(status);
}

interface CaseFlowAction {
	label: string;
	to: TmCaseStatus;
	/** The natural next step, when there is one. */
	isPrimary?: boolean;
}

const CASE_FLOW: Record<
	TmCaseStatus,
	{ current: number; description: string; actions: CaseFlowAction[] }
> = {
	open: {
		current: 0,
		description: "Nobody has started on this case yet.",
		actions: [
			{ label: "Start investigating", to: "investigating", isPrimary: true },
			{ label: "Escalate", to: "escalated" },
			{ label: "Close case", to: "closed" },
		],
	},
	investigating: {
		current: 1,
		description:
			"Decide whether the activity is suspicious. Draft a report below if it is, escalate it for a second opinion, or close the case if it isn't.",
		actions: [
			{ label: "Escalate", to: "escalated" },
			{ label: "Close case", to: "closed" },
		],
	},
	escalated: {
		current: 1,
		description:
			"Waiting for a senior decision. Draft a report below if the activity is suspicious, or close the case if it isn't.",
		actions: [
			{ label: "Return to investigating", to: "investigating" },
			{ label: "Close case", to: "closed" },
		],
	},
	closed: {
		current: 2,
		description: "Closed. Reopen it if something new comes up.",
		actions: [{ label: "Reopen case", to: "investigating", isPrimary: true }],
	},
	sar_filed: {
		current: 2,
		description:
			"A report was filed with the regulator. This case is finished.",
		actions: [],
	},
};

/** How a case's status reads to an analyst. Only offers moves the backend will accept. */
export function getCaseFlow(
	item: Pick<TmCase, "status" | "allowed_next_statuses">,
	hasFiledReport: boolean,
) {
	const flow = CASE_FLOW[item.status];
	const canFinish =
		hasFiledReport && item.allowed_next_statuses.includes("sar_filed");
	const actions = flow.actions.filter(({ to }) =>
		item.allowed_next_statuses.includes(to),
	);
	return {
		steps: [
			"Open",
			item.status === "escalated" ? "Escalated" : "Investigating",
			flow.current === 2 ? formatCaseStatus(item.status) : "Resolved",
		],
		current: flow.current,
		isResolved: flow.current === 2,
		description: canFinish
			? "A report has been filed with the regulator, so this case can be finished."
			: flow.description,
		actions: canFinish
			? [
					{
						label: "Finish as SAR filed",
						to: "sar_filed" as const,
						isPrimary: true,
					},
					...actions,
				]
			: actions,
	};
}

export const REPORT_STATUS_BADGE_CLASS: Record<TmReportStatus, string> = {
	draft: "border-border bg-muted text-muted-foreground",
	ready: "border-blue-200 bg-blue-50 text-blue-700",
	filed: "border-violet-200 bg-violet-50 text-violet-700",
};

/** Button label for moving a report to `status`. */
export function formatReportAction(status: TmReportStatus) {
	if (status === "ready") return "Mark ready";
	return `Move to ${titleCase(status)}`;
}

export const WEBHOOK_STATUS_BADGE_CLASS: Record<TmWebhookEventStatus, string> =
	{
		pending: "border-amber-300 bg-amber-50 text-amber-800",
		success: "border-emerald-200 bg-emerald-50 text-emerald-700",
		failure: "border-red-200 bg-red-50 text-red-700",
	};

/* -------------------------------------------------------------------------- */
/* Pagination                                                                 */
/* -------------------------------------------------------------------------- */

export const TM_PAGE_SIZE = 20;

/** Keep the requested page inside the range the API reports. */
export function clampPage(page: number, totalPages: number | undefined) {
	const max = Math.max(totalPages ?? 1, 1);
	return Math.min(Math.max(page, 1), max);
}

/* -------------------------------------------------------------------------- */
/* Cases                                                                      */
/* -------------------------------------------------------------------------- */

export interface CaseFormState {
	title: string;
	monitorId: string;
	priority: TmCasePriority;
	suspectRef: string;
	amount: string;
	assignee: string;
	summary: string;
	transactionIds: string[];
	/** Typed but not added yet; sent with the rest. */
	transactionInput: string;
}

export const EMPTY_CASE_FORM: CaseFormState = {
	title: "",
	monitorId: "",
	priority: "medium",
	suspectRef: "",
	amount: "",
	assignee: "",
	summary: "",
	transactionIds: [],
	transactionInput: "",
};

export const MAX_CASE_TITLE_LENGTH = 255;

export const CaseFormSchema = z.object({
	title: z
		.string()
		.trim()
		.min(1, "Give the case a title")
		.max(MAX_CASE_TITLE_LENGTH, "Title is too long"),
	monitorId: z.string(),
	priority: z.enum(["low", "medium", "high", "critical"]),
	suspectRef: z.string().trim().max(255, "Reference is too long"),
	amount: z
		.string()
		.trim()
		.refine(
			(value) =>
				value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0),
			"Enter a valid amount",
		),
	assignee: z.union([z.literal(""), z.email("Enter a valid email")]),
	summary: z.string(),
	transactionIds: z.array(z.string()),
	transactionInput: z.string(),
});

/** Adds the ids in `input` (one, or several split by commas, spaces or lines). */
export function addTransactionIds(ids: string[], input: string) {
	return [...new Set([...ids, ...input.split(/[\s,;]+/).filter(Boolean)])];
}

/** Only sends the optional fields the user actually filled in. */
export function buildCreateCasePayload(
	form: CaseFormState,
): TmCreateCasePayload {
	const suspectRef = form.suspectRef.trim();
	const amount = form.amount.trim();
	const assignee = form.assignee.trim();
	const summary = form.summary.trim();
	const transactionIds = addTransactionIds(
		form.transactionIds,
		form.transactionInput,
	);
	return {
		title: form.title.trim(),
		priority: form.priority,
		...(form.monitorId ? { monitor_id: form.monitorId } : {}),
		...(suspectRef ? { suspect_ref: suspectRef } : {}),
		...(amount ? { amount_at_risk: Number(amount) } : {}),
		...(assignee ? { assignee } : {}),
		...(summary ? { summary } : {}),
		...(transactionIds.length > 0 ? { transaction_ids: transactionIds } : {}),
	};
}

export function formatSlaDue(value: string | null | undefined) {
	if (!value) return "No SLA";
	const due = new Date(value);
	if (Number.isNaN(due.getTime())) return "No SLA";
	const overdue = due.getTime() < Date.now();
	return `${formatDateTime(value)}${overdue ? " (overdue)" : ""}`;
}

/* -------------------------------------------------------------------------- */
/* Monitor builder                                                            */
/* -------------------------------------------------------------------------- */

/** key → weight (0–1). A key being present means the feature is selected. */
export type FeatureSelection = Record<string, number>;

export const MAX_MONITOR_NAME_LENGTH = 255;

/** Mirrors the backend slug used inside the Omniguard function name. */
export function slugifyMonitorName(name: string) {
	return name
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 64)
		.replace(/-+$/g, "");
}

export interface MonitorFormState {
	name: string;
	event: string;
	region: string;
	industry: string;
	autoCaseEnabled: boolean;
	autoCaseThreshold: number;
	alertEnabled: boolean;
	alertThreshold: number;
	alertEmail: string;
	isDefault: boolean;
}

export const DEFAULT_AUTO_CASE_THRESHOLD = 70;
export const DEFAULT_ALERT_THRESHOLD = 50;

export const EMPTY_MONITOR_FORM: MonitorFormState = {
	name: "",
	event: "transfer",
	region: "NG",
	industry: "fintech",
	autoCaseEnabled: true,
	autoCaseThreshold: DEFAULT_AUTO_CASE_THRESHOLD,
	alertEnabled: false,
	alertThreshold: DEFAULT_ALERT_THRESHOLD,
	alertEmail: "",
	isDefault: false,
};

export const MonitorFormSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(1, "Give your monitor a name")
			.max(MAX_MONITOR_NAME_LENGTH, "Name is too long"),
		event: z.string().min(1, "Choose an event"),
		region: z
			.string()
			.trim()
			.min(2, "Enter a region code, e.g. NG")
			.max(16, "Region code is too long"),
		industry: z.string().min(1, "Choose an industry"),
		autoCaseEnabled: z.boolean(),
		autoCaseThreshold: z.number().int().min(0).max(100),
		alertEnabled: z.boolean(),
		alertThreshold: z.number().int().min(0).max(100),
		alertEmail: z.union([z.literal(""), z.email("Enter a valid email")]),
		isDefault: z.boolean(),
	})
	.refine((value) => slugifyMonitorName(value.name).length > 0, {
		path: ["name"],
		message: "Use letters or numbers in the name",
	});

export function validateFeatureSelection(selection: FeatureSelection) {
	return Object.keys(selection).length > 0
		? null
		: "Select at least one feature";
}

/** Same rule the backend applies: amount + currency always, plus each feature's fields. */
export function getDataContract(
	catalog: TmFeature[],
	selection: FeatureSelection,
): string[] {
	const fields = new Set<string>(["amount", "currency"]);
	for (const feature of catalog) {
		if (feature.key in selection) {
			for (const field of feature.required_fields) {
				fields.add(field);
			}
		}
	}
	return [...fields].sort();
}

export function buildCreateMonitorPayload({
	form,
	selection,
	templateId,
}: {
	form: MonitorFormState;
	selection: FeatureSelection;
	templateId: string | null;
}): TmCreateMonitorPayload {
	const alertEmail = form.alertEmail.trim();

	return {
		name: form.name.trim(),
		// Explicit `features` always win server-side; `template_id` is kept for provenance.
		// A custom monitor carries only what was picked, never the industry's starter rules.
		...(templateId ? { template_id: templateId } : { seed_rules: false }),
		...(templateId || Object.keys(selection).length > 0
			? {
					features: Object.entries(selection).map(([key, weight]) => ({
						key,
						weight: roundWeight(weight),
						active: true,
					})),
				}
			: {}),
		event: form.event,
		region: form.region.trim().toUpperCase(),
		industry: form.industry,
		auto_case_threshold: form.autoCaseEnabled ? form.autoCaseThreshold : null,
		alert_threshold: form.alertEnabled ? form.alertThreshold : null,
		...(form.alertEnabled && alertEmail ? { alert_email: alertEmail } : {}),
		is_default: form.isDefault,
	};
}

export function roundWeight(weight: number) {
	return Math.round(weight * 100) / 100;
}

export function groupFeatures(features: TmFeature[]) {
	const groups = new Map<string, TmFeature[]>();
	for (const feature of features) {
		const list = groups.get(feature.group) ?? [];
		list.push(feature);
		groups.set(feature.group, list);
	}
	return [...groups.entries()].map(([group, items]) => ({ group, items }));
}

/** Rough risk reading of a 0–1 weight for the slider caption. */
export function describeWeight(weight: number) {
	if (weight >= 0.85) return "Critical";
	if (weight >= 0.65) return "High";
	if (weight >= 0.4) return "Medium";
	return "Low";
}

/* -------------------------------------------------------------------------- */
/* Playground                                                                 */
/* -------------------------------------------------------------------------- */

export const PLAYGROUND_FIELD_TYPES: Record<string, "number" | "text"> = {
	amount: "number",
	account_age_days: "number",
};

export const PLAYGROUND_PLACEHOLDERS: Record<string, string> = {
	amount: "900000",
	currency: "NGN",
	channel: "transfer",
	country: "NG",
	card_country: "NG",
	ip: "102.89.10.4",
	ip_country: "NG",
	device_id: "device-abc",
	customer_ref: "cust-001",
	beneficiary_ref: "ben-009",
	account_number: "acct-001",
	account_age_days: "400",
	sender_name: "Adeola Bakare",
	beneficiary_name: "Chinedu Okoro",
};
