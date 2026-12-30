import { describe, expect, it } from "vitest";

import { keepTenantData } from "./transaction-monitoring.hooks";

describe("keepTenantData", () => {
	const rows = ["row"];
	const pageOf = (tenantId: string) => ({
		queryKey: ["live", "tm", "cases", tenantId, { page: 1 }, tenantId],
	});

	it("keeps the last page while the same organization's next page loads", () => {
		expect(keepTenantData("tenant-a")(rows, pageOf("tenant-a"))).toBe(rows);
	});

	it("shows nothing of the previous organization after switching", () => {
		expect(
			keepTenantData("tenant-b")(rows, pageOf("tenant-a")),
		).toBeUndefined();
		expect(keepTenantData(undefined)(rows, pageOf("tenant-a"))).toBeUndefined();
	});
});
