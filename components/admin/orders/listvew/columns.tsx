"use client";

import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Banknote,
    Box,
    Building2,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    Eye,
    Loader2,
    Mail,
    MoreHorizontal,
    Package,
    PackageCheck,
    Printer,
    Truck,
    Wallet,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DataTableColumn } from "@/components/ui/datatable";
import type { OrderStatus } from "@/types/order";
import type { AdminOrder } from "./actions";

export type OrderSortKey = "orderNumber" | "createdAt" | "total";
export type SortDirection = "asc" | "desc";
export interface OrderSortConfig {
    key: OrderSortKey;
    direction: SortDirection;
}

export const statusLabels: Record<OrderStatus, string> = {
    PROCESSING: "Processing",
    CONFIRMED: "Confirmed",
    PACKED: "Packed",
    SHIPPED: "Shipped",
    OUT_FOR_DELIVERY: "Out for delivery",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
};

export const allowedNextStatus: Record<OrderStatus, OrderStatus[]> = {
    PROCESSING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PACKED", "CANCELLED"],
    PACKED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
    OUT_FOR_DELIVERY: ["SHIPPED", "DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
    CREDIT_CARD: "Credit Card",
    UPI: "UPI",
    COD: "COD",
    NET_BANKING: "Net Banking",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
    PAID: "Paid",
    PENDING: "Pending",
    FAILED: "Failed",
    REFUNDED: "Refunded",
};

interface BadgeConfig {
    label: string;
    icon: LucideIcon;
    tone: string;
}

function formatAmount(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safeValue);
}

function StatusBadge({
    icon: Icon,
    label,
    toneClass,
    title,
    spinning = false,
}: {
    icon: LucideIcon;
    label: string;
    toneClass: string;
    title?: string;
    spinning?: boolean;
}) {
    return (
        <span
            title={title ?? label}
            className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold leading-none ${toneClass}`}
        >
            <Icon
                className={`size-3 shrink-0 ${spinning ? "animate-spin" : ""}`}
                aria-hidden="true"
            />
            <span className="truncate">{label}</span>
        </span>
    );
}

function getOrderStatusConfig(status: OrderStatus): BadgeConfig {
    const label = statusLabels[status];
    switch (status) {
        case "CONFIRMED":
            return {
                label,
                tone: "border-sky-200 bg-sky-50 text-sky-700",
                icon: CheckCircle2,
            };
        case "PROCESSING":
            return {
                label,
                tone: "border-indigo-200 bg-indigo-50 text-indigo-700",
                icon: Package,
            };
        case "PACKED":
            return {
                label,
                tone: "border-violet-200 bg-violet-50 text-violet-700",
                icon: PackageCheck,
            };
        case "SHIPPED":
            return {
                label,
                tone: "border-blue-200 bg-blue-50 text-blue-700",
                icon: Box,
            };
        case "OUT_FOR_DELIVERY":
            return {
                label,
                tone: "border-cyan-200 bg-cyan-50 text-cyan-700",
                icon: Truck,
            };
        case "DELIVERED":
            return {
                label,
                tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
                icon: CheckCircle2,
            };
        case "CANCELLED":
            return {
                label,
                tone: "border-rose-200 bg-rose-50 text-rose-700",
                icon: XCircle,
            };
        default:
            return {
                label,
                tone: "border-amber-200 bg-amber-50 text-amber-700",
                icon: Clock,
            };
    }
}

function getPaymentBadgeConfig(payment: AdminOrder["payment"]): BadgeConfig {
    const methodLabel =
        PAYMENT_METHOD_LABELS[payment.method] ??
        payment.method.replaceAll("_", " ");
    const statusLabel =
        PAYMENT_STATUS_LABELS[payment.status] ?? payment.status;
    const label = `${methodLabel} & ${statusLabel}`;

    let icon: LucideIcon = CreditCard;
    if (payment.method === "UPI") icon = Wallet;
    else if (payment.method === "COD") icon = Banknote;
    else if (payment.method === "NET_BANKING") icon = Building2;

    let tone = "border-slate-200 bg-slate-50 text-slate-700";
    if (payment.status === "PAID") {
        tone = "border-emerald-200 bg-emerald-50 text-emerald-700";
    } else if (payment.status === "PENDING") {
        tone = "border-amber-200 bg-amber-50 text-amber-700";
    } else if (payment.status === "REFUNDED" || payment.status === "FAILED") {
        tone = "border-rose-200 bg-rose-50 text-rose-700";
    }

    return { label, icon, tone };
}

function displayDate(value: string) {
    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

export function getOrderColumns({
    sortConfig,
    updatingOrderIds,
    openSummaryOrderId,
    onSummaryOpenChange,
    onSort,
    onViewOrder,
    onQuickStatusChange,
    onPrintSlip,
    onCopyOrderNumber,
}: {
    sortConfig: OrderSortConfig;
    updatingOrderIds: Set<string>;
    openSummaryOrderId: string | null;
    onSummaryOpenChange: (orderId: string | null) => void;
    onSort: (key: OrderSortKey) => void;
    onViewOrder: (order: AdminOrder) => void;
    onQuickStatusChange: (order: AdminOrder, nextStatus: OrderStatus) => void;
    onPrintSlip: (order: AdminOrder) => void;
    onCopyOrderNumber: (orderNumber: string) => void;
}): DataTableColumn<AdminOrder>[] {
    const renderSortIcon = (key: OrderSortKey) => {
        if (sortConfig.key !== key) {
            return <ArrowUpDown className="size-3.5 opacity-50" />;
        }
        return sortConfig.direction === "asc" ? (
            <ArrowUp className="size-3.5 text-project_primary" />
        ) : (
            <ArrowDown className="size-3.5 text-project_primary" />
        );
    };

    return [
        {
            id: "order",
            size: 165,
            header: (
                <div className="flex items-center gap-2">
                    <div>
                        <button
                            type="button"
                            onClick={() => onSort("orderNumber")}
                            className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-obsidian"
                        >
                            Order No
                        </button>
                        <div className="text-[10px]">Date</div>
                    </div>
                    {renderSortIcon("orderNumber")}
                </div>
            ),
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                return (
                    <div className={`min-w-0 transition-opacity ${isUpdating ? "opacity-55" : ""}`}>
                        <p
                            title={`#${order.orderNumber}`}
                            className="truncate text-sm font-black leading-tight text-project_primary"
                        >
                            #{order.orderNumber}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] leading-tight tabular-nums text-obsidian/50">
                            {displayDate(order.createdAt)}
                        </p>
                    </div>
                );
            },
        },
        {
            id: "customer",
            header: "Customer",
            size: 215,
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                return (
                    <div className={`min-w-0 transition-opacity ${isUpdating ? "opacity-55" : ""}`}>
                        <p
                            title={order.customer.name}
                            className="truncate text-sm font-bold leading-tight text-obsidian"
                        >
                            {order.customer.name}
                        </p>
                        <p
                            title={order.customer.email}
                            className="mt-0.5 inline-flex max-w-full items-center truncate text-[11px] leading-tight text-obsidian/50"
                        >
                            <Mail className="mr-1 inline h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{order.customer.email}</span>
                        </p>
                    </div>
                );
            },
        },
        {
            id: "items",
            header: "Items Summary",
            size: 295,
            cellClassName: "overflow-visible",
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                const firstItem = order.items[0];
                const remaining = Math.max(0, order.items.length - 1);

                const subtotal =
                    "subtotal" in order && typeof order.subtotal === "number"
                        ? order.subtotal
                        : order.items.reduce(
                            (sum, item) =>
                                sum +
                                (("price" in item && typeof item.price === "number"
                                    ? item.price
                                    : "unitPrice" in item && typeof item.unitPrice === "number"
                                        ? item.unitPrice
                                        : 0) *
                                    item.quantity),
                            0
                        );
                const tax =
                    "tax" in order && typeof order.tax === "number" ? order.tax : 0;
                const shipping =
                    "shippingCost" in order && typeof order.shippingCost === "number"
                        ? order.shippingCost
                        : "shipping" in order && typeof order.shipping === "number"
                            ? order.shipping
                            : 0;

                return (
                    <div
                        className={`flex min-w-0 items-center gap-2.5 transition-opacity ${isUpdating ? "opacity-55" : ""
                            }`}
                    >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-obsidian/15 bg-ivory/60 text-[10px] font-bold text-obsidian/70">
                            {firstItem?.productName.slice(0, 2).toUpperCase() ?? "—"}
                        </span>

                        <div className="min-w-0 flex-1">
                            <p
                                className={`truncate text-xs font-medium text-obsidian/85 ${order.status === "CANCELLED" ? "line-through opacity-60" : ""
                                    }`}
                            >
                                {firstItem ? (
                                    <>
                                        {firstItem.productName}
                                        {firstItem.variantName ? ` · ${firstItem.variantName}` : ""}{" "}
                                        <span className="font-bold tabular-nums text-obsidian">
                                            × {firstItem.quantity}
                                        </span>
                                    </>
                                ) : (
                                    "No items"
                                )}
                            </p>

                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                                {remaining > 0 && (
                                    <>
                                        <span className="text-obsidian/50">
                                            {remaining} more {remaining === 1 ? "item" : "items"}
                                        </span>
                                        <span className="text-obsidian/25">·</span>
                                    </>
                                )}

                                {order.items.length > 0 && (
                                    <DropdownMenu
                                        open={openSummaryOrderId === order.id}
                                        onOpenChange={(open) =>
                                            onSummaryOpenChange(open ? order.id : null)
                                        }
                                    >
                                        <DropdownMenuTrigger
                                            render={
                                                <button
                                                    type="button"
                                                    className="cursor-pointer font-semibold text-project_primary underline-offset-2 hover:underline focus:outline-none"
                                                >
                                                    View summary
                                                </button>
                                            }
                                        />
                                        <DropdownMenuContent
                                            align="start"
                                            className="w-80 border-obsidian/15 bg-white p-0 shadow-xl"
                                        >
                                            <div className="border-b border-obsidian/10 bg-ivory/60 px-3.5 py-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-obsidian">
                                                        Order Summary · #{order.orderNumber}
                                                    </span>
                                                    <span className="text-[11px] font-medium text-obsidian/55">
                                                        {order.items.length}{" "}
                                                        {order.items.length === 1 ? "item" : "items"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="max-h-60 divide-y divide-obsidian/10 overflow-y-auto px-3.5">
                                                {order.items.map((item, idx) => {
                                                    const unitPrice =
                                                        "price" in item && typeof item.price === "number"
                                                            ? item.price
                                                            : "unitPrice" in item &&
                                                                typeof item.unitPrice === "number"
                                                                ? item.unitPrice
                                                                : 0;
                                                    const sku =
                                                        "sku" in item && typeof item.sku === "string"
                                                            ? item.sku
                                                            : item.variantName;

                                                    return (
                                                        <div
                                                            key={"id" in item ? String(item.id) : idx}
                                                            className="flex items-start justify-between gap-3 py-2.5 text-xs"
                                                        >
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate font-semibold text-obsidian">
                                                                    {item.productName}
                                                                </p>
                                                                <p className="mt-0.5 truncate font-mono text-[11px] text-obsidian/55">
                                                                    {sku ? `SKU: ${sku} · ` : ""}
                                                                    {formatAmount(unitPrice)} × {item.quantity}
                                                                </p>
                                                            </div>
                                                            <span className="shrink-0 font-bold tabular-nums text-obsidian">
                                                                {formatAmount(unitPrice * item.quantity)}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="space-y-1.5 border-t border-obsidian/10 bg-ivory/40 px-3.5 py-2.5 text-xs">
                                                <div className="flex justify-between text-obsidian/65">
                                                    <span>Subtotal</span>
                                                    <span className="tabular-nums">
                                                        {formatAmount(subtotal)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-obsidian/65">
                                                    <span>Tax</span>
                                                    <span className="tabular-nums">
                                                        {formatAmount(tax)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-obsidian/65">
                                                    <span>Shipping</span>
                                                    <span className="tabular-nums">
                                                        {shipping === 0 ? "Free" : formatAmount(shipping)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between border-t border-obsidian/10 pt-1.5 text-sm font-black text-obsidian">
                                                    <span>Grand Total</span>
                                                    <span className="tabular-nums text-project_primary">
                                                        {formatAmount(order.total)}
                                                    </span>
                                                </div>
                                            </div>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            id: "total",
            size: 130,
            headerClassName: "text-right",
            cellClassName: "text-right font-black tabular-nums text-obsidian",
            header: (
                <button
                    type="button"
                    onClick={() => onSort("total")}
                    className="inline-flex cursor-pointer items-center justify-end gap-1 hover:text-obsidian"
                >
                    Total
                    {renderSortIcon("total")}
                </button>
            ),
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                return (
                    <span className={isUpdating ? "opacity-55" : ""}>
                        {formatAmount(order.total)}
                    </span>
                );
            },
        },
        {
            id: "payment",
            header: "Payment & mode",
            size: 165,
            headerClassName: "text-left",
            cellClassName: "text-left",
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                const paymentBadge = getPaymentBadgeConfig(order.payment);
                return (
                    <div className={isUpdating ? "opacity-55" : ""}>
                        <StatusBadge
                            icon={paymentBadge.icon}
                            label={paymentBadge.label}
                            toneClass={paymentBadge.tone}
                        />
                    </div>
                );
            },
        },
        {
            id: "status",
            header: "Order Status",
            size: 155,
            headerClassName: "text-left",
            cellClassName: "text-left",
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                if (isUpdating) {
                    return (
                        <StatusBadge
                            icon={Loader2}
                            label="Updating..."
                            toneClass="border-obsidian/20 bg-ivory text-obsidian"
                            spinning
                        />
                    );
                }

                const statusBadge = getOrderStatusConfig(order.status);
                return (
                    <StatusBadge
                        icon={statusBadge.icon}
                        label={statusBadge.label}
                        toneClass={statusBadge.tone}
                    />
                );
            },
        },
        {
            id: "actions",
            header: "Action",
            size: 70,
            headerClassName: "text-right",
            cellClassName: "text-right overflow-visible",
            cell: (order) => {
                const isUpdating = updatingOrderIds.has(order.id);
                const nextStatuses = allowedNextStatus[order.status];

                if (isUpdating) {
                    return (
                        <button
                            type="button"
                            disabled
                            aria-label={`Updating order ${order.orderNumber}`}
                            className="inline-flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-md border border-obsidian/15 bg-ivory/60 text-obsidian/50"
                        >
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        </button>
                    );
                }

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <button
                                    type="button"
                                    aria-label={`Actions for order ${order.orderNumber}`}
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-transparent text-slate-500 transition-colors hover:border-slate-200 hover:bg-white hover:text-zinc-900 focus:outline-none"
                                >
                                    <MoreHorizontal className="size-4" aria-hidden="true" />
                                </button>
                            }
                        />
                        <DropdownMenuContent
                            align="end"
                            className="w-52 border-obsidian/10 p-0 shadow-lg"
                        >
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="px-3 py-2 text-xs font-bold text-obsidian/60">
                                    Order #{order.orderNumber}
                                </DropdownMenuLabel>
                                <DropdownMenuItem
                                    onClick={() => onViewOrder(order)}
                                    className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                >
                                    <Eye className="size-3.5 text-slate-500" />
                                    View Order Details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => onPrintSlip(order)}
                                    className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                >
                                    <Printer className="size-3.5 text-slate-500" />
                                    Print Packing Slip
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => onCopyOrderNumber(order.orderNumber)}
                                    className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                >
                                    <Copy className="size-3.5 text-slate-500" />
                                    Copy Order Number
                                </DropdownMenuItem>
                            </DropdownMenuGroup>

                            {nextStatuses.length > 0 && (
                                <>
                                    <DropdownMenuSeparator className="my-0" />
                                    <DropdownMenuGroup>
                                        <DropdownMenuLabel className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-obsidian/45">
                                            Quick Transition
                                        </DropdownMenuLabel>
                                        {nextStatuses.map((next) => (
                                            <DropdownMenuItem
                                                key={next}
                                                onClick={() => onQuickStatusChange(order, next)}
                                                className={`flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory ${next === "CANCELLED"
                                                        ? "text-rose-600 focus:text-rose-700"
                                                        : ""
                                                    }`}
                                            >
                                                <CheckCircle2 className="size-3.5" />
                                                Mark as {statusLabels[next]}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuGroup>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];
}