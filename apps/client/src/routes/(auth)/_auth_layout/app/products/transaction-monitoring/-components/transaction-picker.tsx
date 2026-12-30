import { XIcon } from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Checkbox } from "@verifyafrica/ui/components/ui/checkbox";
import { Input } from "@verifyafrica/ui/components/ui/input";
import { Label } from "@verifyafrica/ui/components/ui/label";
import { Skeleton } from "@verifyafrica/ui/components/ui/skeleton";
import { useDebouncedValue } from "@verifyafrica/ui/hooks/use-debounced-value";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useState } from "react";
import { useTmScoresV2Query } from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	formatAmount,
	formatDateTime,
	titleCase,
	VERDICT_BADGE_CLASS,
} from "../-data";

const RESULTS = 10;

/** Search the organization's scored transactions and tick the ones a case is about. */
export function TransactionPicker({
	tenantId,
	selected,
	onChange,
}: {
	tenantId: string;
	selected: string[];
	onChange: (ids: string[]) => void;
}) {
	const [search, setSearch] = useState("");
	const q = useDebouncedValue(search.trim(), 300);
	const query = useTmScoresV2Query(tenantId, {
		page: 1,
		per_page: RESULTS,
		...(q ? { q } : {}),
	});
	const transactions = query.data?.scores ?? [];
	const total = query.data?.count ?? 0;

	function toggle(id: string) {
		onChange(
			selected.includes(id)
				? selected.filter((item) => item !== id)
				: [...selected, id],
		);
	}

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor="tm-case-transactions">
				Transactions (optional)
				{selected.length > 0 && (
					<span className="font-normal text-muted-foreground">
						{selected.length} selected
					</span>
				)}
			</Label>

			<Input
				id="tm-case-transactions"
				type="search"
				value={search}
				placeholder="Search by transaction ID, reference or customer"
				onChange={(event) => setSearch(event.target.value)}
				onKeyDown={(event) => {
					// Enter searches; it must not submit the case.
					if (event.key === "Enter") event.preventDefault();
				}}
			/>

			{query.isPending ? (
				<Skeleton className="h-32 rounded-lg" />
			) : query.isError ? (
				<p className="text-xs text-destructive">
					{getV2ErrorMessage(query.error, "Unable to load transactions.")}
				</p>
			) : transactions.length === 0 ? (
				<p className="rounded-lg border p-3 text-xs text-muted-foreground">
					{q
						? "No transactions match your search."
						: "No transactions have been scored yet."}
				</p>
			) : (
				<ul className="max-h-48 divide-y overflow-y-auto rounded-lg border">
					{transactions.map((item) => {
						const inputId = `tm-case-tx-${item.transaction_id}`;
						return (
							<li key={item.transaction_id}>
								<label
									htmlFor={inputId}
									className="flex cursor-pointer items-start gap-3 p-2 text-xs hover:bg-muted/50"
								>
									<Checkbox
										id={inputId}
										className="mt-0.5"
										checked={selected.includes(item.transaction_id)}
										onCheckedChange={() => toggle(item.transaction_id)}
									/>
									<span className="flex min-w-0 flex-1 flex-col gap-1">
										<span className="truncate font-mono">
											{item.transaction_id}
										</span>
										<span className="flex flex-wrap items-center gap-2 text-muted-foreground">
											<Badge
												variant="outline"
												className={cn(VERDICT_BADGE_CLASS[item.verdict])}
											>
												{titleCase(item.verdict)}
											</Badge>
											<span className="text-foreground">
												{formatAmount(item.amount)} {item.currency}
											</span>
											<span>
												{[item.customer_ref, formatDateTime(item.scored_at)]
													.filter(Boolean)
													.join(" · ")}
											</span>
										</span>
									</span>
								</label>
							</li>
						);
					})}
				</ul>
			)}
			{total > transactions.length && (
				<p className="text-xs text-muted-foreground">
					Showing the latest {transactions.length} of {total.toLocaleString()}.
					Search to find others.
				</p>
			)}

			{/* Below the list, so ticking one does not move the rest under the pointer. */}
			{selected.length > 0 && (
				<ul className="flex flex-col gap-1">
					{selected.map((id) => (
						<li
							key={id}
							className="flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1"
						>
							<span className="min-w-0 truncate font-mono text-xs">{id}</span>
							<button
								type="button"
								aria-label={`Remove transaction ${id}`}
								className="shrink-0 rounded-sm p-1 outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring"
								onClick={() => toggle(id)}
							>
								<XIcon className="size-3.5" />
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
