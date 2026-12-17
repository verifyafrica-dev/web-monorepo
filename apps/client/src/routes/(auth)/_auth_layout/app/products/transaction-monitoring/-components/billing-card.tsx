import { Link } from "@tanstack/react-router";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import type {
	TmBillingPack,
	TmBillingSummary,
	TmPackOffer,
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
import { useState } from "react";
import { toast } from "sonner";
import {
	useBuyTmCheckPackV2Mutation,
	useTmBillingV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";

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

/** What a scored transaction costs, the prepaid check bundles left, and the wallet that pays when none are. */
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
	const price = billing.price
		? formatAmount(billing.price.amount, billing.price.currency)
		: "Not set up";

	return (
		<Card>
			<CardHeader>
				<CardTitle>Billing</CardTitle>
				<CardDescription>
					Each scored transaction uses one check from a bundle. When no bundle
					checks are left, it is charged to your wallet at the price below.
					Repeating a request with the same client reference is never charged
					twice.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-5">
				{!billing.billing_enabled && (
					<p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
						Billing is switched off here, so scoring is not charged.
					</p>
				)}

				<dl className="grid gap-3 sm:grid-cols-3">
					<Stat label="Price per scored transaction" value={price} />
					<Stat
						label="Checks left in bundles"
						value={billing.checks_remaining.toLocaleString("en-US")}
					/>
					<Stat
						label="Wallet balance"
						value={formatAmount(
							billing.wallet_balance,
							billing.wallet_currency,
						)}
					/>
				</dl>

				{billing.packs.length > 0 ? (
					<ChecksLeft
						packs={billing.packs}
						remaining={billing.checks_remaining}
					/>
				) : (
					<p className="text-sm text-muted-foreground">
						You have no check bundles. Scores are charged to your wallet. Need a
						bundle of checks? Contact VerifyAfrica.
					</p>
				)}

				{billing.billing_enabled && billing.offers.length > 0 && (
					<BuyChecks
						tenantId={tenantId}
						offers={billing.offers}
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

/** All usable bundles added together, with a note for any checks that expire. */
function ChecksLeft({
	packs,
	remaining,
}: {
	packs: TmBillingPack[];
	remaining: number;
}) {
	const total = packs.reduce((sum, pack) => sum + pack.quantity, 0);
	const expiringByDate = new Map<string, number>();
	for (const pack of packs) {
		if (!pack.expires_at) continue;
		expiringByDate.set(
			pack.expires_at,
			(expiringByDate.get(pack.expires_at) ?? 0) + pack.remaining,
		);
	}
	const expiring = [...expiringByDate.entries()].sort(([a], [b]) =>
		a.localeCompare(b),
	);

	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-baseline justify-between gap-3 text-sm">
				<span className="font-medium tabular-nums">
					{remaining.toLocaleString("en-US")} of {total.toLocaleString("en-US")}{" "}
					checks left
				</span>
				{expiring.length === 0 && (
					<span className="text-xs text-muted-foreground">Does not expire</span>
				)}
			</div>
			<Progress value={total > 0 ? (remaining / total) * 100 : 0} />
			{expiring.length > 0 && (
				<ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
					{expiring.map(([date, count]) => (
						<li key={date}>
							{count.toLocaleString("en-US")} expire on {formatDate(date)}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

function BuyChecks({
	tenantId,
	offers,
	walletBalance,
	walletCurrency,
}: {
	tenantId: string;
	offers: TmPackOffer[];
	walletBalance: string;
	walletCurrency: string | null;
}) {
	const [selected, setSelected] = useState<TmPackOffer | null>(null);
	const buyMutation = useBuyTmCheckPackV2Mutation(tenantId);

	function confirmPurchase() {
		if (!selected) return;
		const bought = selected;
		buyMutation.mutate(bought.offer_id, {
			onSuccess: () => {
				toast.success(
					`${bought.quantity.toLocaleString("en-US")} checks added to your account`,
				);
				setSelected(null);
			},
			onError: (error) => {
				toast.error(getV2ErrorMessage(error, "Could not buy this bundle."));
				setSelected(null);
			},
		});
	}

	return (
		<div className="flex flex-col gap-3 border-t pt-5">
			<div className="flex flex-col gap-1">
				<h3 className="text-sm font-semibold">Buy checks</h3>
				<p className="text-sm text-muted-foreground">
					Buy a bundle and pay from your wallet (
					{formatAmount(walletBalance, walletCurrency)} available).
				</p>
			</div>
			<ul className="grid gap-3 sm:grid-cols-3">
				{offers.map((offer) => (
					<li
						key={offer.offer_id}
						className="flex flex-col gap-2 rounded-lg border p-3"
					>
						<span className="text-sm font-medium">{offer.name}</span>
						<span className="text-xl font-semibold tabular-nums">
							{formatAmount(offer.price, offer.currency)}
						</span>
						<span className="text-xs text-muted-foreground">
							{formatAmount(
								String(Number(offer.price) / offer.quantity),
								offer.currency,
							)}{" "}
							per check
							{offer.expires_after_days
								? ` · expires after ${offer.expires_after_days} days`
								: ""}
						</span>
						<Button
							size="sm"
							variant="outline"
							onClick={() => setSelected(offer)}
						>
							Buy
						</Button>
					</li>
				))}
			</ul>

			<AlertDialog
				open={selected !== null}
				onOpenChange={(open) => {
					if (!open && !buyMutation.isPending) setSelected(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Buy {selected?.quantity.toLocaleString("en-US")} checks?
						</AlertDialogTitle>
						<AlertDialogDescription>
							{selected
								? `${formatAmount(selected.price, selected.currency)} will be taken from your wallet. The checks are added to your account straight away.`
								: null}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={buyMutation.isPending}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							disabled={buyMutation.isPending}
							onClick={(event) => {
								// Keep the dialog open until the purchase finishes.
								event.preventDefault();
								confirmPurchase();
							}}
						>
							{buyMutation.isPending ? "Buying…" : "Confirm purchase"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
