import { unwrapV2Data } from "@verifyafrica/api-client/http/shared";
import type {
	TmAddRuleResult,
	TmBillingSummary,
	TmCase,
	TmCaseListData,
	TmCaseListQuery,
	TmCreateCasePayload,
	TmCreateMonitorPayload,
	TmCreateReportPayload,
	TmCreateRulePayload,
	TmDeleteRuleResult,
	TmFeatureCatalogData,
	TmFeatureListQuery,
	TmIndustryListData,
	TmMonitor,
	TmMonitorListData,
	TmMonitorListQuery,
	TmMonitorRuleListData,
	TmOutcomePayload,
	TmOutcomeResult,
	TmReport,
	TmRuleTemplateListData,
	TmScoreListData,
	TmScoreListQuery,
	TmScorePayload,
	TmScoreResult,
	TmTemplateListData,
	TmTemplateListQuery,
	TmUpdateCasePayload,
	TmUpdateMonitorPayload,
	TmUpdateReportPayload,
	TmUpdateRulePayload,
	TmUpdateRuleResult,
	TmWebhookEvent,
	TmWebhookEventListData,
	TmWebhookEventListQuery,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import $http from "../../xhr";

const TENANT_ID_HEADER = "X-TENANT-ID";

const TM_V2_ENDPOINTS = {
	features: "/v2/transaction-monitoring/features/",
	industries: "/v2/transaction-monitoring/industries/",
	templates: "/v2/transaction-monitoring/templates/",
	monitors: "/v2/transaction-monitoring/monitors/",
	monitor: (monitorId: string) =>
		`/v2/transaction-monitoring/monitors/${monitorId}/`,
	rules: (monitorId: string) =>
		`/v2/transaction-monitoring/monitors/${monitorId}/rules/`,
	rule: (monitorId: string, ruleId: string) =>
		`/v2/transaction-monitoring/monitors/${monitorId}/rules/${ruleId}/`,
	ruleTemplates: "/v2/transaction-monitoring/rule-templates/",
	score: "/v2/transaction-monitoring/score/",
	scores: "/v2/transaction-monitoring/scores/",
	scoreDetail: (transactionId: string) =>
		`/v2/transaction-monitoring/scores/${encodeURIComponent(transactionId)}/`,
	billing: "/v2/transaction-monitoring/billing/",
	billingSubscription: "/v2/transaction-monitoring/billing/subscription/",
	outcome: "/v2/transaction-monitoring/outcome/",
	cases: "/v2/transaction-monitoring/cases/",
	case: (caseId: string) => `/v2/transaction-monitoring/cases/${caseId}/`,
	reports: "/v2/transaction-monitoring/reports/",
	report: (reportId: string) =>
		`/v2/transaction-monitoring/reports/${reportId}/`,
	webhookEvents: "/v2/transaction-monitoring/webhook-events/",
	retryWebhookEvent: (eventId: string) =>
		`/v2/transaction-monitoring/webhook-events/${eventId}/retry/`,
} as const;

const withTenantHeader = (tenantId: string) => ({
	headers: {
		[TENANT_ID_HEADER]: tenantId,
	},
});

export const TRANSACTION_MONITORING_V2_API = {
	INDUSTRIES: async (tenantId: string): Promise<TmIndustryListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.industries, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmIndustryListData>(res)),

	FEATURES: async (
		tenantId: string,
		params?: TmFeatureListQuery,
	): Promise<TmFeatureCatalogData> =>
		await $http
			.get(TM_V2_ENDPOINTS.features, { ...withTenantHeader(tenantId), params })
			.then((res) => unwrapV2Data<TmFeatureCatalogData>(res)),

	TEMPLATES: async (
		tenantId: string,
		params?: TmTemplateListQuery,
	): Promise<TmTemplateListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.templates, { ...withTenantHeader(tenantId), params })
			.then((res) => unwrapV2Data<TmTemplateListData>(res)),

	MONITORS: async (
		tenantId: string,
		params?: TmMonitorListQuery,
	): Promise<TmMonitorListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.monitors, { ...withTenantHeader(tenantId), params })
			.then((res) => unwrapV2Data<TmMonitorListData>(res)),

	MONITOR: async (tenantId: string, monitorId: string): Promise<TmMonitor> =>
		await $http
			.get(TM_V2_ENDPOINTS.monitor(monitorId), withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmMonitor>(res)),

	CREATE_MONITOR: async (
		tenantId: string,
		data: TmCreateMonitorPayload,
	): Promise<TmMonitor> =>
		await $http
			.post(TM_V2_ENDPOINTS.monitors, data, {
				...withTenantHeader(tenantId),
				// Omniguard create + optional rule probe can exceed the default 30s.
				timeout: 90_000,
			})
			.then((res) => unwrapV2Data<TmMonitor>(res)),

	UPDATE_MONITOR: async (
		tenantId: string,
		monitorId: string,
		data: TmUpdateMonitorPayload,
	): Promise<TmMonitor> =>
		await $http
			.patch(
				TM_V2_ENDPOINTS.monitor(monitorId),
				data,
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmMonitor>(res)),

	RULE_TEMPLATES: async (tenantId: string): Promise<TmRuleTemplateListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.ruleTemplates, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmRuleTemplateListData>(res)),

	MONITOR_RULES: async (
		tenantId: string,
		monitorId: string,
	): Promise<TmMonitorRuleListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.rules(monitorId), withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmMonitorRuleListData>(res)),

	ADD_RULE: async (
		tenantId: string,
		monitorId: string,
		data: TmCreateRulePayload,
	): Promise<TmAddRuleResult> =>
		await $http
			.post(TM_V2_ENDPOINTS.rules(monitorId), data, {
				...withTenantHeader(tenantId),
				timeout: 60_000,
			})
			.then((res) => unwrapV2Data<TmAddRuleResult>(res)),

	SCORE: async (
		tenantId: string,
		data: TmScorePayload,
	): Promise<TmScoreResult> =>
		await $http
			.post(TM_V2_ENDPOINTS.score, data, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmScoreResult>(res)),

	BILLING: async (tenantId: string): Promise<TmBillingSummary> =>
		await $http
			.get(TM_V2_ENDPOINTS.billing, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmBillingSummary>(res)),

	CHOOSE_PLAN: async (
		tenantId: string,
		planId: string,
		autoRenew: boolean,
	): Promise<TmBillingSummary> =>
		await $http
			.post(
				TM_V2_ENDPOINTS.billingSubscription,
				{ plan_id: planId, auto_renew: autoRenew },
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmBillingSummary>(res)),

	SET_AUTO_RENEW: async (
		tenantId: string,
		autoRenew: boolean,
	): Promise<TmBillingSummary> =>
		await $http
			.patch(
				TM_V2_ENDPOINTS.billingSubscription,
				{ auto_renew: autoRenew },
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmBillingSummary>(res)),

	OUTCOME: async (
		tenantId: string,
		data: TmOutcomePayload,
	): Promise<TmOutcomeResult> =>
		await $http
			.post(TM_V2_ENDPOINTS.outcome, data, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmOutcomeResult>(res)),

	SCORES: async (
		tenantId: string,
		params?: TmScoreListQuery,
	): Promise<TmScoreListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.scores, { ...withTenantHeader(tenantId), params })
			.then((res) => unwrapV2Data<TmScoreListData>(res)),

	SCORE_DETAIL: async (
		tenantId: string,
		transactionId: string,
	): Promise<TmScoreResult> =>
		await $http
			.get(
				TM_V2_ENDPOINTS.scoreDetail(transactionId),
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmScoreResult>(res)),

	CASES: async (
		tenantId: string,
		params?: TmCaseListQuery,
	): Promise<TmCaseListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.cases, { ...withTenantHeader(tenantId), params })
			.then((res) => unwrapV2Data<TmCaseListData>(res)),

	CREATE_CASE: async (
		tenantId: string,
		data: TmCreateCasePayload,
	): Promise<TmCase> =>
		await $http
			.post(TM_V2_ENDPOINTS.cases, data, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmCase>(res)),

	CASE: async (tenantId: string, caseId: string): Promise<TmCase> =>
		await $http
			.get(TM_V2_ENDPOINTS.case(caseId), withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmCase>(res)),

	UPDATE_CASE: async (
		tenantId: string,
		caseId: string,
		data: TmUpdateCasePayload,
	): Promise<TmCase> =>
		await $http
			.patch(TM_V2_ENDPOINTS.case(caseId), data, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmCase>(res)),

	REPORTS: async (
		tenantId: string,
		params?: { case_id?: string },
	): Promise<{ count: number; reports: TmReport[] }> =>
		await $http
			.get(TM_V2_ENDPOINTS.reports, {
				...withTenantHeader(tenantId),
				params,
			})
			.then((res) => unwrapV2Data<{ count: number; reports: TmReport[] }>(res)),

	CREATE_REPORT: async (
		tenantId: string,
		data: TmCreateReportPayload,
	): Promise<TmReport> =>
		await $http
			.post(TM_V2_ENDPOINTS.reports, data, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmReport>(res)),

	REPORT: async (tenantId: string, reportId: string): Promise<TmReport> =>
		await $http
			.get(TM_V2_ENDPOINTS.report(reportId), withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmReport>(res)),

	UPDATE_REPORT: async (
		tenantId: string,
		reportId: string,
		data: TmUpdateReportPayload,
	): Promise<TmReport> =>
		await $http
			.patch(TM_V2_ENDPOINTS.report(reportId), data, withTenantHeader(tenantId))
			.then((res) => unwrapV2Data<TmReport>(res)),

	WEBHOOK_EVENTS: async (
		tenantId: string,
		params?: TmWebhookEventListQuery,
	): Promise<TmWebhookEventListData> =>
		await $http
			.get(TM_V2_ENDPOINTS.webhookEvents, {
				...withTenantHeader(tenantId),
				params,
			})
			.then((res) => unwrapV2Data<TmWebhookEventListData>(res)),

	RETRY_WEBHOOK_EVENT: async (
		tenantId: string,
		eventId: string,
	): Promise<TmWebhookEvent> =>
		await $http
			.post(
				TM_V2_ENDPOINTS.retryWebhookEvent(eventId),
				{},
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmWebhookEvent>(res)),

	UPDATE_RULE: async (
		tenantId: string,
		monitorId: string,
		ruleId: string,
		data: TmUpdateRulePayload,
	): Promise<TmUpdateRuleResult> =>
		await $http
			.patch(
				TM_V2_ENDPOINTS.rule(monitorId, ruleId),
				data,
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmUpdateRuleResult>(res)),

	DELETE_RULE: async (
		tenantId: string,
		monitorId: string,
		ruleId: string,
	): Promise<TmDeleteRuleResult> =>
		await $http
			.delete(
				TM_V2_ENDPOINTS.rule(monitorId, ruleId),
				withTenantHeader(tenantId),
			)
			.then((res) => unwrapV2Data<TmDeleteRuleResult>(res)),
};
