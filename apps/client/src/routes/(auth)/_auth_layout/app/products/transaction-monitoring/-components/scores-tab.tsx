import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_OUTCOMES,
	TM_VERDICTS,
	type TmOutcome,
	type TmScoreDetail,
	type TmScoreResult,
	type TmVerdict,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import { Card, CardContent } from "@verifyafrica/ui/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@verifyafrica/ui/components/ui/dialog";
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
	useTmMonitorsV2Query,
	useTmOutcomeV2Mutation,
	useTmScoresV2Query,
	useTmScoreV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	CASE_STATUS_BADGE_CLASS,
	clampPage,
	formatCaseStatus,
	formatDateTime,
	REPORT_STATUS_BADGE_CLASS,
	TM_PAGE_SIZE,
	titleCase,
	VERDICT_BADGE_CLASS,
} from "../-data";
import { ItemLink } from "./item-link";
import { PaginationBar } from "./pagination-bar";

const ALL = "all";

export function ScoresTab({
	tenantId,
	linkedId,
	onOpen,
	onClose,
}: {
	tenantId: string;
	/** The open transaction, from the page address. */
	linkedId?: string;
	onOpen: (transactionId: string) => void;
	onClose: () => void;
}) {
	const [verdictFilter, setVerdictFilter] = useState<string>(ALL);
	const [monitorFilter, setMonitorFilter] = useState<string>(ALL);
	const [page, setPage] = useState(1);
	const openTransactionId = linkedId ?? null;

	const monitorsQuery = useTmMonitorsV2Query(tenantId);
	const monitors = monitorsQuery.data?.monitors ?? [];
	const monitorNames = new Map(
		monitors.map((monitor) => [monitor.monitor_id, monitor.display_name]),
	);

	const scoresQuery = useTmScoresV2Query(tenantId, {
		page,
		per_page: TM_PAGE_SIZE,
		...(verdictFilter === ALL ? {} : { verdict: verdictFilter as TmVerdict }),
		...(monitorFilter === ALL ? {} : { monitor_id: monitorFilter }),
	});
	const scores = scoresQuery.data?.scores ?? [];
	const totalPages = scoresQuery.data?.total_pages ?? 1;
	const hasFilters = verdictFilter !== ALL || monitorFilter !== ALL;

	function handleVerdictChange(value: string) {
		setVerdictFilter(value);
		setPage(1);
	}

	function handleMonitorChange(value: string) {
		setMonitorFilter(value);
		setPage(1);
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div className="flex flex-col gap-1">
					<h2 className="text-lg font-semibold tracking-tight">Scores</h2>
					<p className="max-w-2xl text-sm text-muted-foreground">
						Every transaction scored by your monitors. Open one to see why it
						got its verdict and record what actually happened.
					</p>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row">
					<Select value={verdictFilter} onValueChange={handleVerdictChange}>
						<SelectTrigger
							className="w-full sm:w-40"
							aria-label="Filter by verdict"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>All verdicts</SelectItem>
							{TM_VERDICTS.map((verdict) => (
								<SelectItem key={verdict} value={verdict}>
									{titleCase(verdict)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select value={monitorFilter} onValueChange={handleMonitorChange}>
						<SelectTrigger
							className="w-full sm:w-56"
							aria-label="Filter by monitor"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>All monitors</SelectItem>
							{monitors.map((monitor) => (
								<SelectItem key={monitor.monitor_id} value={monitor.monitor_id}>
									{monitor.display_name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>

			<Card>
				<CardContent className="pt-6">
					{scoresQuery.isPending ? (
						<div className="space-y-3">
							{createSkeletonKeys(5, "tm-score-row").map((key) => (
								<Skeleton key={key} className="h-12 rounded-lg" />
							))}
						</div>
					) : scoresQuery.isError ? (
						<p className="py-12 text-center text-sm text-destructive">
							{getV2ErrorMessage(
								scoresQuery.error,
								"Unable to load scores. Please try again.",
							)}
						</p>
					) : scores.length === 0 ? (
						<p className="py-12 text-center text-sm text-muted-foreground">
							{hasFilters
								? "No scores match these filters."
								: "No scores yet. Score a transaction from the API or the Test a score tab."}
						</p>
					) : (
						<>
							<div className="overflow-x-auto rounded-lg border">
								<Table>
									<TableHeader>
										<TableRow className="bg-muted/40 hover:bg-muted/40">
											{[
												"Transaction",
												"Monitor",
												"Verdict",
												"Score",
												"Outcome",
												"Scored",
											].map((heading) => (
												<TableHead
													key={heading}
													className="text-xs font-medium tracking-wide uppercase"
												>
													{heading}
												</TableHead>
											))}
										</TableRow>
									</TableHeader>
									<TableBody>
										{scores.map((score) => (
											<TableRow
												key={score.score_id ?? score.transaction_id}
												className="cursor-pointer"
												tabIndex={0}
												onClick={() => onOpen(score.transaction_id)}
												onKeyDown={(event) => {
													if (event.key === "Enter" || event.key === " ") {
														event.preventDefault();
														onOpen(score.transaction_id);
													}
												}}
											>
												<TableCell className="max-w-48 truncate font-mono text-xs">
													{score.transaction_id}
												</TableCell>
												<TableCell className="max-w-48 truncate">
													{monitorNames.get(score.monitor_id) ?? "—"}
												</TableCell>
												<TableCell>
													<Badge
														variant="outline"
														className={cn(VERDICT_BADGE_CLASS[score.verdict])}
													>
														{titleCase(score.verdict)}
													</Badge>
												</TableCell>
												<TableCell className="tabular-nums">
													{score.overall_score ?? "—"}
												</TableCell>
												<TableCell className="text-muted-foreground">
													{score.outcome ? titleCase(score.outcome) : "—"}
												</TableCell>
												<TableCell className="whitespace-nowrap text-muted-foreground">
													{formatDateTime(score.scored_at)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</div>
							<PaginationBar
								page={clampPage(page, totalPages)}
								totalPages={totalPages}
								count={scoresQuery.data?.count ?? scores.length}
								label="score"
								isFetching={scoresQuery.isFetching}
								onPageChange={setPage}
							/>
						</>
					)}
				</CardContent>
			</Card>

			<ScoreDetailDialog
				tenantId={tenantId}
				transactionId={openTransactionId}
				// The list row is shown instantly while the detail request resolves.
				initialScore={
					scores.find((score) => score.transaction_id === openTransactionId) ??
					null
				}
				monitorName={(monitorId) => monitorNames.get(monitorId) ?? "—"}
				onClose={onClose}
			/>
		</div>
	);
}

function ScoreDetailDialog({
	tenantId,
	transactionId,
	initialScore,
	monitorName,
	onClose,
}: {
	tenantId: string;
	transactionId: string | null;
	initialScore: TmScoreResult | null;
	monitorName: (monitorId: string) => string;
	onClose: () => void;
}) {
	const detailQuery = useTmScoreV2Query(
		tenantId,
		transactionId ?? undefined,
		transactionId !== null,
	);
	const outcomeMutation = useTmOutcomeV2Mutation(tenantId);
	const score = detailQuery.data ?? initialScore;

	function handleOutcome(outcome: TmOutcome) {
		if (!score) return;
		outcomeMutation.mutate(
			{ transaction_id: score.transaction_id, outcome },
			{
				// The mutation invalidates the score list and detail queries.
				onSuccess: () => toast.success("Outcome recorded"),
				onError: (err) =>
					toast.error(getV2ErrorMessage(err, "Failed to record outcome.")),
			},
		);
	}

	return (
		<Dialog
			open={transactionId !== null}
			onOpenChange={(open) => !open && onClose()}
		>
			<DialogContent className="sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle className="pr-10">Score details</DialogTitle>
					<DialogDescription className="font-mono break-all">
						{transactionId}
					</DialogDescription>
				</DialogHeader>

				{!score ? (
					detailQuery.isError ? (
						<p className="text-sm text-destructive">
							{getV2ErrorMessage(
								detailQuery.error,
								"Unable to load this score.",
							)}
						</p>
					) : (
						<div className="space-y-3">
							<Skeleton className="h-10 rounded-lg" />
							<Skeleton className="h-24 rounded-lg" />
						</div>
					)
				) : (
					<div className="flex max-h-[70dvh] flex-col gap-5 overflow-y-auto px-0.5">
						<div className="flex items-center justify-between gap-3">
							<Badge
								variant="outline"
								className={cn(
									"px-3 py-1 text-sm",
									VERDICT_BADGE_CLASS[score.verdict],
								)}
							>
								{titleCase(score.verdict)}
							</Badge>
							<span className="text-xs text-muted-foreground">
								{formatDateTime(score.scored_at)}
							</span>
						</div>

						<p className="text-sm text-muted-foreground">
							Monitor:{" "}
							<span className="font-medium text-foreground">
								{monitorName(score.monitor_id)}
							</span>
						</p>

						{detailQuery.data && <ScoreLinks score={detailQuery.data} />}

						<dl className="grid grid-cols-3 gap-3 text-center">
							{[
								["Rule", score.rule_score],
								["AI", score.ai_score],
								["Overall", score.overall_score],
							].map(([label, value]) => (
								<div key={label as string} className="rounded-lg border p-3">
									<dt className="text-xs text-muted-foreground">{label}</dt>
									<dd className="text-xl font-semibold tabular-nums">
										{value ?? "—"}
									</dd>
								</div>
							))}
						</dl>

						{score.reasons.length > 0 && (
							<div className="flex flex-col gap-2">
								<p className="text-xs font-medium">Why</p>
								<ul className="flex flex-col gap-1 text-sm">
									{score.reasons.map((reason) => (
										<li
											key={reason.signal}
											className="flex justify-between gap-3"
										>
											<span>{reason.signal}</span>
											<span className="text-muted-foreground tabular-nums">
												+{reason.contribution}
											</span>
										</li>
									))}
								</ul>
							</div>
						)}

						{score.matched_features && score.matched_features.length > 0 && (
							<div className="flex flex-col gap-2">
								<p className="text-xs font-medium">Matched features</p>
								<div className="flex flex-wrap gap-1.5">
									{score.matched_features.map((feature) => (
										<Badge key={feature} variant="outline">
											{titleCase(feature)}
										</Badge>
									))}
								</div>
							</div>
						)}

						{score.ctr?.reportable && (
							<p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
								Reportable as a CTR (threshold{" "}
								{score.ctr.threshold?.toLocaleString()} {score.ctr.currency}).
							</p>
						)}

						<div className="flex flex-col gap-2 border-t pt-4">
							<p className="text-xs font-medium">
								{score.outcome
									? `Outcome recorded: ${titleCase(score.outcome)}`
									: "What actually happened?"}
							</p>
							<div className="flex flex-wrap gap-2">
								{TM_OUTCOMES.map((outcome) => (
									<Button
										key={outcome}
										type="button"
										size="sm"
										variant={score.outcome === outcome ? "default" : "outline"}
										disabled={outcomeMutation.isPending}
										onClick={() => handleOutcome(outcome)}
									>
										{titleCase(outcome)}
									</Button>
								))}
							</div>
							<p className="text-xs text-muted-foreground">
								Reporting outcomes teaches the model.
							</p>
						</div>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

/** The cases this transaction is on, and the reports drafted about it. */
function ScoreLinks({ score }: { score: TmScoreDetail }) {
	const cases = score.cases ?? [];
	const reports = score.reports ?? [];
	return (
		<dl className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
			<div className="flex flex-col gap-1">
				<dt className="text-xs text-muted-foreground">
					{cases.length > 1 ? "Cases" : "Case"}
				</dt>
				{cases.length === 0 && <dd>Not on a case</dd>}
				{cases.map((item) => (
					<dd key={item.case_id} className="flex flex-col items-start gap-1">
						<ItemLink tab="cases" id={item.case_id}>
							{item.title}
						</ItemLink>
						<Badge
							variant="outline"
							className={CASE_STATUS_BADGE_CLASS[item.status]}
						>
							{formatCaseStatus(item.status)}
						</Badge>
					</dd>
				))}
			</div>
			{reports.length > 0 && (
				<div className="flex flex-col gap-1">
					<dt className="text-xs text-muted-foreground">
						{reports.length > 1 ? "Reports" : "Report"}
					</dt>
					{reports.map((report) => (
						<dd key={report.report_id} className="flex items-center gap-2">
							<ItemLink tab="reports" id={report.report_id}>
								{report.type} report
							</ItemLink>
							<Badge
								variant="outline"
								className={REPORT_STATUS_BADGE_CLASS[report.status]}
							>
								{titleCase(report.status)}
							</Badge>
						</dd>
					))}
				</div>
			)}
		</dl>
	);
}
