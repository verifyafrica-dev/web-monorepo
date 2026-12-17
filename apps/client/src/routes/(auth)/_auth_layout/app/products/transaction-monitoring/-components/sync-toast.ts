import type { TmUpstreamSync } from "@verifyafrica/api-client/http/v2/transaction-monitoring/transaction-monitoring.types";
import { toast } from "sonner";

/**
 * Success toast for a case or report update. When Autogon did not accept the change the
 * update is still saved here, so say so instead of reporting a plain success.
 */
export function toastUpdated(
	message: string,
	result: { upstream_sync?: TmUpstreamSync },
) {
	if (result.upstream_sync?.status === "failed") {
		toast.warning(`${message}, but Autogon did not accept it`, {
			description:
				result.upstream_sync.message ??
				"It is saved here and may not match Autogon yet.",
		});
		return;
	}
	toast.success(message);
}
