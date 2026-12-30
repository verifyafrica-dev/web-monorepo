import type { TmReportDocument } from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import type { ReactNode, Ref } from "react";
import { createPortal } from "react-dom";
import { formatCaseStatus, getTmItemUrl, titleCase } from "../-data";

/** Regulators work from fixed times, so these never follow the reader's timezone. */
function formatUtc(value: string | null, withTime = false) {
	if (!value) return "—";
	const text = new Date(value).toLocaleString("en-GB", {
		timeZone: "UTC",
		day: "numeric",
		month: "short",
		year: "numeric",
		...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
	});
	return withTime ? `${text} UTC` : text;
}

/** The currency code rather than its symbol: the PDF's text layer has no ₦. */
function formatMoney(amount: number | null, currency: string | null) {
	if (amount === null) return "—";
	const value = amount.toLocaleString("en-GB", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
	return currency ? `${currency} ${value}` : value;
}

/**
 * The full report as it is printed. It sits off screen at a fixed width and in
 * fixed colors, so the PDF looks the same on a phone and in dark mode.
 */
export function ReportDocument({
	ref,
	report,
}: {
	ref: Ref<HTMLDivElement>;
	report: TmReportDocument;
}) {
	const { activity, institution, transactions } = report;
	const regulator = report.regulator ?? "the regulator";
	const isFiled = report.status === "filed";
	const partyName = transactions.find((item) => item.party_name)?.party_name;

	return createPortal(
		<div aria-hidden className="fixed top-0 -left-[9999px]">
			<div
				ref={ref}
				className="w-[1040px] bg-white text-[13px] leading-normal text-neutral-900"
			>
				<header className="border-b-2 border-neutral-900 pb-5">
					<div className="flex items-start justify-between">
						<div>
							<p className="text-xl font-bold">{institution.name}</p>
							<h1 className="mt-3 text-lg font-bold">{report.type_label}</h1>
						</div>
						<div className="text-right">
							<p className="text-xs font-bold tracking-wide text-red-700 uppercase">
								Confidential - regulatory filing
							</p>
							<p className="mt-1 text-xs text-neutral-600">
								{isFiled
									? `Filed with ${regulator}`
									: `For ${regulator} - not filed yet`}
							</p>
						</div>
					</div>
					<Fields
						items={[
							[
								"Report reference",
								<PrintLink
									key="link"
									href={getTmItemUrl("reports", report.report_id)}
								>
									{report.report_id}
								</PrintLink>,
							],
							["Report type", report.type],
							["Regulator", report.regulator],
							["Filing status", titleCase(report.status)],
							["Drafted", formatUtc(report.created_at, true)],
							["Prepared by", report.prepared_by],
						]}
					/>
				</header>

				<Part number="I" title="Filing institution">
					<Fields
						items={[
							["Institution name", institution.name],
							["Business sector", institution.sector],
							["Registration number", institution.registration_number],
						]}
					/>
				</Part>

				<Part
					number="II"
					title="Subject information"
					description="The person or entity whose activity this report is about."
				>
					<Fields
						items={[
							["Subject reference", report.subject],
							["Name on the transactions", partyName],
							["Role", "Account holder / transacting party"],
						]}
					/>
					{report.case && (
						<>
							<Label>Internal case</Label>
							<PrintTable
								headings={["Case", "Priority", "Status", "Opened", "Amount"]}
								rows={[
									{
										key: report.case.case_id,
										cells: [
											<PrintLink
												key="link"
												href={getTmItemUrl("cases", report.case.case_id)}
											>
												{report.case.title}
											</PrintLink>,
											titleCase(report.case.priority),
											formatCaseStatus(report.case.status),
											formatUtc(report.case.created_at),
											formatMoney(
												report.case.amount_at_risk,
												activity.totals.length === 1
													? (activity.totals[0]?.currency ?? null)
													: null,
											),
										],
									},
								]}
							/>
						</>
					)}
				</Part>

				<Part
					number="III"
					title="Suspicious activity information"
					description="The dates, amounts, channels and risk indicators of the reported activity."
				>
					<Fields
						items={[
							["Activity from", formatUtc(activity.from)],
							["Activity to", formatUtc(activity.to)],
							["Transactions reported", activity.transactions],
							[
								"Highest risk score",
								activity.highest_score === null
									? null
									: `${activity.highest_score} / 100`,
							],
							["Blocked", activity.blocked],
							["Under review", activity.under_review],
							["Offence", report.offence],
							["Category", report.category],
						]}
					/>
					<Label>Total amount by currency</Label>
					<PrintTable
						headings={["Currency", "Transactions", "Total amount"]}
						rows={activity.totals.map((total) => ({
							key: total.currency,
							cells: [
								total.currency || "—",
								total.transactions,
								formatMoney(total.amount, total.currency),
							],
						}))}
					/>
					<div className="mt-4 grid grid-cols-3 gap-x-5">
						<Tags
							label="Reported risk indicators"
							items={report.indicators}
							className="border-red-300 text-red-700"
						/>
						<Tags label="Channels" items={activity.channels.map(titleCase)} />
						<Tags label="Countries" items={activity.countries} />
					</div>
					<Label>Rules triggered, most frequent first</Label>
					<PrintTable
						headings={["Rule", "Transactions"]}
						rows={activity.reasons.map((reason) => ({
							key: reason.label,
							cells: [reason.label, reason.transactions],
						}))}
					/>
				</Part>

				<Part
					number="IV"
					title="Transaction schedule"
					description="Every transaction supporting this report. Times are in UTC. Select a transaction to open it."
				>
					<PrintTable
						headings={[
							"Date",
							"Transaction",
							"From",
							"To",
							"Channel",
							"Country",
							"Score",
							"Verdict",
							"Amount",
						]}
						rows={transactions.map((item) => ({
							key: item.transaction_id,
							cells: [
								formatUtc(item.date, true),
								<div key="transaction" className="w-[275px]">
									<PrintLink href={getTmItemUrl("scores", item.transaction_id)}>
										{item.transaction_id}
									</PrintLink>
									{item.reasons.length > 0 && (
										<p className="mt-1 text-[11px] text-neutral-600">
											{item.reasons.join("; ")}
										</p>
									)}
								</div>,
								<div key="party" className="break-all">
									{item.party_name && <p>{item.party_name}</p>}
									<p className="text-[11px] text-neutral-600">{item.party}</p>
								</div>,
								item.counterparty,
								item.channel ? titleCase(item.channel) : null,
								item.country,
								item.score,
								item.verdict ? titleCase(item.verdict) : null,
								formatMoney(item.amount, item.currency),
							],
						}))}
					/>
				</Part>

				<Part
					number="V"
					title="Narrative"
					description="What happened: who, what, when, where, why and how."
				>
					<p className="mt-3 break-words whitespace-pre-wrap">
						{report.narrative ?? "No narrative has been written yet."}
					</p>
				</Part>

				<Part number="VI" title="Certification and filing">
					<Fields
						items={[
							["Prepared by", report.prepared_by],
							["Institution", institution.name],
							["Date drafted", formatUtc(report.created_at)],
						]}
					/>
					<div className="mt-14 grid grid-cols-2 gap-x-10">
						{[
							"Signature of preparing officer",
							"Signature of MLRO / approving officer",
						].map((label) => (
							<div key={label} className="border-t border-neutral-900 pt-1">
								<Label className="mt-1">{label}</Label>
							</div>
						))}
					</div>
				</Part>

				<p className="mt-6 text-[11px] text-neutral-600">
					This report and its supporting records are confidential. Telling the
					subject, or anyone not authorised to know, that a report has been
					prepared or filed may be an offence under anti-money-laundering law.
					Generated {formatUtc(report.generated_at, true)}.
				</p>
			</div>
		</div>,
		document.body,
	);
}

function PrintLink({ href, children }: { href: string; children: ReactNode }) {
	return (
		<a href={href} className="break-all text-blue-700 underline">
			{children}
		</a>
	);
}

function Label({
	children,
	className = "mt-5",
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<p
			className={`${className} text-[10px] font-semibold tracking-wide text-neutral-600 uppercase`}
		>
			{children}
		</p>
	);
}

function Part({
	number,
	title,
	description,
	children,
}: {
	number: string;
	title: string;
	description?: string;
	children: ReactNode;
}) {
	return (
		<section className="border-b border-neutral-300 pt-6 pb-6">
			<h2 className="text-base font-bold">
				<span className="mr-3 text-xs text-blue-700">PART {number}</span>
				{title}
			</h2>
			{description && (
				<p className="mt-1 text-xs text-neutral-600">{description}</p>
			)}
			{children}
		</section>
	);
}

function Fields({ items }: { items: [label: string, value: ReactNode][] }) {
	return (
		<dl className="grid grid-cols-3 gap-x-5">
			{items.map(([label, value]) => (
				<div key={label} className="mt-4">
					<Label className="mt-0">{label}</Label>
					<div className="mt-1 font-medium break-words">{value ?? "—"}</div>
				</div>
			))}
		</dl>
	);
}

function Tags({
	label,
	items,
	className = "border-neutral-300",
}: {
	label: string;
	items: string[];
	className?: string;
}) {
	return (
		<div>
			<Label className="mt-0">{label}</Label>
			<div className="mt-1 flex flex-wrap gap-1.5">
				{items.length > 0
					? items.map((item) => (
							<span
								key={item}
								className={`rounded border px-2 pt-0.5 pb-1 text-[11px] font-medium ${className}`}
							>
								{item}
							</span>
						))
					: "—"}
			</div>
		</div>
	);
}

/** The last column is lined up on the right, for amounts and counts. */
function PrintTable({
	headings,
	rows,
}: {
	headings: string[];
	rows: { key: string; cells: ReactNode[] }[];
}) {
	if (rows.length === 0) {
		return <p className="mt-2 text-neutral-600">None</p>;
	}
	return (
		<table className="mt-2 w-full border-collapse">
			<thead>
				<tr className="border-b border-neutral-300 text-left text-[10px] tracking-wide text-neutral-600 uppercase">
					{headings.map((heading) => (
						<th
							key={heading}
							className="pr-3 pb-1.5 font-semibold last:pr-0 last:text-right"
						>
							{heading}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.map((row) => (
					<tr key={row.key} className="border-b border-neutral-200 align-top">
						{headings.map((heading, index) => (
							<td
								key={heading}
								className="pt-2.5 pr-3 pb-2.5 last:pr-0 last:text-right last:whitespace-nowrap"
							>
								{row.cells[index] ?? "—"}
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
}
