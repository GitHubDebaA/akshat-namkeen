"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Mail, MapPin, MoreHorizontal, Phone, PhoneOff, Search, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { loadCustomerReport } from "./actions";
import type { CustomerPhoneFilter, CustomerReport, CustomerReportRange } from "@/lib/data/customer";
import { formatDate, formatPrice } from "@/lib/utils";

type Range = CustomerReportRange;
type PhoneFilter = CustomerPhoneFilter;
type ReportPayload = CustomerReport;
type CustomerRow = CustomerReport["customers"][number];
type SortKey = "name" | "createdAt" | "totalOrders" | "lifetimeValue" | "averageOrderValue" | "lastOrderAt";

const rangeOptions: { value: Range; label: string }[] = [
    { value: "all", label: "All Customers" },
    { value: "30d", label: "Joined in last 30 days" },
    { value: "90d", label: "Joined in last 90 days" },
    { value: "365d", label: "Joined in last year" },
];

function formatAmount(value: number) {
    return formatPrice(Number.isFinite(value) ? value : 0);
}

function csvCell(value: string | number | null) {
    const text = value === null ? "" : String(value);
    const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
}

function exportCustomers(customers: CustomerRow[]) {
    const lines = [
        ["Customer ID", "Name", "Email", "Phone", "Phone source", "City", "State", "Joined", "Orders", "Lifetime spend (INR)", "Average order value (INR)", "Last purchase"],
        ...customers.map((c) => [
            c.id, c.name, c.email, c.mobile, c.mobileSource, c.city, c.state,
            c.createdAt, c.totalOrders, c.lifetimeValue, c.averageOrderValue, c.lastOrderAt,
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

function CustomerReportSkeleton() {
    return (
        <div className="space-y-4" aria-busy="true" aria-label="Loading customer report">
            <Skeleton className="h-36 w-full rounded-none" />
            <div className="space-y-3 bg-white p-4">
                {Array.from({ length: 8 }, (_, index) => (
                    <Skeleton key={index} className="h-10 w-full" />
                ))}
            </div>
        </div>
    );
}

export default function CustomerListView({ initialReport }: { initialReport: ReportPayload }) {
    const [range, setRange] = useState<Range>("all");
    const [phone, setPhone] = useState<PhoneFilter>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
        key: "lifetimeValue",
        dir: "desc",
    });
    const [report, setReport] = useState<ReportPayload | null>(initialReport);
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

    function toggleSort(key: SortKey) {
        setSort((prev) =>
            prev.key === key
                ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
                : { key, dir: "desc" }
        );
    }

    const rangeLabel = useMemo(
        () => rangeOptions.find((item) => item.value === range)?.label ?? "All Customers",
        [range]
    );
    const summary = report?.summary ?? { totalCustomers: 0, withPhone: 0, missingPhone: 0 };
    const total = report?.pagination.total ?? 0;
    const firstRow = total ? (page - 1) * 25 + 1 : 0;
    const lastRow = Math.min(page * 25, total);

    if (isPending && !report) return <CustomerReportSkeleton />;

    return (
        <div>
            <header className="space-y-4 border-b border-ivory/15 bg-obsidian p-4 text-ivory sm:px-6">
                {/* Compact CRM KPIs */}
                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
                    <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-ivory/45">
                            Total Customers
                        </div>
                        <div className="mt-0.5 text-lg font-black tabular-nums text-ivory">
                            {summary.totalCustomers.toLocaleString()}
                        </div>
                    </div>
                    <div>
                        <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-ivory/45">
                            Phone on File
                        </div>
                        <div className="mt-0.5 text-lg font-black tabular-nums text-ivory">
                            {summary.withPhone.toLocaleString()}
                        </div>
                    </div>
                    <div>
                        <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-ivory/45">
                            Missing Phone
                        </div>
                        <div className="mt-0.5 text-lg font-black tabular-nums text-ivory">
                            {summary.missingPhone.toLocaleString()}
                        </div>
                    </div>
                </div>

                {/* Title Dropdown + Filters + Search */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-ivory/45">
                            Customers
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <button
                                        type="button"
                                        className="relative inline-flex h-auto w-fit cursor-pointer items-center gap-1.5 p-0 pb-0.5 text-xl font-semibold leading-none text-ivory focus:outline-none after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-current after:scale-x-0 after:origin-center after:transition-transform after:duration-300 hover:after:scale-x-100"
                                    >
                                        {rangeLabel}
                                        <ChevronDown className="!size-5 stroke-[2.5]" />
                                    </button>
                                }
                            />
                            <DropdownMenuContent className="w-64 border-obsidian/10 p-0 shadow-lg">
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel className="px-3 py-2 font-bold">
                                        By Created Date
                                    </DropdownMenuLabel>
                                    {rangeOptions.map((opt) => (
                                        <DropdownMenuItem
                                            key={opt.value}
                                            onClick={() => {
                                                setRange(opt.value);
                                                setPage(1);
                                            }}
                                            className="flex cursor-pointer items-center justify-between gap-4 rounded-none px-3 py-2 hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                        >
                                            <span>{opt.label}</span>
                                            {range === opt.value && <Check className="!size-4 shrink-0" />}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Focus-Reactive Search Input */}
                        <div className="group relative w-52 sm:w-64">
                            <Search
                                size={15}
                                aria-hidden="true"
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ivory/50 transition-colors duration-200 group-[:hover:not(:focus-within)]:text-ivory group-focus-within:text-project_primary"
                            />
                            <Input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search customers..."
                                aria-label="Search customers"
                                className="h-9 cursor-pointer rounded-lg border border-ivory/25 bg-obsidian/90 pl-9 pr-3 text-sm text-ivory caret-project_primary shadow-none transition-all duration-200 placeholder:text-ivory/50 hover:border-ivory/60 hover:shadow-[0_0_12px_rgba(255,255,255,0.18)] focus:cursor-text focus:border-project_primary focus:text-project_primary focus:placeholder:text-project_primary/70 focus:shadow-none focus-visible:border-project_primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-project_primary focus-visible:ring-offset-0"
                            />
                        </div>
                    </div>
                </div>

                <div className="text-xs text-ivory/45">
                    Showing {firstRow.toLocaleString()}–{lastRow.toLocaleString()} of {total.toLocaleString()} customers · Buying patterns exclude canceled and refunded orders
                </div>
            </header>

            {/* Modern Compact CRM Table (Identical to Orders Table) */}
            <section className="overflow-hidden border-b border-obsidian/10 bg-white shadow-xs">
                {error && (
                    <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                        {error}
                    </p>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1120px] table-fixed text-left text-sm">
                        <thead className="border-b border-obsidian/15 bg-slate-50/80 text-slate-600">
                            <tr>
                                <th className="w-[230px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("name")}
                                        className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                                    >
                                        Customer
                                        <ArrowUpDown className="size-3.5 opacity-60" />
                                    </button>
                                </th>
                                <th className="w-[175px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
                                    Contact
                                </th>
                                <th className="w-[155px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
                                    Location
                                </th>
                                <th className="w-[115px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("createdAt")}
                                        className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                                    >
                                        Joined
                                        <ArrowUpDown className="size-3.5 opacity-60" />
                                    </button>
                                </th>
                                <th className="w-[95px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("totalOrders")}
                                        className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                                    >
                                        Orders
                                        <ArrowUpDown className="size-3.5 opacity-60" />
                                    </button>
                                </th>
                                <th className="w-[130px] px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("lifetimeValue")}
                                        className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                                    >
                                        Lifetime Spend
                                        <ArrowUpDown className="size-3.5 opacity-60" />
                                    </button>
                                </th>
                                <th className="w-[115px] px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("averageOrderValue")}
                                        className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                                    >
                                        Avg. Order
                                        <ArrowUpDown className="size-3.5 opacity-60" />
                                    </button>
                                </th>
                                <th className="w-[115px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("lastOrderAt")}
                                        className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                                    >
                                        Last Order
                                        <ArrowUpDown className="size-3.5 opacity-60" />
                                    </button>
                                </th>
                                <th className="w-[56px] px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider">
                                    Action
                                </th>
                            </tr>
                        </thead>

                        <tbody className={`divide-y divide-slate-100 ${isPending ? "opacity-60" : ""}`}>
                            {sortedCustomers.map((customer) => {
                                const location = [customer.city, customer.state].filter(Boolean).join(", ");
                                return (
                                    <tr key={customer.id} className="transition-colors hover:bg-ivory/60">
                                        {/* Customer Avatar + Truncated Name/Email */}
                                        <td className="px-3 py-2 align-middle">
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <div className="min-w-0 flex-1">
                                                    <p title={customer.name} className="truncate text-sm font-bold leading-tight text-slate-800">
                                                        {customer.name}
                                                    </p>
                                                    <p title={customer.email} className="truncate text-[11px] leading-tight text-slate-500">
                                                        {customer.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        {/* Contact Badge (Identical Badge Geometry to Orders Table) */}
                                        <td className="px-3 py-2 align-middle">
                                            {customer.mobile ? (
                                                <div className="min-w-0">
                                                    <span className="inline-flex max-w-full items-center gap-1.5 text-xs font-semibold leading-none whitespace-nowrap text-slate-800" >
                                                        <Phone size={12} className="shrink-0" aria-hidden="true" />
                                                        <span className="truncate tabular-nums">{customer.mobile}</span>
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-amber-700 whitespace-nowrap">
                                                    <PhoneOff size={12} className="shrink-0" aria-hidden="true" />
                                                    Missing
                                                </span>
                                            )}
                                        </td>

                                        {/* Location */}
                                        <td className="px-3 py-2 align-middle">
                                            {location ? (
                                                <span
                                                    title={location}
                                                    className="flex min-w-0 items-center gap-1 text-xs text-slate-600"
                                                >
                                                    <MapPin size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                                                    <span className="truncate">{location}</span>
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>

                                        {/* Joined */}
                                        <td className="px-3 py-2 align-middle whitespace-nowrap text-xs tabular-nums text-slate-600">
                                            {formatDate(customer.createdAt)}
                                        </td>

                                        {/* Total Orders Badge */}
                                        <td className="px-3 py-2 align-middle">
                                            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold leading-none tabular-nums text-slate-700 whitespace-nowrap">
                                                <ShoppingBag size={12} className="shrink-0 text-slate-500" aria-hidden="true" />
                                                {customer.totalOrders}
                                            </span>
                                        </td>

                                        {/* Lifetime Spend */}
                                        <td className="px-3 py-2 align-middle text-right font-black tabular-nums text-slate-800">
                                            {formatAmount(customer.lifetimeValue)}
                                        </td>

                                        {/* Avg Order Value */}
                                        <td className="px-3 py-2 align-middle text-right text-xs font-semibold tabular-nums text-slate-600">
                                            {formatAmount(customer.averageOrderValue)}
                                        </td>

                                        {/* Last Purchase */}
                                        <td className="px-3 py-2 align-middle whitespace-nowrap text-xs tabular-nums text-slate-600">
                                            {formatDate(customer.lastOrderAt)}
                                        </td>

                                        {/* Row Action Menu */}
                                        <td className="px-3 py-2 align-middle text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger
                                                    render={
                                                        <button
                                                            type="button"
                                                            aria-label={`Actions for ${customer.name}`}
                                                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus:outline-none"
                                                        >
                                                            <MoreHorizontal size={16} aria-hidden="true" />
                                                        </button>
                                                    }
                                                />
                                                <DropdownMenuContent align="end" className="w-44 p-0 shadow-lg">
                                                    <DropdownMenuItem
                                                        onClick={() => navigator.clipboard?.writeText(customer.email)}
                                                        className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                                    >
                                                        <Copy size={13} />
                                                        Copy Email
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onClick={() => {
                                                            window.location.href = `mailto:${customer.email}`;
                                                        }}
                                                        className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                                    >
                                                        <Mail size={13} />
                                                        Email Customer
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </td>
                                    </tr>
                                );
                            })}

                            {!isPending && !sortedCustomers.length && (
                                <tr>
                                    <td colSpan={9} className="p-12 text-center text-sm text-slate-500">
                                        No customers match these filters.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Footer (Matches Orders Table) */}
                <footer className="flex items-center justify-between border-t border-obsidian/10 px-4 py-2.5 text-xs text-slate-600">
                    <span>
                        Page {page} of {report?.pagination.totalPages ?? 1} ({total.toLocaleString()} customers)
                    </span>
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page <= 1 || isPending}
                            onClick={() => setPage((value) => Math.max(1, value - 1))}
                            className="h-8 cursor-pointer px-2.5"
                        >
                            <ChevronLeft className="size-4" />
                            Prev
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page >= (report?.pagination.totalPages ?? 1) || isPending}
                            onClick={() => setPage((value) => value + 1)}
                            className="h-8 cursor-pointer px-2.5"
                        >
                            Next
                            <ChevronRight className="size-4" />
                        </Button>
                    </div>
                </footer>
            </section>
        </div>
    );
}