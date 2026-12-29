import {
	keepPreviousData,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import type {
	TmAdminSubscriptionData,
	TmAdminTemplateListQuery,
	TmAssignPlanPayload,
	TmPlanHistoryData,
	TmPlanHistoryQuery,
	TmTemplateListData,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";

import { TRANSACTION_MONITORING_ADMIN_V2_API } from "./transaction-monitoring.api";

const TM_ADMIN_STALE_TIME = 30_000;

export const TM_ADMIN_V2_QUERY_KEYS = {
	all: ["transaction-monitoring-admin-v2"] as const,
	subscription: (tenantId: string) =>
		["transaction-monitoring-admin-v2", "subscription", tenantId] as const,
	planHistory: (tenantId: string, params?: TmPlanHistoryQuery) =>
		[
			"transaction-monitoring-admin-v2",
			"plan-history",
			tenantId,
			...(params ? [params] : []),
		] as const,
	templates: (params?: TmAdminTemplateListQuery) =>
		["transaction-monitoring-admin-v2", "templates", params ?? {}] as const,
};

export const useTmAdminTemplatesV2Query = (
	params?: TmAdminTemplateListQuery,
): UseQueryResult<TmTemplateListData> =>
	useQuery<TmTemplateListData>({
		queryKey: TM_ADMIN_V2_QUERY_KEYS.templates(params),
		queryFn: () => TRANSACTION_MONITORING_ADMIN_V2_API.TEMPLATES(params),
		staleTime: TM_ADMIN_STALE_TIME,
	});

export const useTmAdminSubscriptionV2Query = (
	tenantId: string,
): UseQueryResult<TmAdminSubscriptionData> =>
	useQuery<TmAdminSubscriptionData>({
		queryKey: TM_ADMIN_V2_QUERY_KEYS.subscription(tenantId),
		queryFn: () => TRANSACTION_MONITORING_ADMIN_V2_API.SUBSCRIPTION(tenantId),
		staleTime: TM_ADMIN_STALE_TIME,
	});

export const useTmPlanHistoryV2Query = (
	tenantId: string,
	params: TmPlanHistoryQuery,
): UseQueryResult<TmPlanHistoryData> =>
	useQuery<TmPlanHistoryData>({
		queryKey: TM_ADMIN_V2_QUERY_KEYS.planHistory(tenantId, params),
		queryFn: () =>
			TRANSACTION_MONITORING_ADMIN_V2_API.PLAN_HISTORY(tenantId, params),
		// Keep the current page on screen while the next one loads.
		placeholderData: keepPreviousData,
		staleTime: TM_ADMIN_STALE_TIME,
	});

export const useAssignTmPlanV2Mutation = (tenantId: string) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (payload: TmAssignPlanPayload) =>
			TRANSACTION_MONITORING_ADMIN_V2_API.ASSIGN_PLAN(tenantId, payload),
		onSuccess: (data) => {
			queryClient.setQueryData(
				TM_ADMIN_V2_QUERY_KEYS.subscription(tenantId),
				data,
			);
			void queryClient.invalidateQueries({
				queryKey: TM_ADMIN_V2_QUERY_KEYS.planHistory(tenantId),
			});
		},
	});
};

export const useRemoveTmPlanV2Mutation = (tenantId: string) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => TRANSACTION_MONITORING_ADMIN_V2_API.REMOVE_PLAN(tenantId),
		onSuccess: (data) => {
			queryClient.setQueryData(
				TM_ADMIN_V2_QUERY_KEYS.subscription(tenantId),
				data,
			);
			void queryClient.invalidateQueries({
				queryKey: TM_ADMIN_V2_QUERY_KEYS.planHistory(tenantId),
			});
		},
	});
};
