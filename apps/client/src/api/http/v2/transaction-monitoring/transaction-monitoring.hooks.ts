import {
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import type {
	TmBillingSummary,
	TmCaseDetail,
	TmCaseListData,
	TmCaseListQuery,
	TmCreateCasePayload,
	TmCreateMonitorPayload,
	TmCreateReportPayload,
	TmCreateRulePayload,
	TmFeatureCatalogData,
	TmIndustryListData,
	TmMonitor,
	TmMonitorListData,
	TmMonitorListQuery,
	TmMonitorRuleListData,
	TmOutcomePayload,
	TmReport,
	TmReportDetail,
	TmReportListData,
	TmReportListQuery,
	TmRuleTemplateListData,
	TmScoreDetail,
	TmScoreListData,
	TmScoreListQuery,
	TmScorePayload,
	TmTemplateListData,
	TmUpdateCasePayload,
	TmUpdateMonitorPayload,
	TmUpdateReportPayload,
	TmUpdateRulePayload,
	TmWebhookEventListData,
	TmWebhookEventListQuery,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";

import { useOrganizationQueryKey } from "../organization-query";
import { TRANSACTION_MONITORING_V2_API } from "./transaction-monitoring.api";

/** Catalog + templates change rarely (admin-managed), so cache them longer. */
const TM_CATALOG_STALE_TIME = 5 * 60_000;
const TM_STALE_TIME = 30_000;

/**
 * Keeps the last page on screen while the next one loads, but never across
 * organizations: one must not see the other's rows after switching.
 */
export const keepTenantData =
	(tenantId: string | undefined) =>
	<TData>(
		previousData: TData | undefined,
		previousQuery: { queryKey: readonly unknown[] } | undefined,
	): TData | undefined =>
		tenantId && previousQuery?.queryKey.includes(tenantId)
			? previousData
			: undefined;

export const TM_V2_QUERY_KEYS = {
	all: ["transaction-monitoring-v2"] as const,
	features: (tenantId: string) =>
		["transaction-monitoring-v2", "features", tenantId] as const,
	templates: (tenantId: string) =>
		["transaction-monitoring-v2", "templates", tenantId] as const,
	monitors: (tenantId: string, params?: TmMonitorListQuery) =>
		["transaction-monitoring-v2", "monitors", tenantId, params ?? {}] as const,
	monitor: (tenantId: string, monitorId: string) =>
		["transaction-monitoring-v2", "monitor", tenantId, monitorId] as const,
	rules: (tenantId: string, monitorId: string) =>
		["transaction-monitoring-v2", "rules", tenantId, monitorId] as const,
	ruleTemplates: (tenantId: string) =>
		["transaction-monitoring-v2", "rule-templates", tenantId] as const,
	industries: (tenantId: string) =>
		["transaction-monitoring-v2", "industries", tenantId] as const,
	cases: (tenantId: string, params?: TmCaseListQuery) =>
		["transaction-monitoring-v2", "cases", tenantId, params ?? {}] as const,
	case: (tenantId: string, caseId: string) =>
		["transaction-monitoring-v2", "cases", "detail", tenantId, caseId] as const,
	reports: (tenantId: string, caseId?: string) =>
		[
			"transaction-monitoring-v2",
			"reports",
			tenantId,
			caseId ?? "all",
		] as const,
	reportList: (tenantId: string, params: TmReportListQuery) =>
		["transaction-monitoring-v2", "reports", "list", tenantId, params] as const,
	report: (tenantId: string, reportId: string) =>
		[
			"transaction-monitoring-v2",
			"reports",
			"detail",
			tenantId,
			reportId,
		] as const,
	billing: (tenantId: string) =>
		["transaction-monitoring-v2", "billing", tenantId] as const,
	scores: (tenantId: string, params?: TmScoreListQuery) =>
		["transaction-monitoring-v2", "scores", tenantId, params ?? {}] as const,
	score: (tenantId: string, transactionId: string) =>
		[
			"transaction-monitoring-v2",
			"scores",
			"detail",
			tenantId,
			transactionId,
		] as const,
	webhookEvents: (tenantId: string, params?: TmWebhookEventListQuery) =>
		[
			"transaction-monitoring-v2",
			"webhook-events",
			tenantId,
			params ?? {},
		] as const,
};

export const useTmFeaturesV2Query = (
	tenantId: string | undefined,
	enabled = true,
): UseQueryResult<TmFeatureCatalogData> =>
	useQuery<TmFeatureCatalogData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.features(tenantId ?? ""),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.FEATURES(tenantId);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_CATALOG_STALE_TIME,
	});

export const useTmTemplatesV2Query = (
	tenantId: string | undefined,
	enabled = true,
): UseQueryResult<TmTemplateListData> =>
	useQuery<TmTemplateListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.templates(tenantId ?? ""),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.TEMPLATES(tenantId);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_CATALOG_STALE_TIME,
	});

export const useTmMonitorsV2Query = (
	tenantId: string | undefined,
	params?: TmMonitorListQuery,
	enabled = true,
): UseQueryResult<TmMonitorListData> =>
	useQuery<TmMonitorListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.monitors(tenantId ?? "", params),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.MONITORS(tenantId, params);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_STALE_TIME,
	});

export const useTmMonitorV2Query = (
	tenantId: string | undefined,
	monitorId: string | undefined,
	enabled = true,
): UseQueryResult<TmMonitor> =>
	useQuery<TmMonitor>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.monitor(tenantId ?? "", monitorId ?? ""),
		),
		queryFn: () => {
			if (!tenantId || !monitorId) throw new Error("Monitor is required");
			return TRANSACTION_MONITORING_V2_API.MONITOR(tenantId, monitorId);
		},
		enabled: enabled && Boolean(tenantId) && Boolean(monitorId),
		staleTime: TM_STALE_TIME,
	});

export const useTmRuleTemplatesV2Query = (
	tenantId: string | undefined,
	enabled = true,
): UseQueryResult<TmRuleTemplateListData> =>
	useQuery<TmRuleTemplateListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.ruleTemplates(tenantId ?? ""),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.RULE_TEMPLATES(tenantId);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_CATALOG_STALE_TIME,
	});

export const useTmMonitorRulesV2Query = (
	tenantId: string | undefined,
	monitorId: string | undefined,
): UseQueryResult<TmMonitorRuleListData> =>
	useQuery<TmMonitorRuleListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.rules(tenantId ?? "", monitorId ?? ""),
		),
		queryFn: () => {
			if (!tenantId || !monitorId) throw new Error("Monitor is required");
			return TRANSACTION_MONITORING_V2_API.MONITOR_RULES(tenantId, monitorId);
		},
		enabled: Boolean(tenantId) && Boolean(monitorId),
		staleTime: TM_STALE_TIME,
	});

export const useTmCasesV2Query = (
	tenantId: string | undefined,
	params?: TmCaseListQuery,
	enabled = true,
): UseQueryResult<TmCaseListData> =>
	useQuery<TmCaseListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.cases(tenantId ?? "", params),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.CASES(tenantId, params);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_STALE_TIME,
		placeholderData: keepTenantData(tenantId),
	});

export const useTmIndustriesV2Query = (
	tenantId: string | undefined,
	enabled = true,
): UseQueryResult<TmIndustryListData> =>
	useQuery<TmIndustryListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.industries(tenantId ?? ""),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.INDUSTRIES(tenantId);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_CATALOG_STALE_TIME,
	});

export const useTmCaseV2Query = (
	tenantId: string | undefined,
	caseId: string | undefined,
	enabled = true,
): UseQueryResult<TmCaseDetail> =>
	useQuery<TmCaseDetail>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.case(tenantId ?? "", caseId ?? ""),
		),
		queryFn: () => {
			if (!tenantId || !caseId) throw new Error("Case is required");
			return TRANSACTION_MONITORING_V2_API.CASE(tenantId, caseId);
		},
		enabled: enabled && Boolean(tenantId) && Boolean(caseId),
		staleTime: TM_STALE_TIME,
	});

export const useTmScoresV2Query = (
	tenantId: string | undefined,
	params?: TmScoreListQuery,
	enabled = true,
): UseQueryResult<TmScoreListData> =>
	useQuery<TmScoreListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.scores(tenantId ?? "", params),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.SCORES(tenantId, params);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_STALE_TIME,
		placeholderData: keepTenantData(tenantId),
	});

export const useTmScoreV2Query = (
	tenantId: string | undefined,
	transactionId: string | undefined,
	enabled = true,
): UseQueryResult<TmScoreDetail> =>
	useQuery<TmScoreDetail>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.score(tenantId ?? "", transactionId ?? ""),
		),
		queryFn: () => {
			if (!tenantId || !transactionId)
				throw new Error("Transaction is required");
			return TRANSACTION_MONITORING_V2_API.SCORE_DETAIL(
				tenantId,
				transactionId,
			);
		},
		enabled: enabled && Boolean(tenantId) && Boolean(transactionId),
		staleTime: TM_STALE_TIME,
	});

export const useTmWebhookEventsV2Query = (
	tenantId: string | undefined,
	params?: TmWebhookEventListQuery,
	enabled = true,
): UseQueryResult<TmWebhookEventListData> =>
	useQuery<TmWebhookEventListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.webhookEvents(tenantId ?? "", params),
		),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.WEBHOOK_EVENTS(tenantId, params);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_STALE_TIME,
		placeholderData: keepTenantData(tenantId),
	});

/**
 * Invalidating by the shared prefix keeps list + detail + dashboard counts in
 * sync without hand-maintaining every key variant (they all embed api mode +
 * organization id via `useOrganizationQueryKey`).
 */
type TmInvalidateScope =
	| "monitors"
	| "cases"
	| "scores"
	| "reports"
	| "billing"
	| "webhook-events";

function useInvalidateTm() {
	const queryClient = useQueryClient();
	return (scope: TmInvalidateScope) =>
		queryClient.invalidateQueries({
			predicate: (query) =>
				query.queryKey.includes(TM_V2_QUERY_KEYS.all[0]) &&
				query.queryKey.includes(scope),
		});
}

export const useCreateTmMonitorV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (payload: TmCreateMonitorPayload) =>
			TRANSACTION_MONITORING_V2_API.CREATE_MONITOR(tenantId, payload),
		onSuccess: () => invalidate("monitors"),
	});
};

export const useUpdateTmMonitorV2Mutation = (tenantId: string) => {
	const queryClient = useQueryClient();
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: ({
			monitorId,
			payload,
		}: {
			monitorId: string;
			payload: TmUpdateMonitorPayload;
		}) =>
			TRANSACTION_MONITORING_V2_API.UPDATE_MONITOR(
				tenantId,
				monitorId,
				payload,
			),
		onSuccess: (data) => {
			void invalidate("monitors");
			// Detail view reads from its own key; refresh it directly.
			void queryClient.invalidateQueries({
				predicate: (query) =>
					query.queryKey.includes("monitor") &&
					query.queryKey.includes(data.monitor_id),
			});
		},
	});
};

export const useAddTmRuleV2Mutation = (tenantId: string, monitorId: string) => {
	const queryClient = useQueryClient();
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (payload: TmCreateRulePayload) =>
			TRANSACTION_MONITORING_V2_API.ADD_RULE(tenantId, monitorId, payload),
		// The rule changes the monitor's rule list, features and data contract.
		onSuccess: () => {
			void invalidate("monitors");
			void queryClient.invalidateQueries({
				predicate: (query) =>
					(query.queryKey.includes("rules") ||
						query.queryKey.includes("monitor")) &&
					query.queryKey.includes(monitorId),
			});
		},
	});
};

export const useTmBillingV2Query = (
	tenantId: string | undefined,
	enabled = true,
): UseQueryResult<TmBillingSummary> =>
	useQuery<TmBillingSummary>({
		queryKey: useOrganizationQueryKey(TM_V2_QUERY_KEYS.billing(tenantId ?? "")),
		queryFn: () => {
			if (!tenantId) throw new Error("Tenant ID is required");
			return TRANSACTION_MONITORING_V2_API.BILLING(tenantId);
		},
		enabled: enabled && Boolean(tenantId),
		staleTime: TM_STALE_TIME,
	});

export const useChooseTmPlanV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (planId: string) =>
			TRANSACTION_MONITORING_V2_API.CHOOSE_PLAN(tenantId, planId),
		onSuccess: () => {
			void invalidate("billing");
		},
	});
};

export const useTmScoreV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (payload: TmScorePayload) =>
			TRANSACTION_MONITORING_V2_API.SCORE(tenantId, payload),
		// A score above the monitor's auto-case threshold opens a case server-side,
		// and every score emits webhook events.
		onSuccess: () => {
			void invalidate("scores");
			void invalidate("cases");
			void invalidate("webhook-events");
			// Scoring uses up some of the plan's allowance, or wallet money.
			void invalidate("billing");
		},
	});
};

export const useTmOutcomeV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (payload: TmOutcomePayload) =>
			TRANSACTION_MONITORING_V2_API.OUTCOME(tenantId, payload),
		// The outcome is stored on the score record.
		onSuccess: () => invalidate("scores"),
	});
};

export const useUpdateTmCaseV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: ({
			caseId,
			payload,
		}: {
			caseId: string;
			payload: TmUpdateCasePayload;
		}) => TRANSACTION_MONITORING_V2_API.UPDATE_CASE(tenantId, caseId, payload),
		onSuccess: () => {
			void invalidate("cases");
			void invalidate("scores");
			void invalidate("webhook-events");
		},
	});
};

export const useCreateTmCaseV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (payload: TmCreateCasePayload) =>
			TRANSACTION_MONITORING_V2_API.CREATE_CASE(tenantId, payload),
		onSuccess: () => {
			void invalidate("cases");
			void invalidate("scores");
			void invalidate("webhook-events");
		},
	});
};

export const useTmReportsV2Query = (
	tenantId: string | undefined,
	caseId: string | undefined,
	enabled = true,
) =>
	useQuery<TmReportListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.reports(tenantId ?? "", caseId),
		),
		queryFn: () => {
			if (!tenantId || !caseId) throw new Error("Case is required");
			return TRANSACTION_MONITORING_V2_API.REPORTS(tenantId, {
				case_id: caseId,
			});
		},
		enabled: enabled && Boolean(tenantId) && Boolean(caseId),
		staleTime: TM_STALE_TIME,
	});

/** Every report the organization has drafted, on any case. */
export const useTmReportListV2Query = (
	tenantId: string,
	params: TmReportListQuery,
) =>
	useQuery<TmReportListData>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.reportList(tenantId, params),
		),
		queryFn: () => TRANSACTION_MONITORING_V2_API.REPORTS(tenantId, params),
		placeholderData: keepTenantData(tenantId),
		staleTime: TM_STALE_TIME,
	});

export const useDownloadTmReportGoamlV2Mutation = (tenantId: string) =>
	useMutation({
		mutationFn: (report: TmReport) =>
			TRANSACTION_MONITORING_V2_API.DOWNLOAD_REPORT_GOAML(tenantId, report),
	});

/** Fetched on demand, so the printed copy is always up to date. */
export const useTmReportDocumentV2Mutation = (tenantId: string) =>
	useMutation({
		mutationFn: (reportId: string) =>
			TRANSACTION_MONITORING_V2_API.REPORT_DOCUMENT(tenantId, reportId),
	});

/** One report with its NFIU check and the goAML codes that can be chosen. */
export const useTmReportV2Query = (
	tenantId: string,
	reportId: string,
	enabled = true,
) =>
	useQuery<TmReportDetail>({
		queryKey: useOrganizationQueryKey(
			TM_V2_QUERY_KEYS.report(tenantId, reportId),
		),
		queryFn: () => TRANSACTION_MONITORING_V2_API.REPORT(tenantId, reportId),
		enabled,
		staleTime: TM_STALE_TIME,
	});

export const useCreateTmReportV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (payload: TmCreateReportPayload) =>
			TRANSACTION_MONITORING_V2_API.CREATE_REPORT(tenantId, payload),
		onSuccess: () => {
			void invalidate("reports");
			void invalidate("scores");
			void invalidate("cases");
		},
	});
};

export const useUpdateTmReportV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: ({
			reportId,
			payload,
		}: {
			reportId: string;
			payload: TmUpdateReportPayload;
		}) =>
			TRANSACTION_MONITORING_V2_API.UPDATE_REPORT(tenantId, reportId, payload),
		onSuccess: () => {
			void invalidate("cases");
			void invalidate("scores");
			void invalidate("reports");
			void invalidate("webhook-events");
		},
	});
};

export const useRetryTmWebhookEventV2Mutation = (tenantId: string) => {
	const invalidate = useInvalidateTm();
	return useMutation({
		mutationFn: (eventId: string) =>
			TRANSACTION_MONITORING_V2_API.RETRY_WEBHOOK_EVENT(tenantId, eventId),
		onSuccess: () => invalidate("webhook-events"),
	});
};

function useInvalidateTmRules(monitorId: string) {
	const queryClient = useQueryClient();
	const invalidate = useInvalidateTm();
	return () => {
		void invalidate("monitors");
		void queryClient.invalidateQueries({
			predicate: (query) =>
				(query.queryKey.includes("rules") ||
					query.queryKey.includes("monitor")) &&
				query.queryKey.includes(monitorId),
		});
	};
}

export const useUpdateTmRuleV2Mutation = (
	tenantId: string,
	monitorId: string,
) => {
	const invalidateRules = useInvalidateTmRules(monitorId);
	return useMutation({
		mutationFn: ({
			ruleId,
			payload,
		}: {
			ruleId: string;
			payload: TmUpdateRulePayload;
		}) =>
			TRANSACTION_MONITORING_V2_API.UPDATE_RULE(
				tenantId,
				monitorId,
				ruleId,
				payload,
			),
		onSuccess: invalidateRules,
	});
};

export const useDeleteTmRuleV2Mutation = (
	tenantId: string,
	monitorId: string,
) => {
	const invalidateRules = useInvalidateTmRules(monitorId);
	return useMutation({
		mutationFn: (ruleId: string) =>
			TRANSACTION_MONITORING_V2_API.DELETE_RULE(tenantId, monitorId, ruleId),
		onSuccess: invalidateRules,
	});
};
