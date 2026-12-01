import { PlusIcon } from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
import { Button } from "@verifyafrica/ui/components/ui/button";
import { Skeleton } from "@verifyafrica/ui/components/ui/skeleton";
import { useState } from "react";
import { useTmMonitorRulesV2Query } from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import { formatWeight } from "../-data";
import { formatRuleType } from "../-rule-types";
import { AddRuleDialog } from "./add-rule-dialog";

/** The rules the scoring engine actually runs for this monitor, plus the rule creator. */
export function MonitorRules({
	tenantId,
	monitorId,
	hasUnsavedChanges,
}: {
	tenantId: string;
	monitorId: string;
	hasUnsavedChanges: boolean;
}) {
	const rulesQuery = useTmMonitorRulesV2Query(tenantId, monitorId);
	const [isAdding, setIsAdding] = useState(false);
	const rules = rulesQuery.data?.rules ?? [];

	return (
		<section className="flex flex-col gap-3">
			<div className="flex items-start justify-between gap-4">
				<div className="flex flex-col gap-1">
					<h3 className="text-sm font-semibold">
						Rules in use
						{rulesQuery.data ? ` (${rules.length})` : ""}
					</h3>
					<p className="text-xs text-muted-foreground">
						{hasUnsavedChanges
							? "Save your changes before adding a rule."
							: "Every rule this monitor is scored with."}
					</p>
				</div>
				<Button
					type="button"
					size="sm"
					variant="outline"
					// Adding a rule reloads the monitor, which would drop unsaved edits.
					disabled={hasUnsavedChanges}
					onClick={() => setIsAdding(true)}
				>
					<PlusIcon weight="bold" />
					Add rule
				</Button>
			</div>

			{rulesQuery.isPending ? (
				<Skeleton className="h-24 rounded-md" />
			) : rulesQuery.isError ? (
				<p className="text-sm text-destructive">
					{getV2ErrorMessage(rulesQuery.error, "Unable to load the rules.")}
				</p>
			) : rules.length === 0 ? (
				<p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
					No rules yet. Add one so this monitor can flag transactions.
				</p>
			) : (
				<ul className="max-h-72 divide-y overflow-y-auto rounded-lg border">
					{rules.map((rule) => (
						<li
							key={rule.rule_id}
							className="flex items-center justify-between gap-3 px-3 py-2"
						>
							<div className="min-w-0">
								<p className="truncate text-sm font-medium">{rule.name}</p>
								<p className="text-xs text-muted-foreground">
									{formatRuleType(rule.type)} · weight{" "}
									{formatWeight(rule.weight)}
								</p>
							</div>
							{!rule.active && <Badge variant="outline">Off</Badge>}
						</li>
					))}
				</ul>
			)}

			{isAdding && (
				<AddRuleDialog
					tenantId={tenantId}
					monitorId={monitorId}
					existingNames={rules.map((rule) => rule.name)}
					onClose={() => setIsAdding(false)}
				/>
			)}
		</section>
	);
}
