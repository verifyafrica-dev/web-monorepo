import { useState } from "react";

import { Field, FieldDescription, FieldLabel } from "@verifyafrica/ui/components/ui/field";
import { Label } from "@verifyafrica/ui/components/ui/label";
import { Switch } from "@verifyafrica/ui/components/ui/switch";
import { useApiModeStore } from "#/stores/api-mode-store";

/**
 * Ongoing monitoring choices for the AML screening forms.
 * Shufti only supports it on production accounts, so nothing is enabled in Test mode.
 */
export function useOngoingMonitoring(hasAdverseMediaFilter: boolean) {
	const isAvailable = useApiModeStore((state) => state.mode) !== "test";
	const [ongoing, setOngoing] = useState(false);
	const [adverseMedia, setAdverseMedia] = useState(false);

	return {
		isAvailable,
		hasAdverseMediaFilter,
		/** What to send: false whenever the matching switch is unavailable. */
		ongoing: isAvailable && ongoing,
		ongoingAdverseMedia: isAvailable && hasAdverseMediaFilter && adverseMedia,
		setOngoing,
		setOngoingAdverseMedia: setAdverseMedia,
		reset: () => {
			setOngoing(false);
			setAdverseMedia(false);
		},
	};
}

export function OngoingMonitoringFields({
	idPrefix,
	monitoring,
	disabled,
}: {
	idPrefix: string;
	monitoring: ReturnType<typeof useOngoingMonitoring>;
	disabled?: boolean;
}) {
	return (
		<Field className="gap-3 rounded-lg border p-4">
			<FieldLabel>Ongoing Monitoring</FieldLabel>
			<div className="flex items-center gap-3">
				<Switch
					id={`${idPrefix}-ongoing`}
					checked={monitoring.ongoing}
					onCheckedChange={monitoring.setOngoing}
					disabled={disabled || !monitoring.isAvailable}
				/>
				<Label htmlFor={`${idPrefix}-ongoing`} className="text-sm font-normal">
					Keep screening against watchlists
				</Label>
			</div>
			<div className="flex items-center gap-3">
				<Switch
					id={`${idPrefix}-ongoing-adverse-media`}
					checked={monitoring.ongoingAdverseMedia}
					onCheckedChange={monitoring.setOngoingAdverseMedia}
					disabled={disabled || !monitoring.isAvailable || !monitoring.hasAdverseMediaFilter}
				/>
				<Label htmlFor={`${idPrefix}-ongoing-adverse-media`} className="text-sm font-normal">
					Keep monitoring adverse media
				</Label>
			</div>
			<FieldDescription>
				{monitoring.isAvailable
					? "You are notified when a status changes. Adverse media monitoring requires the Adverse Media filter."
					: "Ongoing monitoring is only available in Live mode."}
			</FieldDescription>
		</Field>
	);
}
