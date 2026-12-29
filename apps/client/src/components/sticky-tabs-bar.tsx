import { useRouter } from "@tanstack/react-router";
import { cn } from "@verifyafrica/ui/lib/utils";
import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Keeps a `TabsList` pinned below the app header while its tab content scrolls.
 * Render it as the first child of `Tabs`, above the `TabsContent` panels.
 *
 * Any ancestor card must use `overflow-clip` instead of `overflow-hidden`,
 * because a hidden overflow stops `position: sticky` from working.
 */
export function StickyTabsBar({
	activeTab,
	title,
	nested = false,
	className,
	children,
}: {
	/**
	 * Current tab value, used to keep the active tab in view on narrow screens.
	 * Leave it out when all the tabs always fit.
	 */
	activeTab?: string;
	/**
	 * Tenant or user name, shown above the tabs only while the bar is pinned.
	 * It sits in the 24px gap above the tabs, so nothing moves when it appears.
	 */
	title?: string;
	/** Tabs inside another titled bar's content: pins directly below that bar. */
	nested?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const router = useRouter();
	const sentinelRef = useRef<HTMLDivElement>(null);
	const barRef = useRef<HTMLDivElement>(null);
	const scrollerRef = useRef<HTMLDivElement>(null);
	const [isPinned, setIsPinned] = useState(false);
	const hasTitle = title !== undefined;

	// The sentinel marks where the bar naturally sits; once it passes the
	// pinned position, the bar is stuck.
	useEffect(() => {
		const sentinel = sentinelRef.current;
		const bar = barRef.current;
		if (!sentinel || !bar) return;

		const pinnedTop = Number.parseFloat(getComputedStyle(bar).top) || 0;
		const observer = new IntersectionObserver(
			([entry]) => {
				setIsPinned(
					!entry.isIntersecting && entry.boundingClientRect.top < pinnedTop,
				);
			},
			{ rootMargin: `-${pinnedTop}px 0px 0px 0px` },
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (activeTab === undefined) return;

		const showActiveTab = () => {
			const scroller = scrollerRef.current;
			const tab = scroller?.querySelector<HTMLElement>(
				`[role="tab"][id$="-trigger-${CSS.escape(activeTab)}"]`,
			);
			if (!scroller || !tab) return;

			// Scroll only the tab row; scrollIntoView could also move the page.
			const scrollerRect = scroller.getBoundingClientRect();
			const tabRect = tab.getBoundingClientRect();
			scroller.scrollLeft +=
				tabRect.left -
				scrollerRect.left -
				(scrollerRect.width - tabRect.width) / 2;
		};

		showActiveTab();
		// The router's scroll restoration puts the row back where it was after
		// each navigation, so show the active tab again once that has run.
		return router.subscribe("onRendered", showActiveTab);
	}, [activeTab, router]);

	const gapClassName = hasTitle ? "-mt-6" : "-mt-2";

	return (
		<>
			<div
				ref={sentinelRef}
				aria-hidden="true"
				className={cn("pointer-events-none absolute size-px", gapClassName)}
			/>
			<div
				ref={barRef}
				data-slot="sticky-tabs-bar"
				className={cn(
					"sticky -mx-4 -mb-2 min-w-0 border-b border-transparent bg-background px-4 pb-2 transition-[border-color,box-shadow]",
					// Above raised form controls (z-10, z-20). `top-14` is the app header height.
					nested ? "top-31 z-29" : "top-14 z-30",
					gapClassName,
					hasTitle ? "h-17" : "pt-2",
					isPinned && "border-border shadow-sm",
					className,
				)}
			>
				{hasTitle ? (
					// The page header already announces the name to screen readers.
					<p
						aria-hidden="true"
						className={cn(
							"h-6 truncate pt-1 text-sm leading-5 font-semibold capitalize transition-opacity",
							isPinned ? "opacity-100" : "opacity-0",
						)}
					>
						{title}
					</p>
				) : null}
				<div
					ref={scrollerRef}
					className="w-full min-w-0 overflow-x-auto no-scrollbar"
				>
					{children}
				</div>
			</div>
		</>
	);
}
