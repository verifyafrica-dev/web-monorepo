import { ArrowDownIcon, ArrowUpIcon } from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import type {
	TmAdminSubscriptionData,
	TmPlan,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@verifyafrica/ui/components/ui/alert-dialog";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@verifyafrica/ui/components/ui/card";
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
import { TablePagination } from "@verifyafrica/ui/components/ui-extended/table-pagination";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useState } from "react";
import { toast } from "sonner";
import {
	useAssignTmPlanV2Mutation,
	useRemoveTmPlanV2Mutation,
	useTmAdminSubscriptionV2Query,
	useTmPlanHistoryV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";

const HISTORY_PAGE_SIZE = 10;

function formatDate(iso: string) {
	return new Date(iso).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

function formatAmount(amount: string, currency: string) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 2,
		maximumFractionDigits: 4,
	}).format(Number(amount));
}

/** YYYY-MM-DD in local time, `days` from today. */
function dateInput(days: number) {
	const date = new Date();
	date.setDate(date.getDate() + days);
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

/** The client's transaction monitoring plan, and the way staff assign one (for example Custom). */
export function TenantTmPlanCard({
	tenantId,
	tenantName,
}: {
	tenantId: string;
	tenantName: string;
}) {
	const query = useTmAdminSubscriptionV2Query(tenantId);
	const [isOpen, setIsOpen] = useState(false);
	const [isRemoving, setIsRemoving] = useState(false);
	const removeMutation = useRemoveTmPlanV2Mutation(tenantId);
	const subscription = query.data?.subscription;

	function removePlan() {
		removeMutation.mutate(undefined, {
			onSuccess: () => {
				toast.success(`Plan removed from ${tenantName}`);
				setIsRemoving(false);
			},
			onError: (error) => {
				toast.error(getV2ErrorMessage(error, "Could not remove the plan."));
				setIsRemoving(false);
			},
		});
	}

	return (
		<Card>
			<CardHeader className="flex flex-row items-center justify-between gap-4">
				<div className="space-y-1">
					<CardTitle className="font-semibold">
						Transaction Monitoring plan
					</CardTitle>
					<CardDescription>
						Clients choose Standard, Business or Enterprise themselves. Assign a
						Custom plan here.
					</CardDescription>
				</div>
				<div className="flex gap-2">
					{subscription && (
						<Button
							size="sm"
							variant="outline"
							onClick={() => setIsRemoving(true)}
						>
							Remove plan
						</Button>
					)}
					<Button
						size="sm"
						disabled={!query.data}
						onClick={() => setIsOpen(true)}
					>
						Assign plan
					</Button>
				</div>
			</CardHeader>
			<CardContent>
				{query.isPending ? (
					<Skeleton className="h-10 w-full" />
				) : query.isError ? (
					<p className="text-sm text-muted-foreground">
						{getV2ErrorMessage(query.error, "Could not load the plan.")}
					</p>
				) : subscription ? (
					<div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
						<span className="font-semibold">{subscription.name}</span>
						<Badge variant={subscription.is_current ? "default" : "secondary"}>
							{subscription.is_current ? "Active" : "Ended"}
						</Badge>
						<span className="text-muted-foreground tabular-nums">
							{subscription.used.toLocaleString("en-US")}
							{subscription.monthly_allowance === null
								? " scored (unlimited)"
								: ` of ${subscription.monthly_allowance.toLocaleString("en-US")} scored this month`}
						</span>
						<span className="text-muted-foreground">
							{formatDate(subscription.period_start)} to{" "}
							{formatDate(subscription.period_end)}
						</span>
						<span className="text-muted-foreground tabular-nums">
							{formatAmount(subscription.price_paid, subscription.currency)} a
							month
						</span>
					</div>
				) : (
					<p className="text-sm text-muted-foreground">
						No plan. Scores are charged one by one from the wallet.
					</p>
				)}
				{query.data && !query.data.fallback_price && (
					<p
						role="alert"
						className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
					>
						No per-score price is set up for this client, so scoring stops when
						they are not on a plan.
					</p>
				)}
				<PlanHistory key={tenantId} tenantId={tenantId} />
			</CardContent>

			<AlertDialog
				open={isRemoving}
				onOpenChange={(open) => {
					if (!open && !removeMutation.isPending) setIsRemoving(false);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Remove the {subscription?.name} plan from {tenantName}?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Their scores will be charged one by one from their wallet straight
							away. Nothing already paid is refunded.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={removeMutation.isPending}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							disabled={removeMutation.isPending}
							onClick={(event) => {
								// Keep the dialog open until the request finishes.
								event.preventDefault();
								removePlan();
							}}
						>
							{removeMutation.isPending ? "Removing…" : "Remove plan"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			{isOpen && query.data && (
				<AssignPlanDialog
					tenantId={tenantId}
					tenantName={tenantName}
					data={query.data}
					onClose={() => setIsOpen(false)}
				/>
			)}
		</Card>
	);
}

/** What changed, when and by whom, for settling invoice questions. */
function PlanHistory({ tenantId }: { tenantId: string }) {
	const [page, setPage] = useState(1);
	const [order, setOrder] = useState<"asc" | "desc">("desc");
	const query = useTmPlanHistoryV2Query(tenantId, {
		page,
		per_page: HISTORY_PAGE_SIZE,
		order,
	});

	function toggleOrder() {
		setOrder(order === "desc" ? "asc" : "desc");
		setPage(1);
	}

	if (query.isSuccess && query.data.count === 0) return null;

	return (
		<section className="mt-6 flex flex-col gap-3">
			<h3 className="text-sm font-semibold">Plan history</h3>
			{query.isPending ? (
				<Skeleton className="h-32 w-full" />
			) : query.isError ? (
				<p className="text-sm text-muted-foreground">
					{getV2ErrorMessage(query.error, "Could not load the plan history.")}
				</p>
			) : (
				<div className="overflow-hidden rounded-lg border">
					<Table
						className={cn(query.isPlaceholderData && "opacity-60")}
						aria-busy={query.isPlaceholderData}
					>
						<TableHeader>
							<TableRow className="hover:bg-transparent">
								<TableHead
									className="pl-4 sm:pl-6"
									aria-sort={order === "desc" ? "descending" : "ascending"}
								>
									<Button
										variant="ghost"
										size="sm"
										className="-ml-3"
										title={
											order === "desc"
												? "Newest first. Show oldest first"
												: "Oldest first. Show newest first"
										}
										onClick={toggleOrder}
									>
										Date
										<span className="flex" aria-hidden="true">
											<ArrowUpIcon
												className={cn(
													"size-3.5",
													order !== "asc" && "opacity-30",
												)}
											/>
											<ArrowDownIcon
												className={cn(
													"-ml-1 size-3.5",
													order !== "desc" && "opacity-30",
												)}
											/>
										</span>
									</Button>
								</TableHead>
								<TableHead>Change</TableHead>
								<TableHead>Plan</TableHead>
								<TableHead className="text-right">Monthly price</TableHead>
								<TableHead className="text-right">Scored</TableHead>
								<TableHead>Period</TableHead>
								<TableHead className="pr-4 sm:pr-6">By</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{query.data.history.map((entry) => (
								<TableRow key={entry.id}>
									<TableCell className="pl-4 sm:pl-6">
										{formatDate(entry.created_at)}
									</TableCell>
									<TableCell>{entry.label}</TableCell>
									<TableCell className="font-medium">
										{entry.plan_name}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{formatAmount(entry.monthly_price, entry.currency)}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{entry.used.toLocaleString("en-US")}
									</TableCell>
									<TableCell>
										{formatDate(entry.period_start)} to{" "}
										{formatDate(entry.period_end)}
									</TableCell>
									<TableCell className="pr-4 text-muted-foreground sm:pr-6">
										{entry.by || "System"}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
					<TablePagination
						page={page}
						pageSize={HISTORY_PAGE_SIZE}
						total={query.data.count}
						onPageChange={setPage}
					/>
				</div>
			)}
		</section>
	);
}

/** What the client pays on the chosen plan, following the agreed price and end date as they change. */
function PlanCostSummary({
	plan,
	allowance,
	overagePrice,
	agreedPrice,
	endDate,
}: {
	plan: TmPlan;
	allowance: number | null;
	overagePrice: string;
	agreedPrice: string;
	endDate: string;
}) {
	const until = endDate
		? `until ${formatDate(`${endDate}T23:59:59`)}`
		: "until the end date";
	const needsPrice = !agreedPrice && Number(plan.monthly_price) === 0;

	return (
		<div
			aria-live="polite"
			className="flex flex-col gap-1 rounded-lg border bg-muted/50 p-3 text-sm"
		>
			<p className="font-medium">
				{needsPrice
					? "No set fee. Enter the agreed monthly price below."
					: `Client pays ${formatAmount(agreedPrice || plan.monthly_price, plan.currency)} a month ${until}`}
			</p>
			<p className="text-muted-foreground">
				{allowance === null
					? `Includes unlimited scored transactions ${until}.`
					: `Includes ${allowance.toLocaleString("en-US")} scored transactions a month. The count restarts every 30 days.`}
			</p>
			{allowance !== null && (
				<p className="text-muted-foreground">
					{Number(overagePrice) > 0
						? `Each extra score costs ${formatAmount(overagePrice, plan.currency)}, taken from their wallet.`
						: "Extra scores are free."}
				</p>
			)}
		</div>
	);
}

function AssignPlanDialog({
	tenantId,
	tenantName,
	data,
	onClose,
}: {
	tenantId: string;
	tenantName: string;
	data: TmAdminSubscriptionData;
	onClose: () => void;
}) {
	const custom = data.plans.find((plan) => !plan.is_self_serve);
	const [planId, setPlanId] = useState(
		custom?.plan_id ?? data.plans[0]?.plan_id ?? "",
	);
	const [endDate, setEndDate] = useState(() => dateInput(30));
	const [price, setPrice] = useState("");
	const [limit, setLimit] = useState("");
	const [extraPrice, setExtraPrice] = useState("");
	const mutation = useAssignTmPlanV2Mutation(tenantId);
	const selectedPlan = data.plans.find((plan) => plan.plan_id === planId);
	// Only a plan staff assign has terms to agree; the others are sold as they are.
	const hasOwnTerms = selectedPlan?.is_self_serve === false;
	const ownLimit = hasOwnTerms && limit.trim() ? Number(limit) : undefined;
	const ownExtraPrice =
		ownLimit !== undefined && extraPrice.trim() ? extraPrice.trim() : undefined;

	function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		mutation.mutate(
			{
				plan_id: planId,
				// The plan runs to the end of the chosen day.
				period_end: new Date(`${endDate}T23:59:59`).toISOString(),
				...(price.trim() ? { price_paid: price.trim() } : {}),
				monthly_allowance: ownLimit,
				overage_price: ownExtraPrice,
			},
			{
				onSuccess: () => {
					toast.success(`Plan assigned to ${tenantName}`);
					onClose();
				},
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Could not assign the plan.")),
			},
		);
	}

	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !mutation.isPending) onClose();
			}}
		>
			<DialogContent className="max-h-[90dvh] overflow-y-auto">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<DialogHeader>
						<DialogTitle>Assign a plan to {tenantName}</DialogTitle>
						<DialogDescription>
							The plan starts now and replaces any current one, and the count of
							scores starts again. No money is taken from the wallet, so invoice
							the client separately.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-assign-plan">Plan</Label>
						<Select value={planId} onValueChange={setPlanId}>
							<SelectTrigger id="tm-assign-plan" className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{data.plans.map((plan) => (
									<SelectItem key={plan.plan_id} value={plan.plan_id}>
										{plan.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{selectedPlan && (
							<PlanCostSummary
								plan={selectedPlan}
								allowance={ownLimit ?? selectedPlan.monthly_allowance}
								overagePrice={ownExtraPrice ?? selectedPlan.overage_price}
								agreedPrice={price.trim()}
								endDate={endDate}
							/>
						)}
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-assign-end">Ends on</Label>
						<Input
							id="tm-assign-end"
							type="date"
							required
							min={dateInput(1)}
							value={endDate}
							onChange={(event) => setEndDate(event.target.value)}
						/>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-assign-price">
							Agreed monthly price (USD, optional)
						</Label>
						<Input
							id="tm-assign-price"
							type="number"
							min="0"
							step="0.01"
							value={price}
							placeholder="Leave empty to use the plan's monthly fee"
							onChange={(event) => setPrice(event.target.value)}
						/>
					</div>
					{hasOwnTerms && (
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="tm-assign-limit">Scores a month</Label>
								<Input
									id="tm-assign-limit"
									type="number"
									min="1"
									step="1"
									value={limit}
									placeholder="Empty: unlimited"
									onChange={(event) => setLimit(event.target.value)}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="tm-assign-extra">Price per extra score</Label>
								<Input
									id="tm-assign-extra"
									type="number"
									min="0"
									step="0.01"
									value={extraPrice}
									disabled={!limit.trim()}
									placeholder="Empty: free"
									onChange={(event) => setExtraPrice(event.target.value)}
								/>
							</div>
						</div>
					)}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							disabled={mutation.isPending}
							onClick={onClose}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={mutation.isPending || !planId}>
							{mutation.isPending ? "Assigning…" : "Assign plan"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
