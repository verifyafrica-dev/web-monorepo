import { XIcon } from "@phosphor-icons/react";
import { Button } from "@verifyafrica/ui/components/ui/button";
import { Input } from "@verifyafrica/ui/components/ui/input";
import { Label } from "@verifyafrica/ui/components/ui/label";
import { addTransactionIds } from "../-data";

/** Type or paste the ids of the transactions a case is about. */
export function TransactionIdsInput({
	ids,
	input,
	onIdsChange,
	onInputChange,
}: {
	ids: string[];
	input: string;
	onIdsChange: (ids: string[]) => void;
	onInputChange: (input: string) => void;
}) {
	function add() {
		onIdsChange(addTransactionIds(ids, input));
		onInputChange("");
	}

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor="tm-case-transactions">Transaction IDs (optional)</Label>
			<div className="flex gap-2">
				<Input
					id="tm-case-transactions"
					value={input}
					autoComplete="off"
					spellCheck={false}
					placeholder="Enter a transaction ID"
					aria-describedby="tm-case-transactions-hint"
					onChange={(event) => onInputChange(event.target.value)}
					onKeyDown={(event) => {
						// Enter adds the id; it must not submit the case.
						if (event.key === "Enter") {
							event.preventDefault();
							add();
						}
					}}
				/>
				<Button
					type="button"
					variant="outline"
					disabled={!input.trim()}
					onClick={add}
				>
					Add
				</Button>
			</div>
			<p
				id="tm-case-transactions-hint"
				className="text-xs text-muted-foreground"
			>
				To link several, add them one by one or paste them separated by commas.
			</p>
			{ids.length > 0 && (
				<ul className="flex flex-col gap-1">
					{ids.map((id) => (
						<li
							key={id}
							className="flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1"
						>
							<span className="min-w-0 truncate font-mono text-xs">{id}</span>
							<button
								type="button"
								aria-label={`Remove transaction ${id}`}
								className="shrink-0 rounded-sm p-1 outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring"
								onClick={() => onIdsChange(ids.filter((item) => item !== id))}
							>
								<XIcon className="size-3.5" />
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
