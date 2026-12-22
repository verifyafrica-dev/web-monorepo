import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { Button } from "@verifyafrica/ui/components/ui/button";

interface PaginationBarProps {
	page: number;
	totalPages: number;
	count: number;
	label: string;
	isFetching?: boolean;
	onPageChange: (page: number) => void;
}

/** Previous / next controls for the `{count, page, total_pages}` list envelope. */
export function PaginationBar({
	page,
	totalPages,
	count,
	label,
	isFetching = false,
	onPageChange,
}: PaginationBarProps) {
	return (
		<div className="flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row">
			<p className="text-xs text-muted-foreground">
				{count.toLocaleString()} {label}
				{count === 1 ? "" : "s"} · Page {page} of {totalPages}
			</p>
			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={page <= 1 || isFetching}
					onClick={() => onPageChange(page - 1)}
				>
					<CaretLeftIcon />
					Previous
				</Button>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={page >= totalPages || isFetching}
					onClick={() => onPageChange(page + 1)}
				>
					Next
					<CaretRightIcon />
				</Button>
			</div>
		</div>
	);
}
