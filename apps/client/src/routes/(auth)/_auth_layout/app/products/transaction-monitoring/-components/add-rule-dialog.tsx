import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import type {
	TmCreateRulePayload,
	TmRuleTemplate,
} from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { Badge } from "@verifyafrica/ui/components/ui/badge";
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
import { Skeleton } from "@verifyafrica/ui/components/ui/skeleton";
import { Slider } from "@verifyafrica/ui/components/ui/slider";
import { Switch } from "@verifyafrica/ui/components/ui/switch";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@verifyafrica/ui/components/ui/tabs";
import { cn } from "@verifyafrica/ui/lib/utils";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
	useAddTmRuleV2Mutation,
	useTmRuleTemplatesV2Query,
} from "#/api/http/v2/transaction-monitoring/transaction-monitoring.hooks";
import { describeWeight, formatWeight, roundWeight } from "../-data";
import {
	buildRuleParams,
	formatRuleType,
	getInitialParamValues,
	getRuleTypeDefinition,
	RULE_TYPE_DEFINITIONS,
	type RuleParamField,
	type RuleParamValues,
} from "../-rule-types";

/** The library holds a few hundred rules; show a page and let search narrow it. */
const MAX_LIBRARY_RESULTS = 40;
const DEFAULT_RULE_WEIGHT = 0.5;
const MAX_RULE_NAME_LENGTH = 120;

type Mode = "library" | "custom";

export function AddRuleDialog({
	tenantId,
	monitorId,
	existingNames,
	onClose,
}: {
	tenantId: string;
	monitorId: string;
	existingNames: string[];
	onClose: () => void;
}) {
	const templatesQuery = useTmRuleTemplatesV2Query(tenantId);
	const addMutation = useAddTmRuleV2Mutation(tenantId, monitorId);

	const [mode, setMode] = useState<Mode>("library");
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState<TmRuleTemplate | null>(null);
	const [name, setName] = useState("");
	const [type, setType] = useState("amount");
	const [values, setValues] = useState<RuleParamValues>(() =>
		getInitialParamValues("amount"),
	);
	const [customWeight, setCustomWeight] = useState(DEFAULT_RULE_WEIGHT);
	// Library rules keep their own weight unless it is moved.
	const [libraryWeight, setLibraryWeight] = useState<number | null>(null);
	const [error, setError] = useState<string | null>(null);

	const taken = useMemo(() => new Set(existingNames), [existingNames]);
	const matches = useMemo(() => {
		const query = search.trim().toLowerCase();
		return (templatesQuery.data?.templates ?? []).filter((template) =>
			[template.name, template.description, template.sector, template.type]
				.join(" ")
				.toLowerCase()
				.includes(query),
		);
	}, [templatesQuery.data?.templates, search]);

	function changeType(next: string) {
		setType(next);
		setValues(getInitialParamValues(next));
		setError(null);
	}

	function buildPayload(): TmCreateRulePayload | { error: string } {
		if (mode === "library") {
			if (!selected) return { error: "Pick a rule from the library" };
			return {
				template_id: selected.template_id,
				...(libraryWeight === null ? {} : { weight: libraryWeight }),
			};
		}
		const trimmed = name.trim();
		if (!trimmed) return { error: "Give your rule a name" };
		if (taken.has(trimmed)) {
			return { error: "This monitor already has a rule with that name" };
		}
		const result = buildRuleParams(type, values);
		if ("error" in result) return result;
		return {
			name: trimmed,
			type,
			params: result.params,
			weight: customWeight,
		};
	}

	function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		const payload = buildPayload();
		if ("error" in payload) {
			setError(payload.error);
			return;
		}
		setError(null);
		addMutation.mutate(payload, {
			onSuccess: ({ warning }) => {
				if (warning) toast.warning(warning);
				else toast.success("Rule added");
				onClose();
			},
			onError: (failure) =>
				setError(getV2ErrorMessage(failure, "Failed to add the rule.")),
		});
	}

	const isSaving = addMutation.isPending;
	const definition = getRuleTypeDefinition(type);

	return (
		<Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Add a rule</DialogTitle>
					<DialogDescription>
						Pick a ready-made rule or build your own. It applies to new scores
						straight away.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit}
					className="flex flex-col gap-4"
					noValidate
				>
					<Tabs
						value={mode}
						onValueChange={(value) => {
							setMode(value as Mode);
							setError(null);
						}}
						className="flex flex-col gap-4"
					>
						<TabsList>
							<TabsTrigger value="library">Rule library</TabsTrigger>
							<TabsTrigger value="custom">Build your own</TabsTrigger>
						</TabsList>

						<TabsContent value="library" className="flex flex-col gap-3">
							<Input
								value={search}
								placeholder="Search rules"
								aria-label="Search rules"
								onChange={(event) => setSearch(event.target.value)}
							/>
							{templatesQuery.isPending ? (
								<Skeleton className="h-64 rounded-md" />
							) : templatesQuery.isError ? (
								<p className="text-sm text-destructive">
									Unable to load the rule library.
								</p>
							) : matches.length === 0 ? (
								<p className="py-6 text-center text-sm text-muted-foreground">
									No rules match your search.
								</p>
							) : (
								<ul className="max-h-64 divide-y overflow-y-auto rounded-lg border">
									{matches.slice(0, MAX_LIBRARY_RESULTS).map((template) => {
										const added = taken.has(template.name);
										const isSelected =
											selected?.template_id === template.template_id;
										return (
											<li key={template.template_id}>
												<button
													type="button"
													disabled={added || isSaving}
													aria-pressed={isSelected}
													onClick={() => {
														setSelected(template);
														setLibraryWeight(null);
														setError(null);
													}}
													className={cn(
														"flex w-full items-start justify-between gap-3 px-3 py-2 text-left hover:bg-muted/50 disabled:opacity-50",
														isSelected && "bg-muted",
													)}
												>
													<span className="min-w-0">
														<span className="block text-sm font-medium">
															{template.name}
														</span>
														<span className="line-clamp-2 text-xs text-muted-foreground">
															{template.description ||
																formatRuleType(template.type)}
														</span>
													</span>
													<Badge variant="outline" className="shrink-0">
														{added ? "Added" : (template.sector ?? "general")}
													</Badge>
												</button>
											</li>
										);
									})}
								</ul>
							)}
							{matches.length > MAX_LIBRARY_RESULTS && (
								<p className="text-xs text-muted-foreground">
									Showing {MAX_LIBRARY_RESULTS} of {matches.length}. Search to
									narrow the list.
								</p>
							)}
							{selected && (
								<WeightControl
									value={libraryWeight ?? selected.weight}
									disabled={isSaving}
									onChange={setLibraryWeight}
								/>
							)}
						</TabsContent>

						<TabsContent value="custom" className="flex flex-col gap-4">
							<div className="flex flex-col gap-2">
								<Label htmlFor="tm-rule-name">Rule name</Label>
								<Input
									id="tm-rule-name"
									value={name}
									maxLength={MAX_RULE_NAME_LENGTH}
									placeholder="Large cash withdrawal"
									disabled={isSaving}
									onChange={(event) => setName(event.target.value)}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="tm-rule-type">Rule type</Label>
								<Select
									value={type}
									onValueChange={changeType}
									disabled={isSaving}
								>
									<SelectTrigger id="tm-rule-type" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{RULE_TYPE_DEFINITIONS.map((option) => (
											<SelectItem key={option.value} value={option.value}>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<p className="text-xs text-muted-foreground">
									{definition?.description}
								</p>
							</div>
							<div className="grid items-start gap-4 sm:grid-cols-2">
								{definition?.fields.map((field) => (
									<ParamInput
										key={`${type}-${field.key}`}
										field={field}
										value={values[field.key] ?? ""}
										disabled={isSaving}
										onChange={(value) =>
											setValues((current) => ({
												...current,
												[field.key]: value,
											}))
										}
									/>
								))}
							</div>
							<WeightControl
								value={customWeight}
								disabled={isSaving}
								onChange={setCustomWeight}
							/>
						</TabsContent>
					</Tabs>

					{error && (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					)}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={onClose}
							disabled={isSaving}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={isSaving}>
							{isSaving ? "Adding…" : "Add rule"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function ParamInput({
	field,
	value,
	disabled,
	onChange,
}: {
	field: RuleParamField;
	value: string;
	disabled: boolean;
	onChange: (value: string) => void;
}) {
	const id = `tm-rule-param-${field.key}`;
	const label = field.required ? field.label : `${field.label} (optional)`;

	if (field.kind === "boolean") {
		return (
			<div className="flex items-center justify-between gap-3">
				<Label htmlFor={id}>{field.label}</Label>
				<Switch
					id={id}
					checked={value === "true"}
					disabled={disabled}
					onCheckedChange={(checked) => onChange(checked ? "true" : "")}
				/>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>{label}</Label>
			{field.kind === "select" ? (
				<Select value={value} onValueChange={onChange} disabled={disabled}>
					<SelectTrigger id={id} className="w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{field.options?.map((option) => (
							<SelectItem key={option} value={option}>
								{option}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			) : (
				<Input
					id={id}
					value={value}
					inputMode={field.kind === "number" ? "decimal" : undefined}
					disabled={disabled}
					onChange={(event) => onChange(event.target.value)}
				/>
			)}
			{field.hint && (
				<p className="text-xs text-muted-foreground">{field.hint}</p>
			)}
		</div>
	);
}

function WeightControl({
	value,
	disabled,
	onChange,
}: {
	value: number;
	disabled: boolean;
	onChange: (value: number) => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			<Label>
				Weight {formatWeight(value)} ({describeWeight(value)})
			</Label>
			<Slider
				min={0}
				max={1}
				step={0.05}
				value={[value]}
				disabled={disabled}
				onValueChange={([next]) => onChange(roundWeight(next ?? value))}
				aria-label="Rule weight"
			/>
		</div>
	);
}
