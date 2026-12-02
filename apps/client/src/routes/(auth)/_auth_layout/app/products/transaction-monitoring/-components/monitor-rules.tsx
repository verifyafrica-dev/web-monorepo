import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import type { TmRule } from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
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
import { Skeleton } from "@verifyafrica/ui/components/ui/skeleton";
import { Switch } from "@verifyafrica/ui/components/ui/switch";
import { useState } from "react";
import { toast } from "sonner";
import {
	useDeleteTmRuleV2Mutation,
	useTmMonitorRulesV2Query,
	useUpdateTmRuleV2Mutation,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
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
	const [ruleToDelete, setRuleToDelete] = useState<TmRule | null>(null);
	const [pendingRuleId, setPendingRuleId] = useState<string | null>(null);
	const updateRule = useUpdateTmRuleV2Mutation(tenantId, monitorId);
	const deleteRule = useDeleteTmRuleV2Mutation(tenantId, monitorId);
	const rules = rulesQuery.data?.rules ?? [];

	function handleToggle(rule: TmRule, active: boolean) {
		setPendingRuleId(rule.rule_id);
		updateRule.mutate(
			{ ruleId: rule.rule_id, payload: { active } },
			{
				onSuccess: () =>
					toast.success(active ? "Rule turned on" : "Rule turned off"),
				onError: (error) =>
					toast.error(getV2ErrorMessage(error, "Failed to update the rule.")),
				onSettled: () => setPendingRuleId(null),
			},
		);
	}

	function handleDelete(rule: TmRule) {
		setPendingRuleId(rule.rule_id);
		deleteRule.mutate(rule.rule_id, {
			onSuccess: () => toast.success(`Removed "${rule.name}"`),
			onError: (error) =>
				toast.error(getV2ErrorMessage(error, "Failed to remove the rule.")),
			onSettled: () => {
				setPendingRuleId(null);
				setRuleToDelete(null);
			},
		});
	}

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
							<div className="flex shrink-0 items-center gap-2">
								<Switch
									checked={rule.active}
									disabled={pendingRuleId === rule.rule_id}
									aria-label={`${rule.active ? "Turn off" : "Turn on"} ${rule.name}`}
									onCheckedChange={(checked) => handleToggle(rule, checked)}
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									disabled={pendingRuleId === rule.rule_id}
									aria-label={`Delete ${rule.name}`}
									onClick={() => setRuleToDelete(rule)}
								>
									<TrashIcon />
								</Button>
							</div>
						</li>
					))}
				</ul>
			)}

			<AlertDialog
				open={ruleToDelete !== null}
				onOpenChange={(open) => {
					if (!open && !deleteRule.isPending) setRuleToDelete(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete this rule?</AlertDialogTitle>
						<AlertDialogDescription>
							&quot;{ruleToDelete?.name}&quot; will stop scoring transactions on
							this monitor. This can&apos;t be undone.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={deleteRule.isPending}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							disabled={deleteRule.isPending}
							onClick={(event) => {
								// Keep the dialog open until the request settles.
								event.preventDefault();
								if (ruleToDelete) handleDelete(ruleToDelete);
							}}
						>
							{deleteRule.isPending ? "Deleting…" : "Delete rule"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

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
