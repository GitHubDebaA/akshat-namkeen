"use client";

import { useEffect, useState } from "react";
import { Building2, ChevronLeft, ChevronRight, Download, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import AdminListToolbar from "@/components/admin/shared/AdminListToolbar";
import type { Order } from "@/types/order";
import { formatPrice } from "@/lib/utils";

type AdminOrder = Order & { customer: { name: string; email: string } };
type Payload = { orders: AdminOrder[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
type StatusFilter = "ALL" | "PENDING" | "PROCESSING" | "DELIVERED" | "CANCELLED";
type DateFilter = "ALL" | "TODAY" | "7D" | "30D";
type PaymentFilter = "ALL" | "PAID" | "PENDING" | "FAILED" | "REFUNDED";

const statusOptions: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: "All order statuses" }, { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" }, { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
];
const dateOptions: { value: DateFilter; label: string }[] = [
    { value: "ALL", label: "All dates" }, { value: "TODAY", label: "Today" },
    { value: "7D", label: "Last 7 days" }, { value: "30D", label: "Last 30 days" },
];
const paymentOptions: { value: PaymentFilter; label: string }[] = [
    { value: "ALL", label: "All payments" }, { value: "PAID", label: "Paid" },
    { value: "PENDING", label: "Pending payment" }, { value: "FAILED", label: "Failed" },
    { value: "REFUNDED", label: "Refunded" },
];

function csvCell(value: string | number) {
    const text = String(value);
    const safe = /^[=+@\-\t\r]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
}

function exportOrders(orders: AdminOrder[]) {
    const rows = [
        ["Order", "Customer", "Email", "Phone", "City", "Items", "Total (INR)", "Payment", "Status", "Date"],
        ...orders.map((order) => [
            order.orderNumber, order.customer.name, order.customer.email, order.shippingAddress.phone,
            order.shippingAddress.city, order.items.map((item) => item.productName + " x" + item.quantity).join("; "),
            order.total, order.payment.status, order.status, order.createdAt,
        ]),
    ];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "order-report.csv";
    link.click();
    URL.revokeObjectURL(url);
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

function statusClass(status: Order["status"]) {
    if (status === "DELIVERED") return "bg-emerald-50 text-emerald-700";
    if (status === "CANCELLED") return "bg-rose-50 text-rose-700";
    if (status === "PROCESSING" || status === "CONFIRMED") return "bg-amber-50 text-amber-700";
    return "bg-slate-100 text-slate-700";
}

function FilterCombo<T extends string>({ label, value, options, onChange }: {
    label: string;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
}) {
    const selectedLabel = options.find((option) => option.value === value)?.label ?? options[0].label;
    return (
        <Combobox items={options.map((option) => option.label)} value={selectedLabel} onValueChange={(next) => {
            const selected = options.find((option) => option.label === next);
            if (selected) onChange(selected.value);
        }}>
            <ComboboxInput aria-label={label} className="w-40" />
            <ComboboxContent><ComboboxList>{options.map((option) => <ComboboxItem key={option.value} value={option.label}>{option.label}</ComboboxItem>)}</ComboboxList><ComboboxEmpty>No matching filter.</ComboboxEmpty></ComboboxContent>
        </Combobox>
    );
}

export default function OrderReportsView() {
    const [status, setStatus] = useState<StatusFilter>("ALL");
    const [date, setDate] = useState<DateFilter>("ALL");
    const [payment, setPayment] = useState<PaymentFilter>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [payload, setPayload] = useState<Payload | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => { setPage(1); setSearch(query.trim()); }, 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        const params = new URLSearchParams({ tab: status, date, payment, search, page: String(page) });
        void fetch("/api/admin/orders?" + params.toString(), { cache: "no-store" })
            .then(async (response) => {
                if (!response.ok) throw new Error("Unable to load the order report.");
                return response.json() as Promise<Payload>;
            })
            .then((result) => { if (active) { setPayload(result); setError(null); } })
            .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load the order report."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [status, date, payment, search, page, refreshKey]);

    const orders = payload?.orders ?? [];
    const currentPage = payload?.pagination.page ?? 1;
    const pageSize = payload?.pagination.pageSize ?? 25;
    const totalPages = payload?.pagination.totalPages ?? 1;
    const updateList = (update: () => void) => { setPage(1); update(); };

    return (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <AdminListToolbar
                eyebrow="Orders"
                title="Order report"
                icon={<Building2 size={21} aria-hidden="true" />}
                meta={(payload?.pagination.total ?? 0).toLocaleString() + " orders · Filter and search the order list"}
                filters={<>
                    <FilterCombo label="Filter orders by status" value={status} options={statusOptions} onChange={(value) => updateList(() => setStatus(value))} />
                    <FilterCombo label="Filter orders by date" value={date} options={dateOptions} onChange={(value) => updateList(() => setDate(value))} />
                    <FilterCombo label="Filter orders by payment" value={payment} options={paymentOptions} onChange={(value) => updateList(() => setPayment(value))} />
                </>}
                search={<div className="relative w-full sm:w-64">
                    <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this list..." aria-label="Search orders" className="h-9 rounded-md border-slate-300 pl-9 shadow-none focus-visible:border-project_primary focus-visible:ring-0" />
                </div>}
                actions={<div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setRefreshKey((value) => value + 1)} className="h-9 border-slate-300" aria-label="Refresh order report" title="Refresh order report"><RefreshCw size={15} /></Button>
                    <Button type="button" size="sm" onClick={() => exportOrders(orders)} disabled={!orders.length} className="h-9 bg-project_primary text-white"><Download size={15} /> Export</Button>
                </div>}
            />

            {error && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-sm text-rose-700">{error}</p>}
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1320px] table-fixed text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                            <th className="w-12 px-3 py-3 text-right">#</th><th className="w-36 px-3 py-3">Order</th><th className="w-56 px-3 py-3">Customer</th><th className="w-64 px-3 py-3">Items</th><th className="w-32 px-3 py-3">Phone</th><th className="w-32 px-3 py-3">City</th><th className="w-32 px-3 py-3 text-right">Total</th><th className="w-32 px-3 py-3">Payment</th><th className="w-40 px-3 py-3">Fulfillment</th><th className="w-36 px-3 py-3">Created</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading && Array.from({ length: 7 }, (_, index) => (
                            <tr key={"skeleton-" + index} className="h-12">
                                <td colSpan={10} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                            </tr>
                        ))}
                        {!loading && orders.map((order, index) => (
                            <tr key={order.id} className="h-12 transition-colors hover:bg-slate-50">
                                <td className="px-3 py-2 text-right text-xs text-slate-400">{(currentPage - 1) * pageSize + index + 1}</td>
                                <td className="px-3 py-2"><span className="font-semibold text-project_primary" title={order.orderNumber}>#{order.orderNumber}</span></td>
                                <td className="px-3 py-2"><div className="truncate font-medium text-slate-800" title={order.customer.name}>{order.customer.name}</div><div className="truncate text-xs text-slate-500" title={order.customer.email}>{order.customer.email}</div></td>
                                <td className="px-3 py-2"><div className="truncate text-slate-700" title={order.items.map((item) => item.productName + " × " + item.quantity).join(", ")}>{order.items.map((item) => item.productName + " × " + item.quantity).join(", ") || "—"}</div></td>
                                <td className="px-3 py-2 text-slate-600" title={order.shippingAddress.phone}>{order.shippingAddress.phone}</td>
                                <td className="px-3 py-2 text-slate-600" title={[order.shippingAddress.city, order.shippingAddress.state].filter(Boolean).join(", ")}>{order.shippingAddress.city || "—"}</td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-800">{formatPrice(order.total)}</td>
                                <td className="px-3 py-2"><span className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">{order.payment.status}</span></td>
                                <td className="px-3 py-2"><span className={"inline-flex rounded-full px-2 py-1 text-[10px] font-semibold " + statusClass(order.status)}>{order.status.replaceAll("_", " ")}</span></td>
                                <td className="px-3 py-2 text-xs text-slate-600">{formatDate(order.createdAt)}</td>
                            </tr>
                        ))}
                        {!loading && !orders.length && <tr><td colSpan={10} className="px-4 py-14 text-center text-sm text-slate-500">No orders match these filters.</td></tr>}
                    </tbody>
                </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-slate-500">Showing {payload?.pagination.total ? ((currentPage - 1) * pageSize + 1).toLocaleString() : 0}–{Math.min(currentPage * pageSize, payload?.pagination.total ?? 0).toLocaleString()} of {(payload?.pagination.total ?? 0).toLocaleString()} orders</span>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={currentPage <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft /> Previous</Button>
                    <span className="min-w-20 text-center text-xs text-slate-600">Page {currentPage} of {totalPages}</span>
                    <Button type="button" variant="outline" size="sm" disabled={currentPage >= totalPages || loading} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next <ChevronRight /></Button>
                </div>
            </div>
        </section>
    );
}
