import { PlusIcon } from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_CASE_PRIORITIES,
	TM_CASE_STATUSES,
	type TmCasePriority,
	type TmCaseStatus,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import { Card, CardContent } from "@verifyafrica/ui/components/ui/card";
import { Input } from "@verifyafrica/ui/components/ui/input";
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
import { useDebouncedValue } from "@verifyafrica/ui/hooks/use-debounced-value";
import { createSkeletonKeys } from "@verifyafrica/ui/lib/skeleton-keys";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useState } from "react";
import {
	useTmCasesV2Query,
	useTmCaseV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	CASE_PRIORITY_BADGE_CLASS,
	CASE_STATUS_BADGE_CLASS,
	clampPage,
	formatAmount,
	formatCaseStatus,
	formatDateTime,
	formatSlaDue,
	TM_PAGE_SIZE,
	titleCase,
} from "../-data";
import { CaseDetailDialog } from "./case-detail-dialog";
import { CreateCaseDialog } from "./create-case-dialog";
import { PaginationBar } from "./pagination-bar";

const ALL = "all";

export function CasesTab({
	tenantId,
	linkedId,
	onOpen,
	onClose,
}: {
	tenantId: string;
	/** The open case, from the page address. */
	linkedId?: string;
	onOpen: (caseId: string) => void;
	onClose: () => void;
}) {
	const [statusFilter, setStatusFilter] = useState<string>(ALL);
	const [priorityFilter, setPriorityFilter] = useState<string>(ALL);
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebouncedValue(search.trim(), 300);
	const [page, setPage] = useState(1);
	const [isCreating, setIsCreating] = useState(false);
	const linkedQuery = useTmCaseV2Query(tenantId, linkedId);

	const casesQuery = useTmCasesV2Query(tenantId, {
		page,
		per_page: TM_PAGE_SIZE,
		...(statusFilter === ALL ? {} : { status: statusFilter as TmCaseStatus }),
		...(priorityFilter === ALL
			? {}
			: { priority: priorityFilter as TmCasePriority }),
		...(debouncedSearch ? { q: debouncedSearch } : {}),
	});

	const cases = casesQuery.data?.cases ?? [];
	// The list row is shown instantly while the detail request resolves.
	const openCase = linkedId
		? (linkedQuery.data ??
			cases.find((item) => item.case_id === linkedId) ??
			null)
		: null;
	const totalPages = casesQuery.data?.total_pages ?? 1;
	const hasFilters =
		statusFilter !== ALL || priorityFilter !== ALL || debouncedSearch !== "";

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div className="flex flex-col gap-1">
					<h2 className="text-lg font-semibold tracking-tight">Cases</h2>
					<p className="max-w-2xl text-sm text-muted-foreground">
						Cases open automatically when a score crosses a monitor&apos;s
						auto-case threshold, or you can open one yourself. Triage them and
						draft regulatory reports.
					</p>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:justify-end">
					<Input
						type="search"
						className="w-full sm:w-48"
						value={search}
						placeholder="Search cases"
						aria-label="Search by title, suspect or assignee"
						onChange={(event) => {
							setSearch(event.target.value);
							setPage(1);
						}}
					/>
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
							{TM_CASE_STATUSES.map((status) => (
								<SelectItem key={status} value={status}>
									{formatCaseStatus(status)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						value={priorityFilter}
						onValueChange={(value) => {
							setPriorityFilter(value);
							setPage(1);
						}}
					>
						<SelectTrigger
							className="w-full sm:w-40"
							aria-label="Filter by priority"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>All priorities</SelectItem>
							{TM_CASE_PRIORITIES.map((priority) => (
								<SelectItem key={priority} value={priority}>
									{titleCase(priority)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button onClick={() => setIsCreating(true)}>
						<PlusIcon weight="bold" />
						New case
					</Button>
				</div>
			</div>

			<Card>
				<CardContent className="pt-6">
					{casesQuery.isPending ? (
						<div className="space-y-3">
							{createSkeletonKeys(4, "tm-case-row").map((key) => (
								<Skeleton key={key} className="h-14 rounded-lg" />
							))}
						</div>
					) : casesQuery.isError ? (
						<p className="py-12 text-center text-sm text-destructive">
							{getV2ErrorMessage(
								casesQuery.error,
								"Unable to load cases. Please try again.",
							)}
						</p>
					) : cases.length === 0 ? (
						<p className="py-12 text-center text-sm text-muted-foreground">
							{hasFilters
								? "No cases match these filters."
								: "No cases yet. They'll appear when a score crosses your auto-case threshold, or create one yourself."}
						</p>
					) : (
						<>
							<div className="overflow-x-auto rounded-lg border">
								<Table>
									<TableHeader>
										<TableRow className="bg-muted/40 hover:bg-muted/40">
											{[
												"Case",
												"Priority",
												"Amount at risk",
												"Status",
												"SLA due",
												"Opened",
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
										{cases.map((item) => (
											<TableRow
												key={item.case_id}
												className="cursor-pointer"
												tabIndex={0}
												onClick={() => onOpen(item.case_id)}
												onKeyDown={(event) => {
													if (event.key === "Enter" || event.key === " ") {
														event.preventDefault();
														onOpen(item.case_id);
													}
												}}
											>
												<TableCell className="max-w-xs whitespace-normal">
													<p className="font-medium">{item.title}</p>
													<p className="text-xs text-muted-foreground">
														{item.transaction_ids.length} transaction
														{item.transaction_ids.length === 1 ? "" : "s"}
														{item.suspect_ref ? ` · ${item.suspect_ref}` : ""}
													</p>
												</TableCell>
												<TableCell>
													<Badge
														variant="outline"
														className={cn(
															CASE_PRIORITY_BADGE_CLASS[item.priority],
														)}
													>
														{titleCase(item.priority)}
													</Badge>
												</TableCell>
												<TableCell className="tabular-nums">
													{formatAmount(item.amount_at_risk)}
												</TableCell>
												<TableCell>
													<Badge
														variant="outline"
														className={cn(CASE_STATUS_BADGE_CLASS[item.status])}
													>
														{formatCaseStatus(item.status)}
													</Badge>
												</TableCell>
												<TableCell className="whitespace-nowrap text-muted-foreground">
													{item.sla_due ? formatSlaDue(item.sla_due) : "—"}
												</TableCell>
												<TableCell className="whitespace-nowrap text-muted-foreground">
													{formatDateTime(item.created_at)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</div>
							<PaginationBar
								page={clampPage(page, totalPages)}
								totalPages={totalPages}
								count={casesQuery.data?.count ?? cases.length}
								label="case"
								isFetching={casesQuery.isFetching}
								onPageChange={setPage}
							/>
						</>
					)}
				</CardContent>
			</Card>

			{linkedQuery.isError && (
				<p className="text-sm text-destructive">
					This case could not be opened. It may belong to another organization.
				</p>
			)}

			<CaseDetailDialog tenantId={tenantId} item={openCase} onClose={onClose} />

			<CreateCaseDialog
				tenantId={tenantId}
				open={isCreating}
				onOpenChange={setIsCreating}
				onCreated={(created) => {
					setPage(1);
					onOpen(created.case_id);
				}}
			/>
		</div>
	);
}
