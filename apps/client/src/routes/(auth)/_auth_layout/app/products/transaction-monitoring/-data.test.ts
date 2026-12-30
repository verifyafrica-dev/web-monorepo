import { describe, expect, it } from "vitest";
import {
	buildCreateCasePayload,
	CaseFormSchema,
	clampPage,
	EMPTY_CASE_FORM,
	formatReportAction,
	getCaseFlow,
	isValidAssignee,
	mergeTmSearchParams,
	resolveIndustryOptions,
	TM_INDUSTRY_OPTIONS,
	TM_TABS,
	tmSearchSchema,
} from "./-data";

describe("tm search schema", () => {
	it("accepts the scores tab, placed between monitors and cases", () => {
		expect(tmSearchSchema.parse({ tab: "scores" })).toEqual({ tab: "scores" });
		expect(TM_TABS.indexOf("scores")).toBe(TM_TABS.indexOf("monitors") + 1);
		expect(TM_TABS.indexOf("cases")).toBe(TM_TABS.indexOf("scores") + 1);
	});

	it("rejects unknown tabs", () => {
		expect(tmSearchSchema.safeParse({ tab: "nope" }).success).toBe(false);
	});

	it("keeps the scores tab when merging and drops overview", () => {
		expect(mergeTmSearchParams({}, { tab: "scores" })).toEqual({
			tab: "scores",
		});
		expect(mergeTmSearchParams({ tab: "scores" }, { tab: "overview" })).toEqual(
			{},
		);
	});
});

describe("buildCreateCasePayload", () => {
	it("sends only the title and priority when nothing else is filled", () => {
		expect(
			buildCreateCasePayload({ ...EMPTY_CASE_FORM, title: "  Suspicious  " }),
		).toEqual({ title: "Suspicious", priority: "medium" });
	});

	it("includes optional fields and converts the amount to a number", () => {
		expect(
			buildCreateCasePayload({
				title: "Mule ring",
				monitorId: "mon-1",
				priority: "high",
				suspectRef: " cust-001 ",
				amount: "900000.50",
				assignee: "analyst@example.com",
				summary: "Several rapid transfers",
				transactionIds: ["tx-1", "tx-2"],
			}),
		).toEqual({
			title: "Mule ring",
			priority: "high",
			monitor_id: "mon-1",
			suspect_ref: "cust-001",
			amount_at_risk: 900000.5,
			assignee: "analyst@example.com",
			summary: "Several rapid transfers",
			transaction_ids: ["tx-1", "tx-2"],
		});
	});
});

describe("CaseFormSchema", () => {
	it("requires a title", () => {
		const result = CaseFormSchema.safeParse(EMPTY_CASE_FORM);
		expect(result.success).toBe(false);
	});

	it("rejects negative or non-numeric amounts and bad emails", () => {
		const base = { ...EMPTY_CASE_FORM, title: "Case" };
		expect(CaseFormSchema.safeParse({ ...base, amount: "-5" }).success).toBe(
			false,
		);
		expect(CaseFormSchema.safeParse({ ...base, amount: "abc" }).success).toBe(
			false,
		);
		expect(
			CaseFormSchema.safeParse({ ...base, assignee: "not-an-email" }).success,
		).toBe(false);
		expect(CaseFormSchema.safeParse(base).success).toBe(true);
	});

	it("validates assignee emails", () => {
		expect(isValidAssignee("")).toBe(true);
		expect(isValidAssignee("a@b.co")).toBe(true);
		expect(isValidAssignee("nope")).toBe(false);
	});
});

describe("resolveIndustryOptions", () => {
	it("falls back to the bundled list when the API has none", () => {
		expect(resolveIndustryOptions(undefined)).toHaveLength(
			TM_INDUSTRY_OPTIONS.length,
		);
		expect(resolveIndustryOptions([])).toHaveLength(TM_INDUSTRY_OPTIONS.length);
	});

	it("prefers API industries and keeps an unknown current value", () => {
		const options = resolveIndustryOptions(
			[{ slug: "banking", label: "Banking", feature_count: 3, features: [] }],
			"legacy",
		);
		expect(options.map((option) => option.value)).toEqual([
			"banking",
			"legacy",
		]);
	});
});

describe("clampPage", () => {
	it("keeps the page within range", () => {
		expect(clampPage(0, 3)).toBe(1);
		expect(clampPage(9, 3)).toBe(3);
		expect(clampPage(2, undefined)).toBe(1);
	});
});

describe("formatReportAction", () => {
	it("labels moving a report between draft and ready", () => {
		expect(formatReportAction("ready")).toBe("Mark ready");
		expect(formatReportAction("draft")).toBe("Move to Draft");
	});
});

describe("getCaseFlow", () => {
	const targets = (flow: ReturnType<typeof getCaseFlow>) =>
		flow.actions.map((action) => action.to);

	it("only offers moves the backend allows", () => {
		const flow = getCaseFlow(
			{ status: "open", allowed_next_statuses: ["investigating"] },
			false,
		);
		expect(targets(flow)).toEqual(["investigating"]);
	});

	it("offers to finish only once a report is filed", () => {
		const item = {
			status: "escalated" as const,
			allowed_next_statuses: [
				"closed" as const,
				"investigating" as const,
				"sar_filed" as const,
			],
		};
		expect(targets(getCaseFlow(item, false))).toEqual([
			"investigating",
			"closed",
		]);
		expect(targets(getCaseFlow(item, true))).toEqual([
			"sar_filed",
			"investigating",
			"closed",
		]);
	});

	it("shows how a finished case ended", () => {
		const flow = getCaseFlow(
			{ status: "sar_filed", allowed_next_statuses: [] },
			true,
		);
		expect(flow.steps[flow.current]).toBe("SAR filed");
		expect(flow.actions).toEqual([]);
	});
});
