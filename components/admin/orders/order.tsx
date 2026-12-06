"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Banknote, Check, Ban, Box, CheckCircle2, ChevronDown, Clock3, CreditCard, Download, Eye, Filter, MoreHorizontal, PackageCheck, Pencil, Printer, RefreshCw, Search, ShoppingCart, Truck, Wallet, type LucideIcon, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import type { Order, OrderStatus } from "@/types/order";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatPrice } from "@/lib/utils";

type AdminOrder = Order & { customer: { name: string; email: string } };
type OrderSummary = { total: number; pending: number; processing: number; cancelledThisMonth: number; delivered: number };
type OrdersPayload = { orders: AdminOrder[]; summary: OrderSummary; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
type OrderTab = "ALL" | "PENDING" | "PROCESSING" | "DELIVERED" | "CANCELLED";
type DateFilter = "ALL" | "TODAY" | "7D" | "30D";
type PaymentFilter = "ALL" | "PAID" | "PENDING" | "FAILED" | "REFUNDED";
type OrderEditForm = { status: OrderStatus; courierName: string; trackingNumber: string; estimatedDelivery: string };

export type SortKey = "orderNumber" | "createdAt" | "total";
export type SortDirection = "asc" | "desc";
export interface SortConfig {
    key: SortKey;
    direction: SortDirection;
}

const statusLabels: Record<OrderStatus, string> = {
    PROCESSING: "Processing",
    CONFIRMED: "Confirmed",
    PACKED: "Packed",
    SHIPPED: "Shipped",
    OUT_FOR_DELIVERY: "Out for delivery",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
};
const allowedNextStatus: Record<OrderStatus, OrderStatus[]> = {
    PROCESSING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PACKED", "CANCELLED"],
    PACKED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
    OUT_FOR_DELIVERY: ["SHIPPED", "DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};
const dateOptions: { value: DateFilter; label: string }[] = [
    { value: "ALL", label: "Date: All time" },
    { value: "TODAY", label: "Date: Today" },
    { value: "7D", label: "Date: Last 7 days" },
    { value: "30D", label: "Date: Last 30 days" },
];
const paymentOptions: { value: PaymentFilter; label: string }[] = [
    { value: "ALL", label: "Payment: All" },
    { value: "PAID", label: "Payment: Paid" },
    { value: "PENDING", label: "Payment: Pending" },
    { value: "FAILED", label: "Payment: Failed" },
    { value: "REFUNDED", label: "Payment: Refunded" },
];
const orderTabs: { value: OrderTab; label: string }[] = [
    { value: "ALL", label: "All Orders" },
    { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" },
    { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
];

function getEditForm(order: AdminOrder): OrderEditForm {
    return {
        status: order.status,
        courierName: order.tracking?.courier ?? "",
        trackingNumber: order.tracking?.trackingNumber ?? "",
        estimatedDelivery: order.tracking?.estimatedDelivery?.slice(0, 10) ?? "",
    };
}

function displayDate(value: string, time = false) {
    return new Intl.DateTimeFormat("en-IN", time
        ? { dateStyle: "medium", timeStyle: "short" }
        : { dateStyle: "medium" }).format(new Date(value));
}

function statusTone(status: OrderStatus) {
    if (status === "DELIVERED") return "border-emerald-200 bg-emerald-50 text-emerald-700";
    if (status === "CANCELLED") return "border-rose-200 bg-rose-50 text-rose-700";
    if (status === "PROCESSING" || status === "CONFIRMED") return "border-amber-200 bg-amber-50 text-amber-700";
    return "border-project_primary/20 bg-project_primary/10 text-project_primary";
}

function paymentTone(status: AdminOrder["payment"]["status"]) {
    if (status === "PAID") return "bg-emerald-50 text-emerald-700";
    if (status === "REFUNDED" || status === "FAILED") return "bg-rose-50 text-rose-700";
    return "bg-amber-50 text-amber-700";
}

function safeCsvCell(value: string | number) {
    const text = String(value);
    const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
}

function exportOrders(orders: AdminOrder[]) {
    const rows = [
        ["Order", "Date", "Customer", "Email", "Items", "Total INR", "Payment", "Payment method", "Status", "Tracking number"],
        ...orders.map((order) => [
            order.orderNumber,
            order.createdAt,
            order.customer.name,
            order.customer.email,
            order.items.map((item) => `${item.productName} (${item.variantName}) x${item.quantity}`).join("; "),
            order.total.toFixed(2),
            order.payment.status,
            order.payment.method,
            order.status,
            order.tracking?.trackingNumber ?? "",
        ]),
    ];
    const blob = new Blob([rows.map((row) => row.map(safeCsvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orders.csv";
    anchor.click();
    URL.revokeObjectURL(url);
}

function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (character) => {
        if (character === "&") return "&amp;";
        if (character === "<") return "&lt;";
        if (character === ">") return "&gt;";
        if (character === '"') return "&quot;";
        return "&#39;";
    });
}

function printPackingSlips(orders: AdminOrder[]) {
    if (!orders.length) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
        toast.error("Allow pop-ups to print packing slips.");
        return;
    }
    const slips = orders.map((order) => `<article class="slip">
        <header><div><h1>Akshat Namkeen</h1><p>Packing slip · #${escapeHtml(order.orderNumber)}</p></div><strong>${escapeHtml(displayDate(order.createdAt))}</strong></header>
        <section><h2>Ship to</h2><p><b>${escapeHtml(order.shippingAddress.name)}</b><br>${escapeHtml(order.shippingAddress.phone)}<br>${escapeHtml(order.shippingAddress.addressLine1)}${order.shippingAddress.addressLine2 ? `, ${escapeHtml(order.shippingAddress.addressLine2)}` : ""}<br>${escapeHtml(`${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}`)}</p></section>
        <section><h2>Items</h2><table><thead><tr><th>Product</th><th>Variant</th><th>Qty</th></tr></thead><tbody>${order.items.map((item) => `<tr><td>${escapeHtml(item.productName)}</td><td>${escapeHtml(item.variantName)}</td><td>${item.quantity}</td></tr>`).join("")}</tbody></table></section>
        <footer><span>Payment: ${escapeHtml(order.payment.method)} · ${escapeHtml(order.payment.status)}</span><b>Total ${escapeHtml(formatPrice(order.total))}</b></footer>
    </article>`).join("");
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Order packing slips</title><style>
        *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#111;margin:0}.slip{padding:28px;max-width:760px;margin:0 auto;page-break-after:always}.slip:last-child{page-break-after:auto}header,footer{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #ddd;padding-bottom:14px}header h1{font-size:20px;margin:0 0 5px}header p,footer{font-size:12px;color:#555}section{padding:14px 0;border-bottom:1px solid #ddd}h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px}p{line-height:1.55;margin:0}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:8px;border-bottom:1px solid #eee}footer{border:0;padding-top:14px}@media print{.slip{max-width:none;padding:14mm}}
    </style></head><body>${slips}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 300);
}

function MetricCard({ title, value, caption, icon: Icon, accent }: {
    title: string;
    value: string;
    caption: string;
    icon: LucideIcon;
    accent: string;
}) {
    return (
        <article className={`flex items-center justify-between rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm ${accent}`}>
            <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</p>
                <p className="text-2xl font-black text-slate-800">{value}</p>
                <p className="mt-1 text-[10px] font-bold text-slate-500">{caption}</p>
            </div>
            <span className="mr-1 flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 text-slate-600"><Icon size={18} aria-hidden="true" /></span>
        </article>
    );
}

function OrdersPageSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true" aria-label="Loading orders">
            <span className="sr-only" role="status">Loading order management</span>
            <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-2"><Skeleton className="h-7 w-44" /><Skeleton className="h-4 w-80 max-w-full" /></div>
                <div className="flex gap-2"><Skeleton className="h-9 w-36" /><Skeleton className="h-9 w-20" /><Skeleton className="h-9 w-32" /></div>
            </header>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => <div key={index} className="flex items-center justify-between rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm"><div className="space-y-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-7 w-20" /><Skeleton className="h-3 w-28" /></div><Skeleton className="h-10 w-10 rounded-full" /></div>)}
            </div>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                    <Skeleton className="h-4 w-52" />
                    <div className="flex gap-2"><Skeleton className="h-10 w-64" /><Skeleton className="h-10 w-11" /><Skeleton className="h-10 w-11" /><Skeleton className="h-10 w-11" /></div>
                </div>
                <div className="overflow-x-auto">
                    <div className="min-w-[1180px]">
                        <div className="grid grid-cols-[105px_140px_210px_300px_130px_150px_170px_120px] gap-3 border-b border-slate-200 bg-slate-50 px-3 py-3">
                            {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-4 w-20" />)}
                        </div>
                        {Array.from({ length: 7 }, (_, index) => (
                            <div key={index} className="grid h-14 grid-cols-[105px_140px_210px_300px_130px_150px_170px_120px] items-center gap-3 border-b border-slate-100 px-3">
                                <Skeleton className="h-4 w-20" /><Skeleton className="h-4 w-24" />
                                <div className="space-y-1.5"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-40" /></div>
                                <Skeleton className="h-4 w-52" /><Skeleton className="h-4 w-20" />
                                <Skeleton className="h-6 w-24 rounded-md" /><Skeleton className="h-6 w-28 rounded-md" /><Skeleton className="ml-auto h-8 w-20" />
                            </div>
                        ))}
                    </div>
                </div>
                <div className="flex justify-between border-t border-slate-200 bg-slate-50 p-4"><Skeleton className="h-4 w-40" /><div className="flex gap-2"><Skeleton className="h-8 w-20" /><Skeleton className="h-8 w-20" /></div></div>
            </section>
        </div>
    );
}

export default function ManageOrdersView() {
    const [orders, setOrders] = useState<AdminOrder[]>([]);
    const [summary, setSummary] = useState<OrderSummary>({ total: 0, pending: 0, processing: 0, cancelledThisMonth: 0, delivered: 0 });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
    const [activeOrder, setActiveOrder] = useState<AdminOrder | null>(null);
    const [editForm, setEditForm] = useState<OrderEditForm | null>(null);
    const [tab, setTab] = useState<OrderTab>("ALL");
    const [dateFilter, setDateFilter] = useState<DateFilter>("ALL");
    const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ page: 1, pageSize: 25, total: 0, totalPages: 1 });
    const requestSequence = useRef(0);
    const [sortConfig, setSortConfig] = useState<SortConfig>({
        key: "createdAt",
        direction: "desc",
    });

    const loadOrders = useCallback(async () => {
        const requestId = ++requestSequence.current;
        setLoading(true);
        try {
            const params = new URLSearchParams({ tab, date: dateFilter, payment: paymentFilter, search, page: String(page) });
            const response = await fetch(`/api/admin/orders?${params.toString()}`, { cache: "no-store" });
            if (!response.ok) throw new Error("Unable to load orders.");
            const result = await response.json() as OrdersPayload;
            if (requestId !== requestSequence.current) return;
            setOrders(result.orders);
            setSummary(result.summary);
            setPagination(result.pagination);
            setLoadError(null);
        } catch (error) {
            if (requestId !== requestSequence.current) return;
            const message = error instanceof Error ? error.message : "Unable to load orders.";
            setLoadError(message);
            toast.error(message);
        } finally {
            if (requestId === requestSequence.current) setLoading(false);
        }
    }, [tab, dateFilter, paymentFilter, search, page]);

    useEffect(() => {
        void loadOrders();
        return () => { requestSequence.current += 1; };
    }, [loadOrders]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setPage(1);
            setSearch(query.trim());
        }, 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    const dateLabel = dateOptions.find((option) => option.value === dateFilter)?.label ?? "Date: All time";
    const paymentLabel = paymentOptions.find((option) => option.value === paymentFilter)?.label ?? "Payment: All";

    function editOrder(order: AdminOrder) {
        setActiveOrder(order);
        setEditForm(getEditForm(order));
    }

    async function saveOrder() {
        if (!activeOrder || !editForm) return;
        setSavingOrderId(activeOrder.id);
        try {
            const response = await fetch("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    orderId: activeOrder.id,
                    status: editForm.status,
                    courierName: editForm.courierName,
                    trackingNumber: editForm.trackingNumber,
                    estimatedDelivery: editForm.estimatedDelivery || null,
                }),
            });
            const result = await response.json() as { message?: string };
            if (!response.ok) throw new Error(result.message || "Unable to update order.");
            toast.success(`Order #${activeOrder.orderNumber} updated.`);
            setActiveOrder(null);
            setEditForm(null);
            await loadOrders();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Unable to update order.");
        } finally {
            setSavingOrderId(null);
        }
    }

    function toggleSort(key: SortKey): void {
        setSortConfig((prev) => {
            if (prev.key === key) {
                return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
            }
            return { key, direction: "desc" };
        });
    }

    function renderSortIcon(key: SortKey): React.ReactNode {
        if (sortConfig.key !== key) {
            return <ArrowUpDown className="size-3.5 opacity-50" />;
        }
        return sortConfig.direction === "asc" ? (
            <ArrowUp className="size-3.5 text-project_primary" />
        ) : (
            <ArrowDown className="size-3.5 text-project_primary" />
        );
    }

    if (loading) return <OrdersPageSkeleton />;

    return (
        <div>
            <header className="p-4 border-b border-ivory/50 space-y-2">
                {/* order kpis */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {/* Total Orders */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50 truncate">
                            Total Orders
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.total.toLocaleString()}</div>
                    </div>

                    {/* Pending Orders */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50 truncate">
                            Pending Orders
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.pending.toLocaleString()}</div>
                    </div>

                    {/* Cancelled Orders */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50 truncate">
                            Cancelled Orders
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.cancelledThisMonth.toLocaleString()}</div>
                    </div>

                    {/* Delivered Orders */}
                    <div>
                        <div className="text-xs uppercase tracking-wider text-ivory/50 truncate">
                            Delivered Orders
                        </div>
                        <div className="text-lg font-black text-ivory">{summary.delivered.toLocaleString()}</div>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-ivory/50">
                            Orders
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <button
                                        type="button"
                                        className="relative inline-flex h-auto w-fit cursor-pointer items-center gap-1.5 p-0 pb-0.5 text-xl font-semibold leading-none text-ivory focus:outline-none after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-current after:scale-x-0 after:origin-center after:transition-transform after:duration-300 hover:after:scale-x-100"
                                    >
                                        All Orders
                                        <ChevronDown className="!size-5 stroke-[2.5]" />
                                    </button>
                                }
                            />
                            <DropdownMenuContent className="w-[30vw] border-obsidian/10 p-0 shadow-lg">
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel className="px-3 py-2 font-bold">
                                        By Status
                                    </DropdownMenuLabel>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Pending Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Processing Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Confirm Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Packed Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Shipped Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Out for Delivery Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Delivered Orders</DropdownMenuItem>
                                    <DropdownMenuItem className="flex items-center justify-between gap-4 rounded-none px-3 py-2 cursor-pointer hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory">All Cancelled Orders</DropdownMenuItem>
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
                            placeholder="Search orders..."
                            aria-label="Search orders"
                            className="h-10 cursor-pointer rounded-lg border border-ivory/25 bg-obsidian/90 pl-9 pr-3 text-sm text-ivory caret-project_primary shadow-none transition-all duration-200 placeholder:text-ivory/50 hover:border-ivory/60 hover:shadow-[0_0_12px_rgba(255,255,255,0.18)] focus:cursor-text focus:border-project_primary focus:text-project_primary focus:placeholder:text-project_primary/70 focus:shadow-none focus-visible:border-project_primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-project_primary focus-visible:ring-offset-0"
                        />
                    </div>
                </div>
                <div>
                    <div className="mt-1 text-sm text-ivory/50">
                        Manage, review, and process customer orders from your store.
                    </div>
                </div>
            </header>

            <div className="overflow-hidden bg-white shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1180px] table-fixed text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                            <tr>
                                <th className="w-[105px] px-3 py-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("orderNumber")}
                                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold uppercase tracking-wider hover:text-zinc-900"
                                    >
                                        Order
                                        {renderSortIcon("orderNumber")}
                                    </button>
                                </th>
                                <th className="w-[140px] px-3 py-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("createdAt")}
                                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold uppercase tracking-wider hover:text-zinc-900"
                                    >
                                        Date
                                        {renderSortIcon("createdAt")}
                                    </button>
                                </th>
                                <th className="w-[200px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">Customer</th>
                                <th className="w-[250px] px-3 py-2.5 text-xs font-bold uppercase tracking-wider">Items summary</th>
                                <th className="w-[115px] px-3 py-2.5 text-right">
                                    <button
                                        type="button"
                                        onClick={() => toggleSort("total")}
                                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold uppercase tracking-wider hover:text-zinc-900"
                                    >
                                        Total
                                        {renderSortIcon("total")}
                                    </button>
                                </th>
                                <th className="w-[165px] px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Payment Mode & Status</th>
                                <th className="w-[155px] px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Order Status</th>
                                <th className="w-[70px] px-3 py-2.5 text-right text-xs font-bold uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {orders.map((order) => {
                                const firstItem = order.items[0];
                                const remaining = Math.max(0, order.items.length - 1);
                                return <tr key={order.id} className={`transition-colors hover:bg-slate-50 ${order.status === "CANCELLED" ? "opacity-75" : ""}`}>
                                    <td className="px-3 py-2.5"><span className="font-black text-project_primary">#{order.orderNumber}</span></td>
                                    <td className="px-3 py-2.5 text-xs text-slate-600">{displayDate(order.createdAt, true)}</td>
                                    <td className="px-3 py-2.5">
                                        <p className="max-w-[190px] truncate text-sm font-bold text-slate-800" title={order.customer.name}>{order.customer.name}</p>
                                        <p className="mt-0.5 max-w-[190px] truncate text-[10px] text-slate-500" title={order.customer.email}>{order.customer.email}</p>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-[10px] font-bold text-slate-600">{firstItem?.productName.slice(0, 2).toUpperCase() ?? "—"}</span>
                                            <p className={`max-w-64 truncate text-xs font-medium text-slate-700 ${order.status === "CANCELLED" ? "line-through" : ""}`}>
                                                {firstItem ? `${firstItem.productName}${firstItem.variantName ? ` · ${firstItem.variantName}` : ""}` : "No items"}{remaining > 0 && <span className="text-slate-400"> and {remaining} more</span>}
                                            </p>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 text-right font-black text-slate-800">{formatPrice(order.total)}</td>
                                    <td className="px-3 py-2.5 text-center">
                                        <span className={`inline-flex rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${paymentTone(order.payment.status)}`}>{order.payment.status}</span>
                                        <p className="mt-1.5 text-[10px] font-medium text-slate-500">{order.payment.method.replaceAll("_", " ")}</p>
                                    </td>
                                    <td className="px-3 py-2.5 text-center"><span className={`inline-flex rounded border px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${statusTone(order.status)}`}><Box size={12} className="mr-1" aria-hidden="true" />{statusLabels[order.status]}</span></td>
                                    <td className="px-3 py-2.5 text-right"><Button type="button" variant="outline" size="sm" onClick={() => editOrder(order)} className="border-slate-300 text-slate-700"><Eye size={14} aria-hidden="true" />{allowedNextStatus[order.status].length ? "Review" : "Details"}</Button></td>
                                </tr>;
                            })}
                            {!orders.length && <tr><td colSpan={8} className="p-12 text-center text-sm text-slate-500">{loadError ? "Orders could not be loaded." : "No orders match these filters."}</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
