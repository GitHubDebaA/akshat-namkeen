import { Skeleton } from "@/components/ui/skeleton";

export function InsightsSkeleton() {
    return (
        <div
            className="space-y-6"
            aria-busy="true"
            aria-label="Loading customer insights"
        >
            <span className="sr-only" role="status">
                Loading customer insights
            </span>

            {/* Title & Subtitle */}
            <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-2">
                    <Skeleton className="h-7 w-56" />
                    <Skeleton className="h-4 w-80 max-w-full" />
                </div>
            </header>

            {/* 4 KPI Metric Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => (
                    <div
                        key={index}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                        <div className="space-y-2">
                            <Skeleton className="h-3 w-28" />
                            <Skeleton className="h-7 w-20" />
                            <Skeleton className="h-3 w-24" />
                        </div>
                        <Skeleton className="h-10 w-10 rounded-full" />
                    </div>
                ))}
            </div>

            {/* Visitor Locations Map Card */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-3 w-64 max-w-full" />
                    </div>
                    <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-[360px] w-full rounded-none" />
                <div className="border-t border-slate-100 px-4 py-2">
                    <Skeleton className="h-3 w-96 max-w-full" />
                </div>
            </section>

            {/* Live Activity Feed Table Card */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center">
                    <div className="space-y-2">
                        <Skeleton className="h-3 w-28" />
                        <Skeleton className="h-5 w-44" />
                        <Skeleton className="h-3 w-64 max-w-full" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Skeleton className="h-9 w-40" />
                        <Skeleton className="h-9 w-40" />
                        <Skeleton className="h-9 w-56" />
                        <Skeleton className="h-9 w-24" />
                    </div>
                </div>

                <div className="divide-y divide-slate-100">
                    {Array.from({ length: 6 }, (_, index) => (
                        <div key={index} className="flex items-center gap-4 px-4 py-3">
                            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                            <div className="w-40 space-y-1.5">
                                <Skeleton className="h-3.5 w-28" />
                                <Skeleton className="h-2.5 w-36" />
                            </div>
                            <Skeleton className="h-5 w-24 rounded" />
                            <div className="flex-1 space-y-1.5">
                                <Skeleton className="h-3.5 w-48" />
                                <Skeleton className="h-2.5 w-32" />
                            </div>
                            <Skeleton className="h-3.5 w-28" />
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}