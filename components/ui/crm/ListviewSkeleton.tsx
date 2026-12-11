import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

export interface ListViewSkeletonProps {
    /** Number of KPI cards to display in the top row (default: 3) */
    kpiCount?: number;
    /** Number of table columns (default: 6) */
    columnCount?: number;
    /** Number of placeholder rows (default: 10, matching PAGE_SIZE) */
    rowCount?: number;
    /** Show action button skeleton next to search bar */
    hasAction?: boolean;
}

export function ListViewSkeleton({
    kpiCount = 3,
    columnCount = 6,
    rowCount = 10,
    hasAction = true,
}: ListViewSkeletonProps) {
    return (
        <main aria-busy="true" aria-label="Loading list view">
            {/* Header Skeleton matching PageListHeader */}
            <header className="space-y-4 border-b border-ivory/15 bg-obsidian p-4 text-ivory sm:px-6">
                {/* Compact KPIs */}
                {kpiCount > 0 && (
                    <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
                        {Array.from({ length: kpiCount }).map((_, idx) => (
                            <div key={idx} className="space-y-1.5">
                                <div className="h-3 w-24 animate-pulse rounded bg-ivory/15" />
                                <div className="h-6 w-16 animate-pulse rounded bg-ivory/25" />
                            </div>
                        ))}
                    </div>
                )}

                {/* Title Dropdown + Actions + Search */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-2">
                        <div className="h-3 w-20 animate-pulse rounded bg-ivory/15" />
                        <div className="h-6 w-36 animate-pulse rounded bg-ivory/25" />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {hasAction && (
                            <div className="h-9 w-28 animate-pulse rounded-lg bg-ivory/20" />
                        )}
                        <div className="h-9 w-52 animate-pulse rounded-lg border border-ivory/15 bg-ivory/10 sm:w-64" />
                    </div>
                </div>

                {/* Footer / Pagination Line */}
                <div className="h-3.5 w-72 max-w-full animate-pulse rounded bg-ivory/15" />
            </header>

            {/* Table Skeleton matching DataTable */}
            <div className="w-full bg-background">
                <div className="overflow-x-auto border-b border-obsidian/10">
                    <Table className="w-full table-fixed border-collapse">
                        <TableHeader className="bg-ivory/60">
                            <TableRow className="border-b border-obsidian/10 hover:bg-transparent">
                                {Array.from({ length: columnCount }).map((_, idx) => (
                                    <TableHead
                                        key={idx}
                                        style={{ width: idx === 0 ? "320px" : "140px" }}
                                        className="h-11 px-4 sm:px-6"
                                    >
                                        <div className="h-3 w-20 animate-pulse rounded bg-obsidian/15" />
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>

                        <TableBody className="divide-y divide-obsidian/10">
                            {Array.from({ length: rowCount }).map((_, rowIdx) => (
                                <TableRow
                                    key={rowIdx}
                                    className="border-b border-obsidian/10 hover:bg-transparent"
                                >
                                    {Array.from({ length: columnCount }).map((_, colIdx) => (
                                        <TableCell key={colIdx} className="px-4 py-3.5 sm:px-6">
                                            {colIdx === 0 ? (
                                                <div className="space-y-1.5">
                                                    <div className="h-4 w-44 animate-pulse rounded bg-obsidian/15" />
                                                    <div className="h-3 w-28 animate-pulse rounded bg-obsidian/10" />
                                                </div>
                                            ) : (
                                                <div className="h-4 w-16 animate-pulse rounded bg-obsidian/10" />
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                {/* Bottom Pagination Bar Skeleton */}
                <div className="flex items-center justify-between px-4 py-3 sm:px-6">
                    <div className="h-3.5 w-24 animate-pulse rounded bg-obsidian/10" />
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-20 animate-pulse rounded-md border border-obsidian/10 bg-obsidian/5" />
                        <div className="h-8 w-16 animate-pulse rounded-md border border-obsidian/10 bg-obsidian/5" />
                    </div>
                </div>
            </div>
        </main>
    );
}