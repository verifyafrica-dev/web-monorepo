import {
	DownloadSimpleIcon,
	FilePdfIcon,
	FileTextIcon,
} from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_REPORT_TYPES,
	type TmGoamlOption,
	type TmReport,
	type TmReportDocument,
	type TmReportStatus,
	type TmReportType,
	type TmUpdateReportPayload,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import { Checkbox } from "@verifyafrica/ui/components/ui/checkbox";
import { Input } from "@verifyafrica/ui/components/ui/input";
import { Label } from "@verifyafrica/ui/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@verifyafrica/ui/components/ui/select";
import { Textarea } from "@verifyafrica/ui/components/ui/textarea";
import { useBrandedPdfDownload } from "@verifyafrica/ui/hooks/use-branded-pdf-download";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import {
	useCreateTmReportV2Mutation,
	useDownloadTmReportGoamlV2Mutation,
	useTmReportDocumentV2Mutation,
	useTmReportsV2Query,
	useTmReportV2Query,
	useUpdateTmReportV2Mutation,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import { useCurrentTenant } from "../../../team/-data";
import {
	formatReportAction,
	getTmItemUrl,
	REPORT_STATUS_BADGE_CLASS,
	titleCase,
} from "../-data";
import { ItemLink } from "./item-link";
import { ReportDocument } from "./report-document";
import { toastUpdated } from "./sync-toast";

/**
 * Lists reports for a case (persisted via GET /reports/?case_id=…) and moves
 * each between draft and ready. Filed is never set here: it shows once Autogon
 * confirms the filing.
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
				onSuccess: (report) =>
					report.upstream_sync?.status === "failed"
						? toast.warning(`${report.type} draft saved here only`, {
								description: report.upstream_sync.message,
							})
						: toast.success(`${report.type} draft created`),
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
					Draft a report, complete its details and mark it ready. Then download
					the goAML file and upload it to the regulator&apos;s portal.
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
							hasOpenLink
						/>
					))}
				</ul>
			) : (
				<p className="text-xs text-muted-foreground">No reports yet.</p>
			)}
		</section>
	);
}

export function ReportCard({
	tenantId,
	report,
	hasOpenLink = false,
}: {
	tenantId: string;
	report: TmReport;
	/** Links to the report's own dialog, for when it is shown inside a case. */
	hasOpenLink?: boolean;
}) {
	const updateMutation = useUpdateTmReportV2Mutation(tenantId);
	const downloadMutation = useDownloadTmReportGoamlV2Mutation(tenantId);
	const documentMutation = useTmReportDocumentV2Mutation(tenantId);
	const documentRef = useRef<HTMLDivElement>(null);
	const { downloadPdf } = useBrandedPdfDownload(documentRef);
	const [printed, setPrinted] = useState<TmReportDocument | null>(null);
	const isPreparingPdf = documentMutation.isPending || printed !== null;
	const isFiled = report.status === "filed";
	const isSent = report.sent_to_autogon !== false;
	const detailQuery = useTmReportV2Query(
		tenantId,
		report.report_id,
		!isFiled && isSent,
	);
	const options = detailQuery.data?.goaml_options;
	const check = detailQuery.data?.nfiu_check;
	const goaml = detailQuery.data?.goaml ?? report.goaml;

	// Null until edited, so values refreshed from the server show up.
	const [narrativeEdit, setNarrative] = useState<string | null>(null);
	const [offenceEdit, setOffence] = useState<string | null>(null);
	const [categoryEdit, setCategory] = useState<string | null>(null);
	const [indicatorsEdit, setIndicators] = useState<string[] | null>(null);
	const narrative = narrativeEdit ?? report.narrative ?? "";
	const offence = offenceEdit ?? goaml.predicate_offence ?? "";
	const category = categoryEdit ?? goaml.str_category ?? "";
	const savedIndicators = goaml.indicators ?? [];
	const indicators = indicatorsEdit ?? savedIndicators;

	const edits: TmUpdateReportPayload = {
		...(narrative !== (report.narrative ?? "") ? { narrative } : {}),
		...(offence !== (goaml.predicate_offence ?? "")
			? { predicate_offence: offence }
			: {}),
		...(category !== (goaml.str_category ?? "")
			? { str_category: category }
			: {}),
		...([...indicators].sort().join() !== [...savedIndicators].sort().join()
			? { indicators }
			: {}),
	};
	const isDirty = Object.keys(edits).length > 0;
	// The server puts whoever saves on the report, so show that while editing.
	const { user } = useCurrentTenant();
	const ownName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
	const signedInAs = [ownName, user?.email].filter(Boolean).join(" · ");
	const preparedBy = (!isDirty && report.prepared_by) || signedInAs;
	const needsIndicator = edits.indicators?.length === 0;
	const allowed = report.allowed_next_statuses ?? [];

	function update(payload: TmUpdateReportPayload, message: string) {
		updateMutation.mutate(
			{ reportId: report.report_id, payload },
			{
				onSuccess: (result) => {
					// Keep the edits on screen when they did not reach Autogon.
					if (result.upstream_sync?.status !== "failed") {
						setNarrative(null);
						setOffence(null);
						setCategory(null);
						setIndicators(null);
					}
					toastUpdated(message, result);
				},
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to update report.")),
			},
		);
	}

	function handleDownload() {
		downloadMutation.mutate(report, {
			onError: (error) =>
				toast.error(
					getV2ErrorMessage(error, "Failed to download the goAML file."),
				),
		});
	}

	// Why the file cannot be used yet, or null when it is good to go.
	const downloadBlocker = !report.narrative?.trim()
		? "Add a narrative and save it to download the file."
		: isDirty
			? "Save your changes to download the file."
			: check && check.blocking.length > 0
				? "Fix the problems listed above to download the file."
				: null;
	const downloadButton = (
		<Button
			type="button"
			size="sm"
			variant="outline"
			className="w-fit"
			disabled={downloadBlocker !== null || downloadMutation.isPending}
			onClick={handleDownload}
		>
			<DownloadSimpleIcon />
			{downloadMutation.isPending ? "Preparing…" : "Download goAML file"}
		</Button>
	);

	async function handleDownloadPdf() {
		let document: TmReportDocument;
		try {
			document = await documentMutation.mutateAsync(report.report_id);
		} catch (error) {
			toast.error(getV2ErrorMessage(error, "Failed to download the PDF."));
			return;
		}
		// The printed copy is only on the page while it is being turned into a PDF.
		flushSync(() => setPrinted(document));
		try {
			await downloadPdf({
				filename: `${report.type.toLowerCase()}-report-${report.report_id}.pdf`,
				sourceUrl: getTmItemUrl("reports", report.report_id),
			});
		} finally {
			setPrinted(null);
		}
	}

	const pdfButton = isSent && (
		<>
			<Button
				type="button"
				size="sm"
				variant="outline"
				disabled={isDirty || isPreparingPdf}
				title={isDirty ? "Save your changes first" : undefined}
				onClick={() => void handleDownloadPdf()}
			>
				<FilePdfIcon />
				{isPreparingPdf ? "Preparing…" : "Download PDF"}
			</Button>
			{printed && <ReportDocument ref={documentRef} report={printed} />}
		</>
	);

	function handleStatus(status: TmReportStatus) {
		update({ ...edits, status }, `Report marked ${status}`);
	}

	function toggleIndicator(code: string, checked: boolean) {
		setIndicators(
			checked
				? [...indicators, code]
				: indicators.filter((item) => item !== code),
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
				{hasOpenLink && (
					<ItemLink
						tab="reports"
						id={report.report_id}
						className="ml-auto text-xs"
					>
						Open report
					</ItemLink>
				)}
			</div>

			{isFiled ? (
				<div className="flex flex-col gap-3">
					{report.narrative && (
						<p className="whitespace-pre-wrap text-xs text-muted-foreground">
							{report.narrative}
						</p>
					)}
					<div className="flex flex-wrap gap-2">
						{report.narrative && downloadButton}
						{pdfButton}
					</div>
				</div>
			) : (
				<div className="flex flex-col gap-3">
					{!isSent && (
						<div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800">
							<p className="flex-1">
								This draft is saved here but did not reach Autogon, so it cannot
								be filed yet.
							</p>
							<Button
								type="button"
								size="sm"
								variant="outline"
								disabled={updateMutation.isPending}
								onClick={() => update(edits, "Report sent")}
							>
								Send again
							</Button>
						</div>
					)}

					{check && check.blocking.length + check.warnings.length > 0 && (
						<div className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800">
							<p className="font-medium">
								{check.blocking.length > 0
									? "The regulator will reject this report until these are fixed"
									: "Worth checking before filing"}
							</p>
							<ul className="mt-1 list-disc pl-4">
								{[...check.blocking, ...check.warnings].map((issue) => (
									<li key={issue}>{issue}</li>
								))}
							</ul>
						</div>
					)}

					{options && (
						<>
							<div className="grid gap-3 sm:grid-cols-2">
								<CodeSelect
									id={`tm-report-offence-${report.report_id}`}
									label="Offence"
									value={offence}
									options={options.predicate_offences}
									onChange={setOffence}
								/>
								<CodeSelect
									id={`tm-report-category-${report.report_id}`}
									label="Category"
									value={category}
									options={options.str_categories}
									onChange={setCategory}
								/>
							</div>
							<details className="rounded-md border p-2">
								<summary className="cursor-pointer text-xs font-medium">
									Risk indicators ({indicators.length} selected)
								</summary>
								<div className="mt-3 grid gap-3 sm:grid-cols-2">
									{options.indicators.map((option) => {
										const id = `tm-report-${report.report_id}-${option.code}`;
										return (
											<div key={option.code} className="flex items-start gap-2">
												<Checkbox
													id={id}
													checked={indicators.includes(option.code)}
													onCheckedChange={(checked) =>
														toggleIndicator(option.code, checked === true)
													}
												/>
												<Label
													htmlFor={id}
													className="text-xs leading-snug font-normal"
												>
													{option.label}
												</Label>
											</div>
										);
									})}
								</div>
							</details>
							{needsIndicator && (
								<p className="text-xs text-destructive">
									Select at least one risk indicator.
								</p>
							)}
						</>
					)}

					<Textarea
						value={narrative}
						onChange={(event) => setNarrative(event.target.value)}
						rows={3}
						placeholder="Narrative"
						aria-label={`Narrative for ${report.type} report`}
					/>

					<div className="flex flex-col gap-2">
						<Label htmlFor={`${report.report_id}-prepared-by`}>
							Prepared by
						</Label>
						<Input
							id={`${report.report_id}-prepared-by`}
							value={preparedBy}
							readOnly
							className="bg-muted text-muted-foreground"
						/>
						<p className="text-xs text-muted-foreground">
							Filled in with whoever last edits the report or marks it ready.
						</p>
					</div>

					<div className="flex flex-wrap gap-2">
						{isDirty && (
							<Button
								type="button"
								size="sm"
								disabled={updateMutation.isPending || needsIndicator}
								onClick={() => update(edits, "Report saved")}
							>
								Save report
							</Button>
						)}
						{allowed.map((status) => (
							<Button
								key={status}
								type="button"
								size="sm"
								variant="outline"
								disabled={updateMutation.isPending || needsIndicator}
								onClick={() => handleStatus(status)}
							>
								{formatReportAction(status)}
							</Button>
						))}
						{report.status === "draft" && pdfButton}
					</div>

					{report.status === "ready" && (
						<div className="flex flex-col gap-2 rounded-md border p-3 text-xs">
							<p className="font-medium">
								Ready, but not filed with the regulator yet
							</p>
							<ol className="list-decimal space-y-1 pl-4 text-muted-foreground">
								<li>Download the goAML file.</li>
								<li>
									Fill in your reporting entity ID and check the details. The
									file leaves the ID blank.
								</li>
								<li>
									Upload it to the {report.regulator ?? "regulator"}&apos;s
									goAML portal.
								</li>
							</ol>
							<div className="flex flex-wrap gap-2">
								{downloadButton}
								{pdfButton}
							</div>
							{downloadBlocker && (
								<p className="text-muted-foreground">{downloadBlocker}</p>
							)}
							<p className="text-muted-foreground">
								The status changes to Filed once the filing is confirmed.
							</p>
						</div>
					)}
				</div>
			)}
		</li>
	);
}

function CodeSelect({
	id,
	label,
	value,
	options,
	onChange,
}: {
	id: string;
	label: string;
	value: string;
	options: TmGoamlOption[];
	onChange: (code: string) => void;
}) {
	return (
		<div className="flex min-w-0 flex-col gap-2">
			<Label htmlFor={id}>{label}</Label>
			<Select value={value} onValueChange={onChange}>
				<SelectTrigger id={id} size="sm" className="w-full">
					<SelectValue placeholder="Select" />
				</SelectTrigger>
				<SelectContent>
					{options.map((option) => (
						<SelectItem key={option.code} value={option.code}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}
