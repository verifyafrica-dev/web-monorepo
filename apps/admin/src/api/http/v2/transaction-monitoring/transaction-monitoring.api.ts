import { unwrapV2Data } from "@verifyafrica/api-client/http/shared";
import type {
	TmAdminSubscriptionData,
	TmAdminTemplateListQuery,
	TmAssignPlanPayload,
	TmPlanHistoryData,
	TmPlanHistoryQuery,
	TmTemplate,
	TmTemplateListData,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import $http from "../../xhr";

const TM_ADMIN_ENDPOINTS = {
	subscription: (tenantId: string) =>
		`/v2/transaction-monitoring/admin/tenants/${tenantId}/subscription/`,
	planHistory: (tenantId: string) =>
		`/v2/transaction-monitoring/admin/tenants/${tenantId}/subscription/history/`,
	templates: "/v2/transaction-monitoring/admin/templates/",
	template: (templateId: string) =>
		`/v2/transaction-monitoring/admin/templates/${templateId}/`,
} as const;

/**
 * Platform templates are a hardcoded replica of Autogon's console templates, so the
 * admin app can only read them (create/update return a validation error server-side).
 */
export const TRANSACTION_MONITORING_ADMIN_V2_API = {
	SUBSCRIPTION: async (tenantId: string): Promise<TmAdminSubscriptionData> =>
		await $http
			.get(TM_ADMIN_ENDPOINTS.subscription(tenantId))
			.then((res) => unwrapV2Data<TmAdminSubscriptionData>(res)),

	PLAN_HISTORY: async (
		tenantId: string,
		params: TmPlanHistoryQuery,
	): Promise<TmPlanHistoryData> =>
		await $http
			.get(TM_ADMIN_ENDPOINTS.planHistory(tenantId), { params })
			.then((res) => unwrapV2Data<TmPlanHistoryData>(res)),

	REMOVE_PLAN: async (tenantId: string): Promise<TmAdminSubscriptionData> =>
		await $http
			.delete(TM_ADMIN_ENDPOINTS.subscription(tenantId))
			.then((res) => unwrapV2Data<TmAdminSubscriptionData>(res)),

	ASSIGN_PLAN: async (
		tenantId: string,
		data: TmAssignPlanPayload,
	): Promise<TmAdminSubscriptionData> =>
		await $http
			.put(TM_ADMIN_ENDPOINTS.subscription(tenantId), data)
			.then((res) => unwrapV2Data<TmAdminSubscriptionData>(res)),

	TEMPLATES: async (
		params?: TmAdminTemplateListQuery,
	): Promise<TmTemplateListData> =>
		await $http
			.get(TM_ADMIN_ENDPOINTS.templates, { params })
			.then((res) => unwrapV2Data<TmTemplateListData>(res)),

	TEMPLATE: async (templateId: string): Promise<TmTemplate> =>
		await $http
			.get(TM_ADMIN_ENDPOINTS.template(templateId))
			.then((res) => unwrapV2Data<TmTemplate>(res)),
};
