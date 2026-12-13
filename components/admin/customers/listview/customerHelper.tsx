"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Download } from "lucide-react";
import { PageListHeader, RangeOption } from "@/components/ui/crm/PageHeader";
import { DataTable } from "@/components/ui/datatable";
import {
    getCustomerColumns,
    type CustomerRow,
    type CustomerSortKey,
} from "./columns";
import { loadCustomerReport } from "./actions";
import type {
    CustomerPhoneFilter,
    CustomerReport,
    CustomerReportRange,
} from "@/lib/data/customer";

const RANGE_OPTIONS: RangeOption<CustomerReportRange>[] = [
    { value: "all", label: "All Customers" },
    { value: "30d", label: "Joined in last 30 days" },
    { value: "90d", label: "Joined in last 90 days" },
    { value: "365d", label: "Joined in last year" },
];

const PHONE_OPTIONS: { value: CustomerPhoneFilter; label: string }[] = [
    { value: "ALL", label: "All Phones" },
    { value: "MISSING_PHONE", label: "Missing Phone" },
];

const PAGE_SIZE = 25;

function csvCell(value: string | number | null) {
    const text = value === null ? "" : String(value);
    const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
}

function exportCustomers(customers: CustomerRow[]) {
    const lines = [
        [
            "Customer ID",
            "Name",
            "Email",
            "Phone",
            "Phone source",
            "City",
            "State",
            "Joined",
            "Orders",
            "Lifetime spend (INR)",
            "Average order value (INR)",
            "Last purchase",
        ],
        ...customers.map((c) => [
            c.id,
            c.name,
            c.email,
            c.mobile,
            c.mobileSource,
            c.city,
            c.state,
            c.createdAt,
            c.totalOrders,
            c.lifetimeValue,
            c.averageOrderValue,
            c.lastOrderAt,
        ]),
    ];
    const blob = new Blob(
        [lines.map((line) => line.map(csvCell).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "customer-report.csv";
    link.click();
    URL.revokeObjectURL(url);
}

export default function CustomerHelper({
    initialReport,
}: {
    initialReport: CustomerReport;
}) {
    const [range, setRange] = useState<CustomerReportRange>("all");
    const [phone, setPhone] = useState<CustomerPhoneFilter>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [sort, setSort] = useState<{ key: CustomerSortKey; dir: "asc" | "desc" }>({
        key: "lifetimeValue",
        dir: "desc",
    });

    const [report, setReport] = useState<CustomerReport>(initialReport);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const skipInitialLoad = useRef(true);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setPage(1);
            setSearch(query.trim());
        }, 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        if (skipInitialLoad.current) {
            skipInitialLoad.current = false;
            return;
        }
        let active = true;
        startTransition(async () => {
            try {
                const result = await loadCustomerReport({ range, phone, search, page });
                if (active) {
                    setReport(result);
                    setError(null);
                }
            } catch (cause: unknown) {
                if (active) {
                    setError(
                        cause instanceof Error
                            ? cause.message
                            : "Unable to load the customer report."
                    );
                }
            }
        });
        return () => {
            active = false;
        };
    }, [range, phone, search, page]);

    const toggleSort = useCallback((key: CustomerSortKey) => {
        setSort((prev) =>
            prev.key === key
                ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
                : { key, dir: "desc" }
        );
    }, []);

    const columns = useMemo(() => getCustomerColumns(toggleSort), [toggleSort]);

    const sortedCustomers = useMemo(() => {
        const list = [...(report?.customers ?? [])];
        list.sort((a, b) => {
            const mul = sort.dir === "asc" ? 1 : -1;
            if (sort.key === "name") return a.name.localeCompare(b.name) * mul;
            if (sort.key === "createdAt" || sort.key === "lastOrderAt") {
                const ta = a[sort.key] ? new Date(a[sort.key] as string).getTime() : 0;
                const tb = b[sort.key] ? new Date(b[sort.key] as string).getTime() : 0;
                return (ta - tb) * mul;
            }
            return ((a[sort.key] as number) - (b[sort.key] as number)) * mul;
        });
        return list;
    }, [report?.customers, sort]);

    const summary = report?.summary ?? {
        totalCustomers: 0,
        withPhone: 0,
        missingPhone: 0,
    };
    const total = report?.pagination.total ?? 0;
    const firstRow = total ? (page - 1) * PAGE_SIZE + 1 : 0;
    const lastRow = Math.min(page * PAGE_SIZE, total);

    return (
        <main>
            <PageListHeader<CustomerReportRange>
                eyebrow="Customers"
                dropdownLabel="By Created Date"
                rangeOptions={RANGE_OPTIONS}
                selectedRange={range}
                onRangeChange={(value) => {
                    setRange(value);
                    setPage(1);
                }}
                searchQuery={query}
                onSearchChange={setQuery}
                searchPlaceholder="Search customers..."
                kpis={[
                    { label: "Total Customers", value: summary.totalCustomers },
                    { label: "Phone on File", value: summary.withPhone },
                    { label: "Missing Phone", value: summary.missingPhone },
                ]}
                actions={
                    <>
                        {/* Phone Filter Segmented Control */}
                        <div className="inline-flex h-9 items-center rounded-lg border border-ivory/25 bg-obsidian/90 p-0.5 text-xs">
                            {PHONE_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                        setPhone(opt.value);
                                        setPage(1);
                                    }}
                                    className={`h-full cursor-pointer rounded-md px-2.5 font-medium transition-colors ${phone === opt.value
                                            ? "bg-ivory text-obsidian"
                                            : "text-ivory/70 hover:text-ivory"
                                        }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        {/* CSV Export Button */}
                        <button
                            type="button"
                            disabled={sortedCustomers.length === 0}
                            onClick={() => exportCustomers(sortedCustomers)}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-ivory/25 bg-obsidian/90 px-3 text-xs font-semibold text-ivory transition-colors hover:border-ivory/60 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Download size={14} />
                            Export CSV
                        </button>
                    </>
                }
                pagination={{
                    firstRow,
                    lastRow,
                    total,
                    entityName: "customers",
                }}
                footnote="Buying patterns exclude canceled and refunded orders"
            />

            {error && (
                <p
                    role="alert"
                    className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 sm:px-6"
                >
                    {error}
                </p>
            )}

            <DataTable
                columns={columns}
                data={sortedCustomers}
                getRowId={(customer) => customer.id}
                isLoading={isPending}
                minTableWidth="min-w-[1180px]"
                emptyMessage="No customers match these filters."
                pagination={{
                    page,
                    pageSize: PAGE_SIZE,
                    total,
                    onPageChange: setPage,
                }}
            />
        </main>
    );
}