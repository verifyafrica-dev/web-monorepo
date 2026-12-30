import { Link } from "@tanstack/react-router";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import type {
	TmBillingSummary,
	TmCurrentPlan,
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
import { Progress } from "@verifyafrica/ui/components/ui/progress";
import { Skeleton } from "@verifyafrica/ui/components/ui/skeleton";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
	useChooseTmPlanV2Mutation,
	useTmBillingV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";

const CONTACT_SALES_HREF =
	"mailto:support@verifyafrica.io?subject=Custom%20transaction%20monitoring%20plan";

function formatAmount(amount: string, currency: string | null) {
	const value = Number(amount);
	if (Number.isNaN(value)) return amount;
	try {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: currency ?? "USD",
			minimumFractionDigits: 2,
			maximumFractionDigits: 4,
		}).format(value);
	} catch {
		return `${amount} ${currency ?? ""}`.trim();
	}
}

function formatCount(value: number) {
	return value.toLocaleString("en-US");
}

function formatDate(iso: string) {
	return new Date(iso).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border p-3">
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="text-xl font-semibold tabular-nums">{value}</dd>
		</div>
	);
}

/** The plan the client is on and its usage, the plans to choose from, and the wallet that pays for them. */
export function BillingCard({ tenantId }: { tenantId: string }) {
	const query = useTmBillingV2Query(tenantId);

	if (query.isPending) {
		return <Skeleton className="h-48 w-full rounded-xl" />;
	}
	if (query.isError || !query.data) {
		return null;
	}
	return <BillingBody billing={query.data} tenantId={tenantId} />;
}

function BillingBody({
	billing,
	tenantId,
}: {
	billing: TmBillingSummary;
	tenantId: string;
}) {
	const plan = billing.plan;
	const cardRef = useRef<HTMLDivElement>(null);

	// Plan emails link to #billing, which only exists once this card has loaded.
	useEffect(() => {
		if (window.location.hash === "#billing") {
			cardRef.current?.scrollIntoView({ block: "start" });
		}
	}, []);

	const perScore = billing.price
		? formatAmount(billing.price.amount, billing.price.currency)
		: null;

	return (
		<Card ref={cardRef} id="billing" className="scroll-mt-20">
			<CardHeader>
				<CardTitle>Billing</CardTitle>
				<CardDescription>
					Your plan includes a number of scored transactions each month. Scores
					past it are charged to your wallet. Repeating a request with the same
					client reference is never counted or charged twice.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-5">
				{!billing.billing_enabled && (
					<p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
						Billing is switched off here, so scoring is not charged.
					</p>
				)}

				<dl className="grid gap-3 sm:grid-cols-3">
					<Stat label="Plan" value={plan ? plan.name : "No plan"} />
					<Stat
						label="Scored this month"
						value={
							plan
								? plan.monthly_allowance === null
									? formatCount(plan.used)
									: `${formatCount(plan.used)} of ${formatCount(plan.monthly_allowance)}`
								: "-"
						}
					/>
					<Stat
						label="Wallet balance"
						value={formatAmount(
							billing.wallet_balance,
							billing.wallet_currency,
						)}
					/>
				</dl>

				{plan ? (
					<PlanUsage plan={plan} />
				) : (
					<p className="text-sm text-muted-foreground">
						{perScore
							? `You are not on a plan, so each scored transaction is charged to your wallet at ${perScore}. Choose a plan below to include a monthly number of scores.`
							: "You are not on a plan, and no price per score is set up, so transactions cannot be scored. Choose a plan below or contact us."}
					</p>
				)}

				{plan?.assigned_by_staff && (
					<p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
						VerifyAfrica set up this plan for you.{" "}
						<a
							href={CONTACT_SALES_HREF}
							className="underline underline-offset-2"
						>
							Contact us
						</a>{" "}
						to change it.
					</p>
				)}

				{billing.billing_enabled &&
					!plan?.assigned_by_staff &&
					billing.plans.length > 0 && (
						<ChoosePlan
							tenantId={tenantId}
							plans={billing.plans}
							current={plan}
							walletBalance={billing.wallet_balance}
							walletCurrency={billing.wallet_currency}
						/>
					)}

				<p className="text-sm text-muted-foreground">
					Top up your wallet on the{" "}
					<Link to="/app/billing" className="underline underline-offset-2">
						Billing
					</Link>{" "}
					page.
				</p>
			</CardContent>
		</Card>
	);
}

function PlanUsage({ plan }: { plan: TmCurrentPlan }) {
	const allowance = plan.monthly_allowance;
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-baseline justify-between gap-3 text-sm">
				<span className="font-medium tabular-nums">
					{allowance === null
						? `${formatCount(plan.used)} scored this month, unlimited plan`
						: `${formatCount(plan.remaining ?? 0)} of ${formatCount(allowance)} scores left this month`}
				</span>
				<span className="text-xs text-muted-foreground">
					{plan.usage_resets_at < plan.period_end &&
						`Count restarts ${formatDate(plan.usage_resets_at)}. `}
					Plan ends {formatDate(plan.period_end)}
				</span>
			</div>
			{allowance !== null && (
				<Progress
					value={Math.max(0, ((plan.remaining ?? 0) / allowance) * 100)}
				/>
			)}
			{plan.over_allowance > 0 && (
				<p className="text-xs text-muted-foreground">
					{formatCount(plan.over_allowance)} scores past your allowance, charged{" "}
					{formatAmount(plan.overage_price, plan.currency)} each from your
					wallet.
				</p>
			)}
		</div>
	);
}

function planSummary(plan: TmPlan) {
	return plan.monthly_allowance === null
		? "Unlimited scored transactions a month"
		: `${formatCount(plan.monthly_allowance)} scored transactions a month`;
}

function ChoosePlan({
	tenantId,
	plans,
	current,
	walletBalance,
	walletCurrency,
}: {
	tenantId: string;
	plans: TmPlan[];
	current: TmCurrentPlan | null;
	walletBalance: string;
	walletCurrency: string | null;
}) {
	const [selected, setSelected] = useState<TmPlan | null>(null);
	// Separate from `selected`, so the dialog keeps its text while it closes.
	const [confirming, setConfirming] = useState(false);
	const chooseMutation = useChooseTmPlanV2Mutation(tenantId);

	function confirmChoice() {
		if (!selected) return;
		const chosen = selected;
		chooseMutation.mutate(chosen.plan_id, {
			onSuccess: () => {
				toast.success(`You are now on the ${chosen.name} plan`);
				setConfirming(false);
			},
			onError: (error) => {
				toast.error(getV2ErrorMessage(error, "Could not start this plan."));
				setConfirming(false);
			},
		});
	}

	return (
		<div className="flex flex-col gap-3 border-t pt-5">
			<div className="flex flex-col gap-1">
				<h3 className="text-sm font-semibold">Plans</h3>
				<p className="text-sm text-muted-foreground">
					{current &&
						`You can renew your ${current.name} plan now, or switch to another once it ends on ${formatDate(current.period_end)}. `}
					The monthly fee is taken from your wallet (
					{formatAmount(walletBalance, walletCurrency)} available) and covers 30
					days.
				</p>
			</div>
			<ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{plans.map((plan) => {
					const isCurrent = current?.plan_id === plan.plan_id;
					return (
						<li
							key={plan.plan_id}
							aria-current={isCurrent ? "true" : undefined}
							className={cn(
								"flex flex-col gap-2 rounded-lg border p-3",
								isCurrent && "border-secondary bg-secondary/5",
							)}
						>
							<div className="flex min-h-5 items-center justify-between gap-2">
								<span className="text-sm font-medium">{plan.name}</span>
								{isCurrent && <Badge variant="secondary">Current plan</Badge>}
							</div>
							{plan.is_self_serve ? (
								<span className="text-xl font-semibold tabular-nums">
									{formatAmount(plan.monthly_price, plan.currency)}
									<span className="text-xs font-normal text-muted-foreground">
										{" "}
										/ month
									</span>
								</span>
							) : (
								<span className="text-xl font-semibold">Custom price</span>
							)}
							<span className="text-xs text-muted-foreground">
								{planSummary(plan)}
								{plan.is_self_serve && Number(plan.overage_price) > 0
									? `, then ${formatAmount(plan.overage_price, plan.currency)} per extra score`
									: ""}
							</span>
							{plan.is_self_serve ? (
								<Button
									size="sm"
									className="mt-auto"
									variant={isCurrent || !current ? "default" : "outline"}
									disabled={!!current && !isCurrent}
									onClick={() => {
										setSelected(plan);
										setConfirming(true);
									}}
								>
									{isCurrent
										? "Renew plan"
										: current
											? "Switch plan"
											: "Choose plan"}
								</Button>
							) : (
								<Button size="sm" variant="outline" className="mt-auto" asChild>
									<a href={CONTACT_SALES_HREF}>Contact sales</a>
								</Button>
							)}
						</li>
					);
				})}
			</ul>

			<AlertDialog
				open={confirming}
				onOpenChange={(open) => {
					if (!open && !chooseMutation.isPending) setConfirming(false);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							{current ? "Renew" : "Start"} the {selected?.name} plan?
						</AlertDialogTitle>
						<AlertDialogDescription>
							{selected
								? `${formatAmount(selected.monthly_price, selected.currency)} will be taken from your wallet and covers 30 days from today. ${
										current
											? "Your plan restarts straight away, with no refund for unused time, and your monthly count starts again."
											: ""
									}`
								: null}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={chooseMutation.isPending}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							disabled={chooseMutation.isPending}
							onClick={(event) => {
								// Keep the dialog open until the payment finishes.
								event.preventDefault();
								confirmChoice();
							}}
						>
							{chooseMutation.isPending ? "Starting…" : "Confirm"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
