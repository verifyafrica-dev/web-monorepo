import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_CASE_PRIORITIES,
	type TmCase,
	type TmCasePriority,
	type TmCaseStatus,
	type TmUpdateCasePayload,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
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
import { Textarea } from "@verifyafrica/ui/components/ui/textarea";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useState } from "react";
import { toast } from "sonner";
import {
	useTmCaseV2Query,
	useUpdateTmCaseV2Mutation,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	CASE_PRIORITY_BADGE_CLASS,
	CASE_STATUS_BADGE_CLASS,
	formatAmount,
	formatCaseStatus,
	formatDateTime,
	formatSlaDue,
	isValidAssignee,
	titleCase,
	VERDICT_BADGE_CLASS,
} from "../-data";
import { CaseReports } from "./case-reports";
import { toastUpdated } from "./sync-toast";

interface CaseDetailDialogProps {
	tenantId: string;
	/** Case from the list; shown immediately while the detail request loads. */
	item: TmCase | null;
	onClose: () => void;
}

export function CaseDetailDialog({
	tenantId,
	item,
	onClose,
}: CaseDetailDialogProps) {
	return (
		<Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-w-2xl">
				{item && (
					<CaseDetailBody
						key={item.case_id}
						tenantId={tenantId}
						listItem={item}
					/>
				)}
			</DialogContent>
		</Dialog>
	);
}

function CaseDetailBody({
	tenantId,
	listItem,
}: {
	tenantId: string;
	listItem: TmCase;
}) {
	const caseQuery = useTmCaseV2Query(tenantId, listItem.case_id);
	const updateMutation = useUpdateTmCaseV2Mutation(tenantId);
	const item = caseQuery.data ?? listItem;
	const transactions = new Map(
		caseQuery.data?.transactions?.map((entry) => [entry.transaction_id, entry]),
	);

	// Null until edited, so values that arrive with the detail request show up.
	const [priorityEdit, setPriority] = useState<TmCasePriority | null>(null);
	const [assigneeEdit, setAssignee] = useState<string | null>(null);
	const [summaryEdit, setSummary] = useState<string | null>(null);
	const priority = priorityEdit ?? item.priority;
	const assignee = assigneeEdit ?? item.assignee ?? "";
	const summary = summaryEdit ?? item.summary ?? "";
	const [newTransactionId, setNewTransactionId] = useState("");
	const [hasFiledReport, setHasFiledReport] = useState(false);

	const assigneeInvalid = !isValidAssignee(assignee);
	const trimmedTransactionId = newTransactionId.trim();

	function buildEditPayload(): TmUpdateCasePayload {
		return {
			...(priority !== item.priority ? { priority } : {}),
			...(assignee.trim() !== (item.assignee ?? "")
				? { assignee: assignee.trim() }
				: {}),
			...(summary !== (item.summary ?? "") ? { summary } : {}),
			...(trimmedTransactionId &&
			!item.transaction_ids.includes(trimmedTransactionId)
				? { add_transaction_ids: [trimmedTransactionId] }
				: {}),
		};
	}

	const editPayload = buildEditPayload();
	const isDirty = Object.keys(editPayload).length > 0;

	function handleSave() {
		if (!isDirty || assigneeInvalid) return;
		updateMutation.mutate(
			{ caseId: item.case_id, payload: editPayload },
			{
				onSuccess: (result) => {
					setNewTransactionId("");
					toastUpdated("Case updated", result);
				},
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to update case.")),
			},
		);
	}

	function handleStatus(status: TmCaseStatus) {
		updateMutation.mutate(
			{ caseId: item.case_id, payload: { status } },
			{
				onSuccess: (result) =>
					toastUpdated(`Case moved to ${formatCaseStatus(status)}`, result),
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to update case.")),
			},
		);
	}

	return (
		<>
			<DialogHeader>
				<DialogTitle>{item.title}</DialogTitle>
				<DialogDescription className="flex flex-wrap items-center gap-2">
					<Badge
						variant="outline"
						className={cn(CASE_STATUS_BADGE_CLASS[item.status])}
					>
						{formatCaseStatus(item.status)}
					</Badge>
					<span className="font-mono text-xs">{item.case_id}</span>
				</DialogDescription>
			</DialogHeader>

			<div className="flex max-h-[65vh] flex-col gap-6 overflow-y-auto px-0.5 text-sm">
				<dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
					<Field label="Amount at risk">
						{formatAmount(item.amount_at_risk)}
					</Field>
					<Field label="Suspect">{item.suspect_ref ?? "—"}</Field>
					<Field label="SLA due">{formatSlaDue(item.sla_due)}</Field>
					<Field label="Opened">{formatDateTime(item.created_at)}</Field>
				</dl>

				<section className="flex flex-col gap-3">
					<h3 className="text-sm font-semibold">Status</h3>
					{item.allowed_next_statuses.length > 0 ? (
						<div className="flex flex-wrap items-center gap-2">
							{/* Only transitions the backend will accept. */}
							{item.allowed_next_statuses.map((status) => (
								<Button
									key={status}
									type="button"
									size="sm"
									variant="outline"
									disabled={
										updateMutation.isPending ||
										(status === "sar_filed" && !hasFiledReport)
									}
									onClick={() => handleStatus(status)}
								>
									Move to {formatCaseStatus(status)}
								</Button>
							))}
						</div>
					) : (
						<p className="text-xs text-muted-foreground">
							No further status changes are available.
						</p>
					)}
					{item.allowed_next_statuses.includes("sar_filed") && (
						<p className="text-xs text-muted-foreground">
							{hasFiledReport
								? "A report is filed, so this case can be marked SAR filed."
								: "SAR filed becomes available once a report below has been filed with the regulator."}
						</p>
					)}
				</section>

				<section className="flex flex-col gap-4">
					<h3 className="text-sm font-semibold">Details</h3>
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="tm-case-edit-priority">Priority</Label>
							<Select
								value={priority}
								onValueChange={(value) => setPriority(value as TmCasePriority)}
							>
								<SelectTrigger id="tm-case-edit-priority" className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{TM_CASE_PRIORITIES.map((value) => (
										<SelectItem key={value} value={value}>
											{titleCase(value)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Badge
								variant="outline"
								className={cn(
									"w-fit",
									CASE_PRIORITY_BADGE_CLASS[item.priority],
								)}
							>
								Current: {titleCase(item.priority)}
							</Badge>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="tm-case-edit-assignee">Assignee email</Label>
							<Input
								id="tm-case-edit-assignee"
								type="email"
								value={assignee}
								aria-invalid={assigneeInvalid}
								placeholder="analyst@company.com"
								onChange={(event) => setAssignee(event.target.value)}
							/>
							{assigneeInvalid && (
								<p className="text-xs text-destructive">
									Enter a valid email address.
								</p>
							)}
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-case-edit-summary">Summary</Label>
						<Textarea
							id="tm-case-edit-summary"
							rows={3}
							value={summary}
							onChange={(event) => setSummary(event.target.value)}
						/>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-case-edit-tx">
							Linked transactions ({item.transaction_ids.length})
						</Label>
						{item.transaction_ids.length > 0 ? (
							<ul className="flex max-h-56 flex-col divide-y overflow-y-auto rounded-lg border text-xs">
								{item.transaction_ids.map((id) => {
									const scored = transactions.get(id);
									return (
										<li key={id} className="flex flex-col gap-1 p-2">
											<p className="truncate font-mono">{id}</p>
											{scored && (
												<>
													<div className="flex flex-wrap items-center gap-2">
														<Badge
															variant="outline"
															className={cn(
																VERDICT_BADGE_CLASS[scored.verdict],
															)}
														>
															{titleCase(scored.verdict)}
														</Badge>
														<span>
															{formatAmount(scored.amount)} {scored.currency}
														</span>
														<span className="text-muted-foreground">
															Score {scored.overall_score ?? "—"}
															{scored.customer_ref
																? ` · ${scored.customer_ref}`
																: ""}
															{` · ${formatDateTime(scored.scored_at)}`}
														</span>
													</div>
													{scored.reasons.length > 0 && (
														<p className="text-muted-foreground">
															{scored.reasons
																.map((reason) => reason.signal)
																.join("; ")}
														</p>
													)}
												</>
											)}
										</li>
									);
								})}
							</ul>
						) : (
							<p className="text-xs text-muted-foreground">
								No transactions linked yet.
							</p>
						)}
						<Input
							id="tm-case-edit-tx"
							value={newTransactionId}
							placeholder="Link another transaction ID"
							onChange={(event) => setNewTransactionId(event.target.value)}
						/>
					</div>

					<div>
						<Button
							type="button"
							size="sm"
							disabled={!isDirty || assigneeInvalid || updateMutation.isPending}
							onClick={handleSave}
						>
							{updateMutation.isPending ? "Saving…" : "Save changes"}
						</Button>
					</div>
				</section>

				<CaseReports
					tenantId={tenantId}
					caseId={item.case_id}
					onFiledChange={setHasFiledReport}
				/>
			</div>
		</>
	);
}

function Field({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="font-medium">{children}</dd>
		</div>
	);
}
