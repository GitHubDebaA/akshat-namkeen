"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageListHeader, RangeOption } from "@/components/ui/crm/PageHeader";
import { DataTable } from "@/components/ui/datatable";
import {
    getOrderColumns,
    statusLabels,
    type OrderSortConfig,
    type OrderSortKey,
} from "./columns";
import {
    loadOrders,
    updateOrderAction,
    type AdminOrder,
    type OrdersPayload,
    type OrderTab,
} from "./actions";
import type { OrderStatus } from "@/types/order";
import { cn } from "@/lib/utils";

const ORDER_STATUS_OPTIONS: RangeOption<OrderTab>[] = [
    { value: "ALL", label: "All Orders" },
    { value: "PENDING", label: "All Pending Orders" },
    { value: "PROCESSING", label: "All Processing Orders" },
    { value: "CONFIRMED", label: "All Confirmed Orders" },
    { value: "PACKED", label: "All Packed Orders" },
    { value: "SHIPPED", label: "All Shipped Orders" },
    { value: "OUT_FOR_DELIVERY", label: "All Out for Delivery Orders" },
    { value: "DELIVERED", label: "All Delivered Orders" },
    { value: "CANCELLED", label: "All Cancelled Orders" },
];

function formatAmount(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safeValue);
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

function printPackingSlip(order: AdminOrder) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
        toast.error("Allow pop-ups to print packing slips.");
        return;
    }

    const slip = `<article class="slip">
    <header><div><h1>Akshat Namkeen</h1><p>Packing slip · #${escapeHtml(
        order.orderNumber
    )}</p></div><strong>${escapeHtml(
        new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
            new Date(order.createdAt)
        )
    )}</strong></header>
    <section><h2>Ship to</h2><p><b>${escapeHtml(
        order.shippingAddress.name
    )}</b><br>${escapeHtml(order.shippingAddress.phone)}<br>${escapeHtml(
        order.shippingAddress.addressLine1
    )}${order.shippingAddress.addressLine2
            ? `, ${escapeHtml(order.shippingAddress.addressLine2)}`
            : ""
        }<br>${escapeHtml(
            `${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}`
        )}</p></section>
    <section><h2>Items</h2><table><thead><tr><th>Product</th><th>Variant</th><th>Qty</th></tr></thead><tbody>${order.items
            .map(
                (item) =>
                    `<tr><td>${escapeHtml(item.productName)}</td><td>${escapeHtml(
                        item.variantName
                    )}</td><td>${item.quantity}</td></tr>`
            )
            .join("")}</tbody></table></section>
    <footer><span>Payment: ${escapeHtml(
                order.payment.method
            )} · ${escapeHtml(order.payment.status)}</span><b>Total ${escapeHtml(
                formatAmount(order.total)
            )}</b></footer>
  </article>`;

    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Order packing slip</title><style>
    *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#111;margin:0}.slip{padding:28px;max-width:760px;margin:0 auto}header,footer{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #ddd;padding-bottom:14px}header h1{font-size:20px;margin:0 0 5px}header p,footer{font-size:12px;color:#555}section{padding:14px 0;border-bottom:1px solid #ddd}h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px}p{line-height:1.55;margin:0}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:8px;border-bottom:1px solid #eee}footer{border:0;padding-top:14px}@media print{.slip{max-width:none;padding:14mm}}
  </style></head><body>${slip}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 300);
}

function adjustSummaryForTransition(
    summary: OrdersPayload["summary"],
    prevStatus: OrderStatus,
    nextStatus: OrderStatus
): OrdersPayload["summary"] {
    const isPending = (s: OrderStatus) => s === "PROCESSING" || s === "CONFIRMED";
    const isTransit = (s: OrderStatus) =>
        s === "PACKED" || s === "SHIPPED" || s === "OUT_FOR_DELIVERY";

    return {
        ...summary,
        pending:
            summary.pending -
            (isPending(prevStatus) ? 1 : 0) +
            (isPending(nextStatus) ? 1 : 0),
        processing:
            summary.processing -
            (isTransit(prevStatus) ? 1 : 0) +
            (isTransit(nextStatus) ? 1 : 0),
        delivered:
            summary.delivered -
            (prevStatus === "DELIVERED" ? 1 : 0) +
            (nextStatus === "DELIVERED" ? 1 : 0),
        cancelledThisMonth:
            summary.cancelledThisMonth + (nextStatus === "CANCELLED" ? 1 : 0),
    };
}

export default function OrdersHelper({
    initialPayload,
}: {
    initialPayload: OrdersPayload;
}) {
    const router = useRouter();
    const [payload, setPayload] = useState<OrdersPayload>(initialPayload);
    const [tab, setTab] = useState<OrderTab>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [updatingOrderIds, setUpdatingOrderIds] = useState<Set<string>>(
        () => new Set()
    );
    const [openSummaryOrderId, setOpenSummaryOrderId] = useState<string | null>(
        null
    );

    const [sortConfig, setSortConfig] = useState<OrderSortConfig>({
        key: "createdAt",
        direction: "desc",
    });

    const [isPending, startTransition] = useTransition();
    const [loadError, setLoadError] = useState<string | null>(null);
    const skipInitialFetch = useRef(true);
    const fetchSequence = useRef(0);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setPage(1);
            setSearch(query.trim());
        }, 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    const refreshOrders = useCallback(() => {
        const seq = ++fetchSequence.current;
        startTransition(async () => {
            try {
                const result = await loadOrders({
                    tab,
                    search,
                    page,
                });
                if (seq === fetchSequence.current) {
                    setPayload(result);
                    setLoadError(null);
                }
            } catch (error) {
                if (seq === fetchSequence.current) {
                    const message =
                        error instanceof Error ? error.message : "Unable to load orders.";
                    setLoadError(message);
                    toast.error(message);
                }
            }
        });
    }, [tab, search, page]);

    useEffect(() => {
        if (skipInitialFetch.current) {
            skipInitialFetch.current = false;
            return;
        }
        refreshOrders();
    }, [refreshOrders]);

    const toggleSort = useCallback((key: OrderSortKey) => {
        setSortConfig((prev) =>
            prev.key === key
                ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
                : { key, direction: "desc" }
        );
    }, []);

    const handleViewOrder = useCallback(
        (order: AdminOrder) => {
            router.push(`/admin/orders/${order.id}`);
        },
        [router]
    );

    const handleQuickStatusChange = useCallback(
        async (order: AdminOrder, nextStatus: OrderStatus) => {
            if (updatingOrderIds.has(order.id)) return;

            setUpdatingOrderIds((prev) => {
                const next = new Set(prev);
                next.add(order.id);
                return next;
            });

            try {
                await updateOrderAction({
                    orderId: order.id,
                    status: nextStatus,
                });

                setPayload((prev) => {
                    const updatedOrders = prev.orders
                        .map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
                        .filter((o) => {
                            if (tab === "ALL") return true;
                            if (tab === "PENDING")
                                return o.status === "PROCESSING" || o.status === "CONFIRMED";
                            return o.status === tab;
                        });

                    return {
                        ...prev,
                        orders: updatedOrders,
                        summary: adjustSummaryForTransition(
                            prev.summary,
                            order.status,
                            nextStatus
                        ),
                    };
                });

                toast.success(
                    `Order #${order.orderNumber} marked as ${statusLabels[nextStatus]}.`
                );
            } catch (error) {
                toast.error(
                    error instanceof Error ? error.message : "Unable to update order."
                );
            } finally {
                setUpdatingOrderIds((prev) => {
                    const next = new Set(prev);
                    next.delete(order.id);
                    return next;
                });
            }
        },
        [updatingOrderIds, tab]
    );

    const handleCopyOrderNumber = useCallback((orderNumber: string) => {
        navigator.clipboard?.writeText(orderNumber);
        toast.success(`Copied #${orderNumber}`);
    }, []);

    const columns = useMemo(
        () =>
            getOrderColumns({
                sortConfig,
                updatingOrderIds,
                openSummaryOrderId,
                onSummaryOpenChange: setOpenSummaryOrderId,
                onSort: toggleSort,
                onViewOrder: handleViewOrder,
                onQuickStatusChange: handleQuickStatusChange,
                onPrintSlip: printPackingSlip,
                onCopyOrderNumber: handleCopyOrderNumber,
            }),
        [
            sortConfig,
            updatingOrderIds,
            openSummaryOrderId,
            toggleSort,
            handleViewOrder,
            handleQuickStatusChange,
            handleCopyOrderNumber,
        ]
    );

    const sortedOrders = useMemo(() => {
        const list = [...payload.orders];
        list.sort((a, b) => {
            const mul = sortConfig.direction === "asc" ? 1 : -1;
            if (sortConfig.key === "orderNumber") {
                return a.orderNumber.localeCompare(b.orderNumber) * mul;
            }
            if (sortConfig.key === "createdAt") {
                return (
                    (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
                    mul
                );
            }
            return (a.total - b.total) * mul;
        });
        return list;
    }, [payload.orders, sortConfig]);

    const { summary, pagination } = payload;
    const firstRow = pagination.total
        ? (pagination.page - 1) * pagination.pageSize + 1
        : 0;
    const lastRow = Math.min(
        pagination.page * pagination.pageSize,
        pagination.total
    );

    return (
        <main>
            <PageListHeader<OrderTab>
                eyebrow="Orders"
                dropdownLabel="By Status"
                rangeOptions={ORDER_STATUS_OPTIONS}
                selectedRange={tab}
                onRangeChange={(value) => {
                    setTab(value);
                    setPage(1);
                }}
                searchQuery={query}
                onSearchChange={setQuery}
                searchPlaceholder="Search orders, customers, or items..."
                kpis={[
                    { label: "Total Orders", value: summary.total },
                    { label: "Pending Orders", value: summary.pending },
                    { label: "In Transit / Packed", value: summary.processing },
                    { label: "Cancelled (Month)", value: summary.cancelledThisMonth },
                    { label: "Delivered Orders", value: summary.delivered },
                ]}
                actions={
                    <button
                        type="button"
                        onClick={() => { }}
                        className="h-9 cursor-pointer rounded-lg border border-ivory/25 bg-obsidian/90 px-3.5 text-sm font-semibold text-ivory transition-colors hover:border-ivory/60"
                    >
                        Actions
                    </button>
                }
                pagination={{
                    firstRow,
                    lastRow,
                    total: pagination.total,
                    entityName: "orders",
                }}
                footnote="Manage, review, and process customer orders from your store."
            />

            {loadError && (
                <p
                    role="alert"
                    className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 sm:px-6"
                >
                    {loadError}
                </p>
            )}

            <DataTable
                columns={columns}
                data={sortedOrders}
                getRowId={(order) => order.id}
                isLoading={isPending}
                minTableWidth="min-w-[1190px]"
                className={cn(
                    "transition-all duration-200",
                    openSummaryOrderId &&
                    "pointer-events-none select-none blur-[2px] opacity-65"
                )}
                emptyMessage={
                    loadError
                        ? "Orders could not be loaded."
                        : "No orders match these filters."
                }
                pagination={{
                    page: pagination.page,
                    pageSize: pagination.pageSize,
                    total: pagination.total,
                    onPageChange: setPage,
                }}
            />
        </main>
    );
}