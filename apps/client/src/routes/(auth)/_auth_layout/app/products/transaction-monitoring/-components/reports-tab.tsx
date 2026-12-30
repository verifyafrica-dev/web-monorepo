import { PlusIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_REPORT_STATUSES,
	TM_REPORT_TYPES,
	type TmReport,
	type TmReportStatus,
	type TmReportType,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import { Card, CardContent } from "@verifyafrica/ui/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@verifyafrica/ui/components/ui/dialog";
import { Input } from "@verifyafrica/ui/components/ui/input";
import { Label } from "@verifyafrica/ui/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@verifyafrica/ui/components/ui/select";
import { Skeleton } from "@verifyafrica/ui/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@verifyafrica/ui/components/ui/table";
import { createSkeletonKeys } from "@verifyafrica/ui/lib/skeleton-keys";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useState } from "react";
import { toast } from "sonner";
import {
	useCreateTmReportV2Mutation,
	useTmCaseV2Query,
	useTmReportListV2Query,
	useTmReportV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	CASE_STATUS_BADGE_CLASS,
	clampPage,
	formatDateTime,
	REPORT_STATUS_BADGE_CLASS,
	TM_PAGE_SIZE,
	titleCase,
} from "../-data";
import { ReportCard } from "./case-reports";
import { PaginationBar } from "./pagination-bar";

const ALL = "all";

/** Every regulatory report the organization has drafted, whichever case it is on. */
export function ReportsTab({
	tenantId,
	linkedId,
	onLinkClosed,
}: {
	tenantId: string;
	/** Opened from a link, such as one in a downloaded report. */
	linkedId?: string;
	onLinkClosed: () => void;
}) {
	const [statusFilter, setStatusFilter] = useState<string>(ALL);
	const [typeFilter, setTypeFilter] = useState<string>(ALL);
	const [page, setPage] = useState(1);
	const [selected, setSelected] = useState<TmReport | null>(null);
	const [isCreating, setIsCreating] = useState(false);
	const linkedQuery = useTmReportV2Query(
		tenantId,
		linkedId ?? "",
		Boolean(linkedId),
	);
	const openReport = selected ?? (linkedId ? linkedQuery.data : null) ?? null;

	const reportsQuery = useTmReportListV2Query(tenantId, {
		page,
		per_page: TM_PAGE_SIZE,
		...(statusFilter === ALL ? {} : { status: statusFilter as TmReportStatus }),
		...(typeFilter === ALL ? {} : { type: typeFilter as TmReportType }),
	});
	const reports = reportsQuery.data?.reports ?? [];
	const totalPages = reportsQuery.data?.total_pages ?? 1;
	const hasFilters = statusFilter !== ALL || typeFilter !== ALL;

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div className="flex flex-col gap-1">
					<h2 className="text-lg font-semibold tracking-tight">Reports</h2>
					<p className="max-w-2xl text-sm text-muted-foreground">
						Reports for the regulator. Complete one, mark it ready, then
						download its goAML file and upload it to the regulator&apos;s
						portal.
					</p>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row">
					<Select
						value={statusFilter}
						onValueChange={(value) => {
							setStatusFilter(value);
							setPage(1);
						}}
					>
						<SelectTrigger
							className="w-full sm:w-40"
							aria-label="Filter by status"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>All statuses</SelectItem>
							{TM_REPORT_STATUSES.map((status) => (
								<SelectItem key={status} value={status}>
									{titleCase(status)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						value={typeFilter}
						onValueChange={(value) => {
							setTypeFilter(value);
							setPage(1);
						}}
					>
						<SelectTrigger
							className="w-full sm:w-36"
							aria-label="Filter by type"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>All types</SelectItem>
							{TM_REPORT_TYPES.map((type) => (
								<SelectItem key={type} value={type}>
									{type}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button onClick={() => setIsCreating(true)}>
						<PlusIcon weight="bold" />
						New report
					</Button>
				</div>
			</div>

			<Card>
				<CardContent className="pt-6">
					{reportsQuery.isPending ? (
						<div className="space-y-3">
							{createSkeletonKeys(4, "tm-report-row").map((key) => (
								<Skeleton key={key} className="h-14 rounded-lg" />
							))}
						</div>
					) : reportsQuery.isError ? (
						<p className="py-12 text-center text-sm text-destructive">
							{getV2ErrorMessage(
								reportsQuery.error,
								"Unable to load reports. Please try again.",
							)}
						</p>
					) : reports.length === 0 ? (
						<p className="py-12 text-center text-sm text-muted-foreground">
							{hasFilters
								? "No reports match these filters."
								: "No reports yet. Draft one from a case, or create one here."}
						</p>
					) : (
						<>
							<div className="overflow-x-auto rounded-lg border">
								<Table>
									<TableHeader>
										<TableRow className="bg-muted/40 hover:bg-muted/40">
											{["Report", "Status", "Regulator", "Created"].map(
												(heading) => (
													<TableHead
														key={heading}
														className="text-xs font-medium tracking-wide uppercase"
													>
														{heading}
													</TableHead>
												),
											)}
										</TableRow>
									</TableHeader>
									<TableBody>
										{reports.map((report) => (
											<TableRow
												key={report.report_id}
												className="cursor-pointer"
												tabIndex={0}
												onClick={() => setSelected(report)}
												onKeyDown={(event) => {
													if (event.key === "Enter" || event.key === " ") {
														event.preventDefault();
														setSelected(report);
													}
												}}
											>
												<TableCell className="max-w-xs whitespace-normal">
													<p className="font-medium">{report.type}</p>
													<p className="break-all text-xs text-muted-foreground">
														{report.subject ?? "—"}
													</p>
												</TableCell>
												<TableCell>
													<Badge
														variant="outline"
														className={cn(
															REPORT_STATUS_BADGE_CLASS[report.status],
														)}
													>
														{titleCase(report.status)}
													</Badge>
												</TableCell>
												<TableCell>{report.regulator ?? "—"}</TableCell>
												<TableCell className="whitespace-nowrap text-muted-foreground">
													{formatDateTime(report.created_at)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</div>
							<PaginationBar
								page={clampPage(page, totalPages)}
								totalPages={totalPages}
								count={reportsQuery.data?.count ?? reports.length}
								label="report"
								isFetching={reportsQuery.isFetching}
								onPageChange={setPage}
							/>
						</>
					)}
				</CardContent>
			</Card>

			{linkedQuery.isError && (
				<p className="text-sm text-destructive">
					This report could not be opened. It may belong to another
					organization.
				</p>
			)}

			<Dialog
				open={openReport !== null}
				onOpenChange={(open) => {
					if (open) return;
					setSelected(null);
					onLinkClosed();
				}}
			>
				<DialogContent className="sm:max-w-3xl">
					{openReport && (
						<ReportDetail
							key={openReport.report_id}
							tenantId={tenantId}
							listItem={openReport}
						/>
					)}
				</DialogContent>
			</Dialog>

			<CreateReportDialog
				tenantId={tenantId}
				open={isCreating}
				onOpenChange={setIsCreating}
				onCreated={(report) => {
					setPage(1);
					setSelected(report);
				}}
			/>
		</div>
	);
}

function ReportDetail({
	tenantId,
	listItem,
}: {
	tenantId: string;
	listItem: TmReport;
}) {
	const report =
		useTmReportV2Query(tenantId, listItem.report_id).data ?? listItem;
	return (
		<>
			<DialogHeader>
				<DialogTitle className="pr-10">{report.type} report</DialogTitle>
				<DialogDescription className="break-all">
					{report.subject ?? report.report_id}
				</DialogDescription>
			</DialogHeader>
			<div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto px-0.5">
				<ReportSource tenantId={tenantId} report={report} />
				<ul>
					<ReportCard tenantId={tenantId} report={report} />
				</ul>
			</div>
		</>
	);
}

/** The case and transactions a report is about, each linking to its own details. */
function ReportSource({
	tenantId,
	report,
}: {
	tenantId: string;
	report: TmReport;
}) {
	const caseId = report.case_id;
	const caseQuery = useTmCaseV2Query(tenantId, caseId ?? undefined);
	const reportedCase = caseQuery.data;
	// A report drafted from a case takes its transactions from the case.
	const transactionIds = report.transaction_id
		? [report.transaction_id]
		: (reportedCase?.transaction_ids ?? []);
	const isLoading = Boolean(caseId) && caseQuery.isPending;

	return (
		<dl className="grid gap-4 rounded-lg border bg-muted/30 p-3 text-sm sm:grid-cols-2">
			<div className="flex min-w-0 flex-col gap-1">
				<dt className="text-xs text-muted-foreground">Case</dt>
				<dd className="flex flex-col items-start gap-1">
					{isLoading ? (
						<Skeleton className="h-5 w-full" />
					) : caseId ? (
						<>
							<SourceLink tab="cases" id={caseId}>
								{reportedCase?.title ?? caseId}
							</SourceLink>
							{reportedCase && (
								<Badge
									variant="outline"
									className={CASE_STATUS_BADGE_CLASS[reportedCase.status]}
								>
									{titleCase(reportedCase.status)}
								</Badge>
							)}
						</>
					) : (
						"Not linked to a case"
					)}
				</dd>
			</div>
			<div className="flex min-w-0 flex-col gap-1">
				<dt className="text-xs text-muted-foreground">
					{transactionIds.length > 1
						? `Transaction IDs (${transactionIds.length})`
						: "Transaction ID"}
				</dt>
				{isLoading ? (
					<dd>
						<Skeleton className="h-5 w-full" />
					</dd>
				) : transactionIds.length > 0 ? (
					<dd className="flex max-h-32 flex-col items-start gap-1 overflow-y-auto">
						{transactionIds.map((id) => (
							<SourceLink key={id} tab="scores" id={id}>
								<span className="font-mono text-xs">{id}</span>
							</SourceLink>
						))}
					</dd>
				) : (
					<dd>
						{caseQuery.isError
							? "Could not be loaded"
							: "No transaction linked"}
					</dd>
				)}
			</div>
		</dl>
	);
}

function SourceLink({
	tab,
	id,
	children,
}: {
	tab: "cases" | "scores";
	id: string;
	children: React.ReactNode;
}) {
	return (
		<Link
			to="/app/products/transaction-monitoring"
			search={{ tab, id }}
			className="break-all font-medium text-primary underline underline-offset-4"
		>
			{children}
		</Link>
	);
}

function CreateReportDialog({
	tenantId,
	open,
	onOpenChange,
	onCreated,
}: {
	tenantId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreated: (report: TmReport) => void;
}) {
	const createMutation = useCreateTmReportV2Mutation(tenantId);
	const [type, setType] = useState<TmReportType>("STR");
	const [subject, setSubject] = useState("");
	const [transactionId, setTransactionId] = useState("");
	const canSubmit = Boolean(subject.trim() || transactionId.trim());

	function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!canSubmit) return;
		createMutation.mutate(
			{
				type,
				...(subject.trim() ? { subject: subject.trim() } : {}),
				...(transactionId.trim()
					? { transaction_id: transactionId.trim() }
					: {}),
			},
			{
				onSuccess: (report) => {
					if (report.upstream_sync?.status === "failed") {
						toast.warning(`${report.type} draft saved here only`, {
							description: report.upstream_sync.message,
						});
					} else {
						toast.success(`${report.type} draft created`);
					}
					setSubject("");
					setTransactionId("");
					onOpenChange(false);
					onCreated(report);
				},
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to create report.")),
			},
		);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>New report</DialogTitle>
					<DialogDescription>
						To report on a case, open the case and draft it there so its
						evidence is included.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-new-report-type">Type</Label>
						<Select
							value={type}
							onValueChange={(value) => setType(value as TmReportType)}
						>
							<SelectTrigger id="tm-new-report-type" className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{TM_REPORT_TYPES.map((value) => (
									<SelectItem key={value} value={value}>
										{value}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-new-report-transaction">Transaction ID</Label>
						<Input
							id="tm-new-report-transaction"
							value={transactionId}
							maxLength={128}
							onChange={(event) => setTransactionId(event.target.value)}
						/>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-new-report-subject">Customer or subject</Label>
						<Input
							id="tm-new-report-subject"
							value={subject}
							maxLength={255}
							onChange={(event) => setSubject(event.target.value)}
						/>
						<p className="text-xs text-muted-foreground">
							Enter one of these. If you fill in both, the transaction is used.
						</p>
					</div>
					<DialogFooter>
						<Button
							type="submit"
							disabled={!canSubmit || createMutation.isPending}
						>
							{createMutation.isPending ? "Drafting…" : "Create draft"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
