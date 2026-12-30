import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	TM_CASE_PRIORITIES,
	type TmCase,
	type TmCasePriority,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Button } from "@verifyafrica/ui/components/ui/button";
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
import { Textarea } from "@verifyafrica/ui/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import {
	useCreateTmCaseV2Mutation,
	useTmMonitorsV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import {
	buildCreateCasePayload,
	CaseFormSchema,
	type CaseFormState,
	EMPTY_CASE_FORM,
	MAX_CASE_TITLE_LENGTH,
	titleCase,
} from "../-data";
import { TransactionPicker } from "./transaction-picker";

const NO_MONITOR = "none";

export function CreateCaseDialog({
	tenantId,
	open,
	onOpenChange,
	onCreated,
}: {
	tenantId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreated: (item: TmCase) => void;
}) {
	const monitorsQuery = useTmMonitorsV2Query(tenantId, undefined, open);
	const monitors = monitorsQuery.data?.monitors ?? [];
	const createMutation = useCreateTmCaseV2Mutation(tenantId);
	const [form, setForm] = useState<CaseFormState>(EMPTY_CASE_FORM);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [submitError, setSubmitError] = useState<string | null>(null);

	function update<K extends keyof CaseFormState>(
		field: K,
		value: CaseFormState[K],
	) {
		setForm((current) => ({ ...current, [field]: value }));
		setErrors((current) => {
			if (!(field in current)) return current;
			const { [field]: _removed, ...rest } = current;
			return rest;
		});
		setSubmitError(null);
	}

	function handleOpenChange(next: boolean) {
		if (!next) {
			setForm(EMPTY_CASE_FORM);
			setErrors({});
			setSubmitError(null);
		}
		onOpenChange(next);
	}

	function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		const parsed = CaseFormSchema.safeParse(form);
		if (!parsed.success) {
			const next: Record<string, string> = {};
			for (const issue of parsed.error.issues) {
				const field = String(issue.path[0] ?? "form");
				next[field] ??= issue.message;
			}
			setErrors(next);
			return;
		}

		createMutation.mutate(buildCreateCasePayload(form), {
			onSuccess: (created) => {
				toast.success("Case created");
				handleOpenChange(false);
				onCreated(created);
			},
			onError: (error) =>
				setSubmitError(getV2ErrorMessage(error, "Failed to create case.")),
		});
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>New case</DialogTitle>
					<DialogDescription>
						Open a case manually for something your monitors didn&apos;t catch.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit}
					className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto px-0.5"
					noValidate
				>
					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-case-title">Title</Label>
						<Input
							id="tm-case-title"
							value={form.title}
							maxLength={MAX_CASE_TITLE_LENGTH}
							aria-invalid={Boolean(errors.title)}
							onChange={(event) => update("title", event.target.value)}
						/>
						{errors.title && (
							<p className="text-xs text-destructive">{errors.title}</p>
						)}
					</div>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="tm-case-monitor">Monitor (optional)</Label>
							<Select
								value={form.monitorId || NO_MONITOR}
								onValueChange={(value) =>
									update("monitorId", value === NO_MONITOR ? "" : value)
								}
							>
								<SelectTrigger id="tm-case-monitor" className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={NO_MONITOR}>No monitor</SelectItem>
									{monitors.map((monitor) => (
										<SelectItem
											key={monitor.monitor_id}
											value={monitor.monitor_id}
										>
											{monitor.display_name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="tm-case-priority">Priority</Label>
							<Select
								value={form.priority}
								onValueChange={(value) =>
									update("priority", value as TmCasePriority)
								}
							>
								<SelectTrigger id="tm-case-priority" className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{TM_CASE_PRIORITIES.map((priority) => (
										<SelectItem key={priority} value={priority}>
											{titleCase(priority)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="tm-case-suspect">Suspect reference</Label>
							<Input
								id="tm-case-suspect"
								value={form.suspectRef}
								placeholder="cust-001"
								aria-invalid={Boolean(errors.suspectRef)}
								onChange={(event) => update("suspectRef", event.target.value)}
							/>
							{errors.suspectRef && (
								<p className="text-xs text-destructive">{errors.suspectRef}</p>
							)}
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="tm-case-amount">Amount at risk</Label>
							<Input
								id="tm-case-amount"
								inputMode="decimal"
								value={form.amount}
								placeholder="900000"
								aria-invalid={Boolean(errors.amount)}
								onChange={(event) => update("amount", event.target.value)}
							/>
							{errors.amount && (
								<p className="text-xs text-destructive">{errors.amount}</p>
							)}
						</div>
					</div>

					<TransactionPicker
						tenantId={tenantId}
						selected={form.transactionIds}
						onChange={(ids) => update("transactionIds", ids)}
					/>

					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-case-assignee">Assignee email (optional)</Label>
						<Input
							id="tm-case-assignee"
							type="email"
							value={form.assignee}
							aria-invalid={Boolean(errors.assignee)}
							onChange={(event) => update("assignee", event.target.value)}
						/>
						{errors.assignee && (
							<p className="text-xs text-destructive">{errors.assignee}</p>
						)}
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="tm-case-summary">Summary</Label>
						<Textarea
							id="tm-case-summary"
							rows={3}
							value={form.summary}
							onChange={(event) => update("summary", event.target.value)}
						/>
					</div>

					{submitError && (
						<p className="text-sm text-destructive">{submitError}</p>
					)}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => handleOpenChange(false)}
							disabled={createMutation.isPending}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={createMutation.isPending}>
							{createMutation.isPending ? "Creating…" : "Create case"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
