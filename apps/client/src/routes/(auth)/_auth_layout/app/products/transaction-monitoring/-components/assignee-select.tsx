import { getV2ErrorMessage } from "@verifyafrica/api-client/http/shared";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@verifyafrica/ui/components/ui/select";
import { useTenantUsersV2Query } from "#/api/http/v2/tenants/tenants.hooks";

const UNASSIGNED = "unassigned";

/** Pick who handles a case from the organization's active members. The value is their email. */
export function AssigneeSelect({
	id,
	tenantId,
	value,
	onChange,
}: {
	id: string;
	tenantId: string;
	value: string;
	onChange: (email: string) => void;
}) {
	const query = useTenantUsersV2Query(tenantId, {
		page: 1,
		per_page: 500,
		status: "active",
	});
	const members = query.data?.items ?? [];
	// A case can be assigned to someone who has since left, or was set through the API.
	const isMember = members.some((member) => member.email === value);

	return (
		<>
			<Select
				value={value || UNASSIGNED}
				onValueChange={(next) => onChange(next === UNASSIGNED ? "" : next)}
			>
				<SelectTrigger id={id} className="w-full min-w-0">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
					{value && !isMember && <SelectItem value={value}>{value}</SelectItem>}
					{members.map((member) => {
						const name = `${member.first_name} ${member.last_name}`.trim();
						return (
							<SelectItem key={member.id} value={member.email}>
								{name ? `${name} · ${member.email}` : member.email}
							</SelectItem>
						);
					})}
				</SelectContent>
			</Select>
			{query.isError && (
				<p className="text-xs text-destructive">
					{getV2ErrorMessage(query.error, "Unable to load your team.")}
				</p>
			)}
		</>
	);
}
