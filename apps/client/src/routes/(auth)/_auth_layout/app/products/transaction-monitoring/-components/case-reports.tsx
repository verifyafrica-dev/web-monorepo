import { FileTextIcon } from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_REPORT_TYPES,
	type TmReport,
	type TmReportStatus,
	type TmReportType,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@verifyafrica/ui/components/ui/select";
import { Textarea } from "@verifyafrica/ui/components/ui/textarea";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
	useCreateTmReportV2Mutation,
	useTmReportsV2Query,
	useUpdateTmReportV2Mutation,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	formatReportAction,
	REPORT_STATUS_BADGE_CLASS,
	titleCase,
} from "../-data";
import { toastUpdated } from "./sync-toast";

/**
 * Lists reports for a case (persisted via GET /reports/?case_id=…) and moves
 * each through draft → ready → filed using allowed_next_statuses.
 */
export function CaseReports({
	tenantId,
	caseId,
	onFiledChange,
}: {
	tenantId: string;
	caseId: string;
	onFiledChange?: (hasFiled: boolean) => void;
}) {
	const [type, setType] = useState<TmReportType>("STR");
	const reportsQuery = useTmReportsV2Query(tenantId, caseId);
	const createMutation = useCreateTmReportV2Mutation(tenantId);
	const reports = reportsQuery.data?.reports ?? [];
	const hasFiled = reports.some((report) => report.status === "filed");

	useEffect(() => {
		onFiledChange?.(hasFiled);
	}, [hasFiled, onFiledChange]);

	function handleCreate() {
		createMutation.mutate(
			{ case_id: caseId, type },
			{
				onSuccess: (report) => toast.success(`${report.type} draft created`),
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to create report.")),
			},
		);
	}

	return (
		<section className="flex flex-col gap-3">
			<div className="flex flex-col gap-1">
				<h3 className="text-sm font-semibold">Regulatory reports</h3>
				<p className="text-xs text-muted-foreground">
					Draft a report, mark it ready, then mark it filed once it&apos;s
					submitted. A case can be marked SAR filed after a report is filed.
				</p>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<Select
					value={type}
					onValueChange={(value) => setType(value as TmReportType)}
				>
					<SelectTrigger size="sm" className="w-28" aria-label="Report type">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{TM_REPORT_TYPES.map((reportType) => (
							<SelectItem key={reportType} value={reportType}>
								{reportType}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<Button
					type="button"
					size="sm"
					variant="outline"
					disabled={createMutation.isPending}
					onClick={handleCreate}
				>
					<FileTextIcon />
					{createMutation.isPending ? "Drafting…" : `Draft ${type}`}
				</Button>
			</div>

			{reportsQuery.isPending ? (
				<p className="text-xs text-muted-foreground">Loading reports…</p>
			) : reports.length > 0 ? (
				<ul className="flex flex-col gap-3">
					{reports.map((report) => (
						<ReportCard
							key={report.report_id}
							tenantId={tenantId}
							report={report}
						/>
					))}
				</ul>
			) : (
				<p className="text-xs text-muted-foreground">No reports yet.</p>
			)}
		</section>
	);
}

function ReportCard({
	tenantId,
	report,
}: {
	tenantId: string;
	report: TmReport;
}) {
	const updateMutation = useUpdateTmReportV2Mutation(tenantId);
	const [narrative, setNarrative] = useState(report.narrative ?? "");
	const allowed = report.allowed_next_statuses ?? [];

	function handleStatus(status: TmReportStatus) {
		updateMutation.mutate(
			{
				reportId: report.report_id,
				payload: {
					status,
					...(narrative !== (report.narrative ?? "") ? { narrative } : {}),
				},
			},
			{
				onSuccess: (result) =>
					toastUpdated(`Report marked ${formatReportAction(status)}`, result),
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to update report.")),
			},
		);
	}

	function handleSaveNarrative() {
		if (narrative === (report.narrative ?? "")) return;
		updateMutation.mutate(
			{ reportId: report.report_id, payload: { narrative } },
			{
				onSuccess: (result) => toastUpdated("Narrative saved", result),
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to save narrative.")),
			},
		);
	}

	return (
		<li className="rounded-lg border p-3">
			<div className="mb-2 flex flex-wrap items-center gap-2">
				<p className="text-sm font-medium">
					{report.type} report
					{report.regulator ? ` · ${report.regulator}` : ""}
				</p>
				<Badge
					variant="outline"
					className={cn(REPORT_STATUS_BADGE_CLASS[report.status])}
				>
					{titleCase(report.status)}
				</Badge>
			</div>
			{report.status !== "filed" && (
				<div className="mb-2 flex flex-col gap-2">
					<Textarea
						value={narrative}
						onChange={(event) => setNarrative(event.target.value)}
						rows={3}
						placeholder="Narrative"
						aria-label={`Narrative for ${report.type} report`}
					/>
					{narrative !== (report.narrative ?? "") && (
						<Button
							type="button"
							size="sm"
							variant="ghost"
							className="self-start"
							disabled={updateMutation.isPending}
							onClick={handleSaveNarrative}
						>
							Save narrative
						</Button>
					)}
				</div>
			)}
			{report.status === "filed" && report.narrative ? (
				<p className="mb-2 whitespace-pre-wrap text-xs text-muted-foreground">
					{report.narrative}
				</p>
			) : null}
			{allowed.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{allowed.map((status) => (
						<Button
							key={status}
							type="button"
							size="sm"
							variant="outline"
							disabled={updateMutation.isPending}
							onClick={() => handleStatus(status)}
						>
							{formatReportAction(status)}
						</Button>
					))}
				</div>
			)}
		</li>
	);
}
