import { Link } from "@tanstack/react-router";
import { cn } from "@verifyafrica/ui/lib/utils";
import type { ReactNode } from "react";

/** Opens a case, report or transaction on its own tab. Back returns to where it was clicked. */
export function ItemLink({
	tab,
	id,
	className,
	children,
}: {
	tab: "cases" | "reports" | "scores";
	id: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<Link
			to="/app/products/transaction-monitoring"
			search={{ tab, id }}
			className={cn(
				"break-all font-medium text-primary underline underline-offset-4",
				className,
			)}
		>
			{children}
		</Link>
	);
}
