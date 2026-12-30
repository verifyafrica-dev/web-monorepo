import { z } from "zod";

import type { V2AxiosError } from "../../shared";

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const TM_FEATURE_GROUPS = ["aml", "card", "lending", "crypto"] as const;
export type TmFeatureGroup = (typeof TM_FEATURE_GROUPS)[number];

export const TM_EVENTS = [
	"transfer",
	"payout",
	"wallet_funding",
	"checkout",
	"login",
	"registration",
] as const;
export type TmEvent = (typeof TM_EVENTS)[number];

export const TM_MONITOR_STATUSES = ["active", "disabled"] as const;
export type TmMonitorStatus = (typeof TM_MONITOR_STATUSES)[number];

export const TM_VERDICTS = ["allow", "review", "block"] as const;
export type TmVerdict = (typeof TM_VERDICTS)[number];

export const TM_OUTCOMES = ["fraud", "chargeback", "legit"] as const;
export type TmOutcome = (typeof TM_OUTCOMES)[number];

export const TM_CASE_STATUSES = [
	"open",
	"investigating",
	"escalated",
	"closed",
	"sar_filed",
] as const;
export type TmCaseStatus = (typeof TM_CASE_STATUSES)[number];

export const TM_CASE_PRIORITIES = [
	"low",
	"medium",
	"high",
	"critical",
] as const;
export type TmCasePriority = (typeof TM_CASE_PRIORITIES)[number];

export const TM_REPORT_TYPES = ["CTR", "STR", "SAR", "NIL", "PEP"] as const;
export type TmReportType = (typeof TM_REPORT_TYPES)[number];

export const TM_REPORT_STATUSES = ["draft", "ready", "filed"] as const;
export type TmReportStatus = (typeof TM_REPORT_STATUSES)[number];

/* -------------------------------------------------------------------------- */
/* Catalog                                                                    */
/* -------------------------------------------------------------------------- */

export interface TmFeature {
	key: string;
	label: string;
	description: string;
	group: TmFeatureGroup | (string & {});
	/** 0–1 */
	default_weight: number;
	required_fields: string[];
	omniguard_template_id: string | null;
}

export interface TmFeatureCatalogData {
	count: number;
	features: TmFeature[];
}

/** A feature selection as sent to / returned from the API. `weight` is 0–1. */
export interface TmFeatureSelection {
	key: string;
	weight: number;
}

export const TM_APPS = ["web", "mobile", "api"] as const;
export type TmApp = (typeof TM_APPS)[number];

export interface TmTemplate {
	/** Slug, e.g. `tmpl_banking_mobile_transfer`. This is what `template_id` expects. */
	id: string;
	/** DB uuid; only present for DB-backed platform templates. */
	template_id?: string;
	slug?: string;
	name: string;
	description?: string;
	event: string | null;
	region: string;
	industry: string;
	/** Human label for `industry` (e.g. "Fintech / PSP"). */
	industry_label?: string;
	/** Channel the Autogon function is created for. */
	app?: TmApp | (string & {});
	/** Autogon rule packs the template is built from (e.g. `core`, `aml`, `fintech`). */
	packs?: string[];
	/** Rules the template really seeds (the union of its packs). */
	rule_count?: number;
	/** The "N rules" figure the Autogon console shows on its card. */
	console_rule_count?: number;
	features: TmFeatureSelection[];
	sort_order?: number;
	/** Present on admin responses (and DB templates). */
	is_active?: boolean;
	is_platform?: boolean;
	created_at?: string;
	updated_at?: string;
}

export interface TmTemplateListData {
	count: number;
	templates: TmTemplate[];
}

export interface TmTemplateListQuery {
	event?: string;
}

export interface TmFeatureListQuery {
	group?: string;
}

/* -------------------------------------------------------------------------- */
/* Monitors                                                                   */
/* -------------------------------------------------------------------------- */

export interface TmMonitorFeature extends TmFeatureSelection {
	active: boolean;
	omniguard_signal?: string | null;
	omniguard_rule_id?: string | null;
}

export interface TmOmniguardRulesSync {
	status: "seeded_only" | "partial" | "linked" | (string & {});
	linked_features: number;
	selected_features: number;
	/** Upstream ``rulesSeeded`` from Omniguard create (live API currently ~16). */
	omniguard_rules_seeded?: number | null;
	note?: string;
}

export interface TmMonitorSummary {
	monitor_id: string;
	display_name: string;
	event: string;
	region: string;
	feature_count: number;
	/** Every rule on the monitor, custom ones included. `null` until first read. */
	rule_count?: number | null;
	status: TmMonitorStatus;
	is_default: boolean;
	created_at: string;
}

export interface TmMonitorListData {
	count: number;
	monitors: TmMonitorSummary[];
}

export interface TmMonitor {
	monitor_id: string;
	display_name: string;
	monitor_name: string;
	omniguard_function_name: string;
	omniguard_function_id: string | null;
	template_id: string | null;
	event: string;
	region: string;
	industry: string;
	auto_case_threshold: number | null;
	alert_threshold: number | null;
	alert_email: string | null;
	features: TmMonitorFeature[];
	rule_count?: number | null;
	data_contract: string[];
	omniguard_rules_sync?: TmOmniguardRulesSync;
	status: TmMonitorStatus;
	is_default: boolean;
	created_at: string;
	updated_at: string;
}

export interface TmMonitorListQuery {
	status?: TmMonitorStatus;
}

export interface TmCreateMonitorPayload {
	name: string;
	template_id?: string;
	features?: Array<TmFeatureSelection & { active?: boolean }>;
	event?: string;
	region?: string;
	industry?: string;
	auto_case_threshold?: number | null;
	alert_threshold?: number | null;
	alert_email?: string;
	is_default?: boolean;
	/** `false` creates the function without the industry's starter rules. */
	seed_rules?: boolean;
}

export interface TmUpdateMonitorPayload {
	display_name?: string;
	features?: Array<TmFeatureSelection & { active?: boolean }>;
	auto_case_threshold?: number | null;
	alert_threshold?: number | null;
	alert_email?: string;
	status?: TmMonitorStatus;
	is_default?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Rules                                                                      */
/* -------------------------------------------------------------------------- */

export interface TmRule {
	rule_id: string;
	name: string;
	type: string;
	/** 0–1 */
	weight: number;
	params: Record<string, unknown>;
	active: boolean;
	category: string | null;
	template_id: string | null;
	required_fields: string[];
	feature_key: string | null;
}

export interface TmMonitorRuleListData {
	monitor_id: string;
	count: number;
	data_contract: string[];
	rules: TmRule[];
}

export interface TmRuleTemplate {
	template_id: string;
	sector: string | null;
	name: string;
	type: string;
	weight: number;
	params: Record<string, unknown>;
	category: string | null;
	description: string;
	required_fields: string[];
}

export interface TmRuleTemplateListData {
	count: number;
	templates: TmRuleTemplate[];
}

/** A rule's type and params can't be edited; only these fields can. */
export interface TmUpdateRulePayload {
	name?: string;
	/** 0–1 */
	weight?: number;
	active?: boolean;
}

export interface TmUpdateRuleResult {
	rule: TmRule;
	data_contract: string[];
}

export interface TmDeleteRuleResult {
	removed: boolean;
	rule_id: string;
	data_contract: string[];
}

/** Either a predefined rule (`template_id`) or a custom `name` + `type` + `params`. */
export type TmCreateRulePayload =
	| { template_id: string; weight?: number }
	| {
			name: string;
			type: string;
			params: Record<string, unknown>;
			weight?: number;
	  };

export interface TmAddRuleResult {
	rule: TmRule;
	data_contract: string[];
	/** Set when the rule was added but could not be tuned as asked. */
	warning?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoring                                                                    */
/* -------------------------------------------------------------------------- */

export interface TmScoreReason {
	signal: string;
	contribution: number;
}

export interface TmScoreResult {
	/** Stable id of the stored score record. */
	score_id?: string;
	transaction_id: string;
	monitor_id: string;
	verdict: TmVerdict;
	rule_score: number | null;
	ai_score: number | null;
	overall_score: number | null;
	reasons: TmScoreReason[];
	block: boolean;
	ctr: {
		reportable?: boolean;
		threshold?: number;
		currency?: string;
	};
	outcome: TmOutcome | null;
	scored_at: string;
	missing_optional_fields?: string[];
	/** Features/signals that matched for this transaction. */
	matched_features?: string[];
	/** What paid for this score. Only present on the response to a new score. */
	billing?: TmScoreCharge;
}

/** One transaction's score, with the cases it is on and the reports about it. */
export interface TmScoreDetail extends TmScoreResult {
	cases?: Pick<TmCase, "case_id" | "title" | "status">[];
	reports?: Pick<TmReport, "report_id" | "type" | "status">[];
}

/** A new score. A dry run is not stored, so it has no transaction id. */
export type TmScoreResponse = Omit<TmScoreResult, "transaction_id"> & {
	transaction_id: string | null;
	dry_run?: boolean;
};

/** What paid for one scored transaction: the plan's allowance, the wallet, or nothing. */
export interface TmScoreCharge {
	source: "plan" | "wallet" | "none";
	amount: string;
	currency: string;
}

/** A monthly plan on offer. `monthly_allowance` is null for unlimited. */
export interface TmPlan {
	plan_id: string;
	name: string;
	monthly_allowance: number | null;
	monthly_price: string;
	currency: string;
	/** Charged from the wallet for each score past the allowance. */
	overage_price: string;
	/** False: staff assign it, so the dashboard says "Contact sales". */
	is_self_serve: boolean;
}

/** The plan the tenant is on now and how much of this period's allowance it has used. */
export interface TmCurrentPlan {
	plan_id: string;
	name: string;
	monthly_allowance: number | null;
	used: number;
	/** The count restarts every 30 days while the plan runs. */
	usage_resets_at: string;
	remaining: number | null;
	over_allowance: number;
	overage_price: string;
	monthly_price: string;
	currency: string;
	period_start: string;
	period_end: string;
	/** Agreed with VerifyAfrica staff: the client cannot replace it while it runs. */
	assigned_by_staff: boolean;
}

/** A tenant's assigned plan as staff see it, current or ended. */
export interface TmAdminSubscription {
	plan_id: string;
	name: string;
	monthly_allowance: number | null;
	used: number;
	usage_resets_at: string;
	overage_price: string;
	/** The fee for each month. */
	price_paid: string;
	currency: string;
	period_start: string;
	period_end: string;
	is_current: boolean;
	assigned_by_staff: boolean;
}

/** One change to a tenant's plan, with its terms and usage at that moment. */
export interface TmPlanHistoryEntry {
	id: string;
	event: string;
	label: string;
	plan_name: string;
	monthly_allowance: number | null;
	overage_price: string;
	monthly_price: string;
	currency: string;
	used: number;
	period_start: string;
	period_end: string;
	/** Email of who did it; empty when it was automatic. */
	by: string;
	created_at: string;
}

export interface TmPlanHistoryQuery {
	page?: number;
	per_page?: number;
	/** By date. Left out: newest first. */
	order?: "asc" | "desc";
}

/** One page of a tenant's plan changes. */
export interface TmPlanHistoryData {
	count: number;
	page: number;
	per_page: number;
	total_pages: number;
	history: TmPlanHistoryEntry[];
}

export interface TmAdminSubscriptionData {
	subscription: TmAdminSubscription | null;
	plans: TmPlan[];
	/** Per-score price without a plan; null means scoring stops when the plan ends. */
	fallback_price: { amount: string; currency: string; source: string } | null;
}

export interface TmAssignPlanPayload {
	plan_id: string;
	period_end: string;
	price_paid?: string;
	/** Terms for this client only. Left out: the plan's own. */
	monthly_allowance?: number;
	overage_price?: string;
}

export interface TmBillingSummary {
	/** False when charging is switched off for the whole environment. */
	billing_enabled: boolean;
	/** Per-score price without a plan; null when transaction monitoring has no price set up. */
	price: {
		amount: string;
		currency: string;
		source: "plan" | "tenant_override";
	} | null;
	plan: TmCurrentPlan | null;
	plans: TmPlan[];
	wallet_balance: string;
	wallet_currency: string | null;
}

/** A row of the scores list: the score, and what the transaction was. */
export interface TmScoredTransaction extends TmScoreResult {
	client_reference?: string | null;
	amount?: number | null;
	currency?: string | null;
	customer_ref?: string | null;
}

export interface TmScoreListData {
	count: number;
	page: number;
	per_page: number;
	total_pages: number;
	scores: TmScoredTransaction[];
}

export interface TmScoreListQuery {
	page?: number;
	per_page?: number;
	monitor_id?: string;
	verdict?: TmVerdict;
	/** Matches the transaction id, your own reference or the customer. */
	q?: string;
}

export interface TmScorePayload {
	monitor_id?: string;
	amount: number;
	currency: string;
	/** Any other fields from the monitor's data contract. */
	[field: string]: unknown;
}

export interface TmOutcomePayload {
	transaction_id: string;
	outcome: TmOutcome;
}

export interface TmOutcomeResult {
	ok: boolean;
	transaction_id: string;
	outcome: TmOutcome;
	recorded_at: string;
}

/* -------------------------------------------------------------------------- */
/* Cases & reports                                                            */
/* -------------------------------------------------------------------------- */

/**
 * How a case or report update reached Autogon. The update is always saved here;
 * `failed` means Autogon did not accept it, so the two may differ.
 */
export interface TmUpstreamSync {
	status: "synced" | "failed" | "not_linked" | "skipped";
	message?: string;
}

export interface TmCase {
	case_id: string;
	title: string;
	status: TmCaseStatus;
	priority: TmCasePriority;
	suspect_ref: string | null;
	amount_at_risk: number | null;
	monitor_id: string | null;
	transaction_ids: string[];
	assignee: string | null;
	summary: string | null;
	sla_due: string | null;
	allowed_next_statuses: TmCaseStatus[];
	created_at: string;
	updated_at: string;
	/** Only present on the response to an update. */
	upstream_sync?: TmUpstreamSync;
}

/** A transaction linked to a case, with what it scored and why. */
export interface TmCaseTransaction extends TmScoreResult {
	amount: number | null;
	currency: string | null;
	customer_ref: string | null;
}

export interface TmCaseDetail extends TmCase {
	transactions: TmCaseTransaction[];
}

export interface TmCaseListData {
	count: number;
	page: number;
	per_page: number;
	total_pages: number;
	cases: TmCase[];
}

export interface TmCaseListQuery {
	page?: number;
	per_page?: number;
	status?: TmCaseStatus;
	priority?: TmCasePriority;
	assignee?: string;
	/** Matches the title, suspect or assignee. */
	q?: string;
}

export interface TmCreateCasePayload {
	title: string;
	monitor_id?: string;
	priority?: TmCasePriority;
	suspect_ref?: string;
	amount_at_risk?: number;
	summary?: string;
	transaction_ids?: string[];
	/** Must be a valid email address. */
	assignee?: string;
	/** Days until the SLA is due (1–365, default 3). */
	sla_days?: number;
}

export interface TmUpdateCasePayload {
	status?: TmCaseStatus;
	priority?: TmCasePriority;
	/** Must be a valid email address (or empty). */
	assignee?: string;
	summary?: string;
	add_transaction_ids?: string[];
}

export interface TmReport {
	report_id: string;
	type: TmReportType;
	status: TmReportStatus;
	regulator: string | null;
	subject: string | null;
	case_id: string | null;
	transaction_id: string | null;
	narrative: string | null;
	prepared_by?: string | null;
	goaml: {
		predicate_offence?: string | null;
		str_category?: string | null;
		indicators?: string[];
	};
	/** False when the draft never reached Autogon; the next update sends it again. */
	sent_to_autogon?: boolean;
	/** Statuses that can be set here. Filed is never one: it comes from Autogon. */
	allowed_next_statuses?: TmReportStatus[];
	created_at: string;
	updated_at?: string;
	/** Only present on the response to an update. */
	upstream_sync?: TmUpstreamSync;
}

export interface TmReportListQuery {
	case_id?: string;
	status?: TmReportStatus;
	type?: TmReportType;
	page?: number;
	per_page?: number;
}

export interface TmReportListData {
	count: number;
	page: number;
	per_page: number;
	total_pages: number;
	reports: TmReport[];
}

export interface TmGoamlOption {
	code: string;
	label: string;
}

/** A single report, read live from Autogon. The extras are null when it could not be asked. */
export interface TmReportDetail extends TmReport {
	nfiu_check: { ok: boolean; blocking: string[]; warnings: string[] } | null;
	goaml_options: {
		predicate_offences: TmGoamlOption[];
		str_categories: TmGoamlOption[];
		indicators: TmGoamlOption[];
	} | null;
}

export interface TmReportTransaction {
	transaction_id: string;
	date: string | null;
	amount: number | null;
	currency: string | null;
	party: string | null;
	party_name: string | null;
	counterparty: string | null;
	channel: string | null;
	country: string | null;
	score: number | null;
	verdict: string | null;
	reasons: string[];
}

/** Everything the printed copy of a report shows. */
export interface TmReportDocument extends TmReport {
	institution: {
		name: string;
		sector: string | null;
		registration_number: string | null;
	};
	type_label: string;
	offence: string | null;
	category: string | null;
	indicators: string[];
	case: TmCase | null;
	activity: {
		from: string | null;
		to: string | null;
		transactions: number;
		highest_score: number | null;
		blocked: number;
		under_review: number;
		totals: { currency: string; amount: number; transactions: number }[];
		channels: string[];
		countries: string[];
		reasons: { label: string; transactions: number }[];
	};
	transactions: TmReportTransaction[];
	generated_at: string;
}

export interface TmUpdateReportPayload {
	status?: TmReportStatus;
	narrative?: string;
	predicate_offence?: string;
	str_category?: string;
	indicators?: string[];
}

export interface TmCreateReportPayload {
	case_id?: string;
	transaction_id?: string;
	subject?: string;
	type?: TmReportType;
}

/* -------------------------------------------------------------------------- */
/* Webhook events                                                             */
/* -------------------------------------------------------------------------- */

/** Event names delivered to the organization's existing webhook URL. */
export const TM_WEBHOOK_EVENTS = [
	"tm.score.completed",
	"tm.score.review",
	"tm.score.blocked",
	"tm.case.opened",
	"tm.case.updated",
	"tm.alert.triggered",
	"tm.report.updated",
] as const;
export type TmWebhookEventName = (typeof TM_WEBHOOK_EVENTS)[number];

export const TM_WEBHOOK_EVENT_STATUSES = [
	"pending",
	"success",
	"failure",
] as const;
export type TmWebhookEventStatus = (typeof TM_WEBHOOK_EVENT_STATUSES)[number];

export interface TmWebhookEvent {
	event_id: string;
	event: TmWebhookEventName | (string & {});
	status: TmWebhookEventStatus;
	retry_count: number;
	status_code: number | null;
	error_message: string | null;
	score_id: string | null;
	case_id: string | null;
	payload: Record<string, unknown>;
	created_at: string;
	updated_at: string;
}

export interface TmWebhookEventListData {
	count: number;
	page: number;
	per_page: number;
	total_pages: number;
	events: TmWebhookEvent[];
}

export interface TmWebhookEventListQuery {
	page?: number;
	per_page?: number;
	status?: TmWebhookEventStatus;
	event?: string;
}

/* -------------------------------------------------------------------------- */
/* Industries                                                                 */
/* -------------------------------------------------------------------------- */

export interface TmIndustryFeature {
	key: string;
	label: string;
	default_weight: number;
	omniguard_signal?: string | null;
}

export interface TmIndustry {
	/** Industry slug, e.g. `fintech`. This is what `industry` expects. */
	slug: string;
	label: string;
	feature_count: number;
	features: TmIndustryFeature[];
}

export interface TmIndustryListData {
	count: number;
	industries: TmIndustry[];
}

/* -------------------------------------------------------------------------- */
/* Admin platform templates                                                   */
/* -------------------------------------------------------------------------- */

export interface TmAdminTemplateListQuery {
	event?: string;
	/** Backend default is true for admin. */
	include_inactive?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Validation                                                                 */
/* -------------------------------------------------------------------------- */

export const TmFeatureSelectionSchema = z.object({
	key: z.string().min(1),
	weight: z.number().min(0).max(1),
});

export type TransactionMonitoringApiErrorResponse = V2AxiosError;
