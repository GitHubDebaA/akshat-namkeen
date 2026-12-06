"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Mail, MapPin, Phone, Search, Users, UserRoundCheck, UserRoundX, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import AdminListToolbar from "@/components/admin/shared/AdminListToolbar";
import { formatPrice } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type Range = "all" | "30d" | "90d" | "365d";
type PhoneFilter = "ALL" | "HAS_PHONE" | "MISSING_PHONE";
type CustomerRow = {
    id: string;
    name: string;
    email: string;
    mobile: string | null;
    mobileSource: "PROFILE" | "ADDRESS" | null;
    city: string | null;
    state: string | null;
    createdAt: string;
    totalOrders: number;
    lifetimeValue: number;
    averageOrderValue: number;
    lastOrderAt: string | null;
};
type ReportPayload = {
    summary: { totalCustomers: number; withPhone: number; missingPhone: number };
    customers: CustomerRow[];
    pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

const rangeOptions: { value: Range; label: string }[] = [
    { value: "all", label: "All time" },
    { value: "30d", label: "Joined in last 30 days" },
    { value: "90d", label: "Joined in last 90 days" },
    { value: "365d", label: "Joined in last year" },
];
const phoneOptions: { value: PhoneFilter; label: string }[] = [
    { value: "ALL", label: "All phone statuses" },
    { value: "HAS_PHONE", label: "Phone on file" },
    { value: "MISSING_PHONE", label: "Missing phone" },
];

function formatDate(value: string | null) {
    if (!value) return "—";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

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
        ...customers.map((customer) => [customer.id, customer.name, customer.email, customer.mobile, customer.mobileSource, customer.city, customer.state, customer.createdAt, customer.totalOrders, customer.lifetimeValue, customer.averageOrderValue, customer.lastOrderAt]),
    ];
    const blob = new Blob([lines.map((line) => line.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "customer-report.csv";
    link.click();
    URL.revokeObjectURL(url);
}

function Metric({ label, value, icon: Icon, accent }: { label: string; value: number; icon: typeof Users; accent: string }) {
    return (
        <article className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-black text-slate-800">{value.toLocaleString()}</p>
            </div>
            <span className={`flex h-10 w-10 items-center justify-center rounded-full ${accent}`}><Icon size={18} aria-hidden="true" /></span>
        </article>
    );
}

function CustomerReportSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true" aria-label="Loading customer report">
            <span className="sr-only" role="status">Loading customer report</span>
            <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div className="space-y-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-7 w-64" /><Skeleton className="h-4 w-80 max-w-full" /></div>
            </header>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }, (_, index) => (
                    <div key={index} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="space-y-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-7 w-20" /></div>
                        <Skeleton className="h-10 w-10 rounded-full" />
                    </div>
                ))}
            </div>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-50 p-4 xl:flex-row xl:items-center">
                    <div className="space-y-2"><Skeleton className="h-5 w-44" /><Skeleton className="h-3 w-52" /></div>
                    <div className="flex flex-col gap-2 sm:flex-row"><Skeleton className="h-9 w-64" /><Skeleton className="h-9 w-48" /><Skeleton className="h-9 w-44" /></div>
                </div>
                <Skeleton className="h-12 w-full rounded-none" />
                <div className="space-y-5 p-4">
                    {Array.from({ length: 6 }, (_, index) => (
                        <div key={index} className="grid grid-cols-6 items-center gap-4">
                            <div className="col-span-2 space-y-2"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-48" /></div>
                            <Skeleton className="h-4 w-28" />
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-4 w-10" />
                            <Skeleton className="h-4 w-24" />
                        </div>
                    ))}
                </div>
                <div className="flex justify-between border-t border-slate-200 p-4"><Skeleton className="h-4 w-32" /><div className="flex gap-2"><Skeleton className="h-8 w-20" /><Skeleton className="h-8 w-20" /></div></div>
            </section>
        </div>
    );
}

export default function CustomerReportsView() {
    const [range, setRange] = useState<Range>("all");
    const [phone, setPhone] = useState<PhoneFilter>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [report, setReport] = useState<ReportPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setPage(1);
            setSearch(query.trim());
        }, 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams({ range, phone, search, page: String(page) });
        setLoading(true);
        void fetch(`/api/admin/customer-report?${params.toString()}`, { cache: "no-store" })
            .then(async (response) => {
                if (!response.ok) throw new Error("Unable to load the customer report.");
                return response.json() as Promise<ReportPayload>;
            })
            .then((result) => {
                if (active) {
                    setReport(result);
                    setError(null);
                }
            })
            .catch((cause: unknown) => {
                if (active) setError(cause instanceof Error ? cause.message : "Unable to load the customer report.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [range, phone, search, page]);

    const rangeLabel = useMemo(() => rangeOptions.find((item) => item.value === range)?.label ?? "All time", [range]);
    const phoneLabel = useMemo(() => phoneOptions.find((item) => item.value === phone)?.label ?? "All phone statuses", [phone]);
    const summary = report?.summary ?? { totalCustomers: 0, withPhone: 0, missingPhone: 0 };
    const firstRow = report?.pagination.total ? (page - 1) * 25 + 1 : 0;
    const lastRow = Math.min(page * 25, report?.pagination.total ?? 0);

    if (loading && !report) return <CustomerReportSkeleton />;

    return (
        <div>
            <header className="p-4 border-b border-ivory/50 space-y-2">
                {/* customer kpis */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {/* Total Customers */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50">
                            Total Customers
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.totalCustomers.toLocaleString()}</div>
                    </div>

                    {/* Customers with Phone Numbers */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50 truncate">
                            Customers with Phone Numbers
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.withPhone.toLocaleString()}</div>
                    </div>

                    {/* Customers without Phone Numbers */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50 truncate">
                            Customers without Phone Numbers
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.missingPhone.toLocaleString()}</div>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-ivory/50">
                            Customers
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <button
                                        type="button"
                                        className="relative inline-flex h-auto w-fit cursor-pointer items-center gap-1.5 p-0 pb-0.5 text-xl font-semibold leading-none text-ivory focus:outline-none after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-current after:scale-x-0 after:origin-center after:transition-transform after:duration-300 hover:after:scale-x-100"
                                    >
                                        All Customers
                                        <ChevronDown className="!size-5 stroke-[2.5]" />
                                    </button>
                                }
                            />
                            <DropdownMenuContent className="w-[30vw] border-obsidian/10 p-0 shadow-lg">
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel className="px-3 py-2 font-bold">
                                        By Created Date
                                    </DropdownMenuLabel>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers - This Month</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers - Last Month</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers - In Last 30 Days</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers - In Last 90 Days</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers - This Year</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Customers - Last Year</DropdownMenuItem>
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <div className="group relative w-48 sm:w-70 2xl:w-100">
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
                            className="h-10 cursor-pointer rounded-lg border border-ivory/25 bg-obsidian/90 pl-9 pr-3 text-sm text-ivory caret-project_primary shadow-none transition-all duration-200 placeholder:text-ivory/50 hover:border-ivory/60 hover:shadow-[0_0_12px_rgba(255,255,255,0.18)] focus:cursor-text focus:border-project_primary focus:text-project_primary focus:placeholder:text-project_primary/70 focus:shadow-none focus-visible:border-project_primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-project_primary focus-visible:ring-offset-0"
                        />
                    </div>
                </div>
                <div>
                    <div className="mt-1 text-sm text-ivory/50">
                        {`Showing ${firstRow.toLocaleString()}–${lastRow.toLocaleString()} of ${(report?.pagination.total ?? 0).toLocaleString()} customers · Buying patterns exclude canceled and refunded orders`}
                    </div>
                </div>
            </header>

            <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
                    Signup currently does not ask for a separate profile phone number. This report uses the profile number when present, otherwise the customer’s preferred saved address number. Existing customers without either are marked “Missing”.
                </div>
                {error && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1320px] table-fixed text-left text-sm">
                        <thead className="text-xs text-slate-600">
                            <tr>
                                <th colSpan={4} className="border-b border-r border-slate-200 bg-slate-100 px-4 py-2 text-center font-bold uppercase tracking-wider">Customer profile</th>
                                <th colSpan={4} className="border-b border-slate-200 bg-red-50 px-4 py-2 text-center font-bold uppercase tracking-wider text-red-900">Buying pattern</th>
                            </tr>
                            <tr className="border-b border-slate-200 bg-slate-50">
                                <th className="px-3 py-2.5 font-bold">Customer</th>
                                <th className="px-3 py-2.5 font-bold">Contact number</th>
                                <th className="px-3 py-2.5 font-bold">City / State</th>
                                <th className="px-3 py-2.5 font-bold">Joined</th>
                                <th className="px-3 py-2.5 text-center font-bold">Total orders</th>
                                <th className="px-3 py-2.5 text-right font-bold">Lifetime spend</th>
                                <th className="px-3 py-2.5 text-right font-bold">Avg. order value</th>
                                <th className="px-3 py-2.5 font-bold">Last purchase</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {report?.customers.map((customer) => (
                                <tr key={customer.id} className="transition-colors hover:bg-slate-50">
                                    <td className="px-3 py-2.5">
                                        <p className="font-semibold text-slate-800">{customer.name}</p>
                                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Mail size={12} aria-hidden="true" />{customer.email}</p>
                                        <p className="mt-1 font-mono text-[10px] text-slate-400">{customer.id}</p>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        {customer.mobile ? <>
                                            <p className="flex items-center gap-1.5 font-medium text-slate-700"><Phone size={13} aria-hidden="true" />{customer.mobile}</p>
                                            <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">{customer.mobileSource === "ADDRESS" ? "Saved address" : "Profile"}</p>
                                        </> : <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">Missing</span>}
                                    </td>
                                    <td className="px-3 py-2.5 text-xs text-slate-600">{customer.city || customer.state ? <span className="flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{[customer.city, customer.state].filter(Boolean).join(", ")}</span> : "—"}</td>
                                    <td className="px-3 py-2.5 text-xs text-slate-600">{formatDate(customer.createdAt)}</td>
                                    <td className="px-3 py-2.5 text-center font-semibold text-slate-700">{customer.totalOrders}</td>
                                    <td className="px-3 py-2.5 text-right font-semibold text-slate-800">{formatAmount(customer.lifetimeValue)}</td>
                                    <td className="px-3 py-2.5 text-right text-slate-600">{formatAmount(customer.averageOrderValue)}</td>
                                    <td className="px-3 py-2.5 text-xs text-slate-600">{formatDate(customer.lastOrderAt)}</td>
                                </tr>
                            ))}
                            {!loading && !report?.customers.length && <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">No customers match these filters.</td></tr>}
                            {loading && !report && <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">Loading customer report…</td></tr>}
                        </tbody>
                    </table>
                </div>
                <footer className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
                    <span className="text-xs text-slate-500">{rangeLabel}</span>
                    <div className="flex items-center gap-2">
                        <Button type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
                        <span className="min-w-20 text-center text-xs text-slate-600">Page {page} of {report?.pagination.totalPages ?? 1}</span>
                        <Button type="button" variant="outline" size="sm" disabled={page >= (report?.pagination.totalPages ?? 1) || loading} onClick={() => setPage((value) => value + 1)}>Next</Button>
                    </div>
                </footer>
            </section>
        </div>
    );
}
