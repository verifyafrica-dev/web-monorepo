import { CheckIcon } from "@phosphor-icons/react";
import type {
	TmCase,
	TmCaseStatus,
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
import { cn } from "@verifyafrica/ui/lib/utils";
import { useState } from "react";
import { getCaseFlow } from "../-data";

/** Where a case is, what that means, and what can be done next. */
export function CaseStatusFlow({
	item,
	hasFiledReport,
	isPending,
	onMove,
	onGoToReports,
}: {
	item: Pick<TmCase, "status" | "allowed_next_statuses">;
	hasFiledReport: boolean;
	isPending: boolean;
	onMove: (status: TmCaseStatus) => void;
	onGoToReports: () => void;
}) {
	const [isConfirmingFiled, setIsConfirmingFiled] = useState(false);
	const flow = getCaseFlow(item, hasFiledReport);

	return (
		<section className="flex flex-col gap-4 rounded-lg border bg-muted/30 p-4">
			<ol className="flex items-center gap-2" aria-label="Case progress">
				{flow.steps.map((label, index) => {
					const isDone = index < flow.current || flow.isResolved;
					const isCurrent = index === flow.current;
					return (
						<li
							key={label}
							aria-current={isCurrent ? "step" : undefined}
							className="flex items-center gap-2 not-last:flex-1"
						>
							<span
								className={cn(
									"flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
									isDone || isCurrent
										? "border-primary bg-primary text-primary-foreground"
										: "bg-background text-muted-foreground",
								)}
							>
								{isDone ? <CheckIcon weight="bold" /> : index + 1}
							</span>
							<span
								className={cn(
									"text-xs sm:text-sm",
									isCurrent ? "font-semibold" : "text-muted-foreground",
								)}
							>
								{label}
							</span>
							{index < flow.steps.length - 1 && (
								<span
									aria-hidden
									className={cn(
										"h-px flex-1",
										index < flow.current ? "bg-primary" : "bg-border",
									)}
								/>
							)}
						</li>
					);
				})}
			</ol>

			<p className="text-sm text-muted-foreground">{flow.description}</p>

			{flow.actions.length > 0 && (
				<div className="flex flex-wrap items-center gap-2">
					{flow.actions.map((action, index) => (
						<Button
							key={action.label}
							type="button"
							size="sm"
							variant={index === 0 ? "default" : "outline"}
							disabled={isPending}
							onClick={() => {
								if (action.to === "reports") onGoToReports();
								else if (action.to === "sar_filed") setIsConfirmingFiled(true);
								else onMove(action.to);
							}}
						>
							{action.label}
						</Button>
					))}
				</div>
			)}

			<AlertDialog open={isConfirmingFiled} onOpenChange={setIsConfirmingFiled}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Finish as SAR filed?</AlertDialogTitle>
						<AlertDialogDescription>
							This resolves the case for good. Its status can&apos;t be changed
							afterwards.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction onClick={() => onMove("sar_filed")}>
							Finish as SAR filed
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</section>
	);
}
