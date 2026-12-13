"use client";

import {
    ArrowUpDown,
    Copy,
    Mail,
    MapPin,
    MoreHorizontal,
    Phone,
    PhoneOff,
    ShoppingBag,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DataTableColumn } from "@/components/ui/datatable";
import type { CustomerReport } from "@/lib/data/customer";
import { formatDate, formatPrice } from "@/lib/utils";

export type CustomerRow = CustomerReport["customers"][number];
export type CustomerSortKey =
    | "name"
    | "createdAt"
    | "totalOrders"
    | "lifetimeValue"
    | "averageOrderValue"
    | "lastOrderAt";

function formatAmount(value: number) {
    return formatPrice(Number.isFinite(value) ? value : 0);
}

export function getCustomerColumns(
    onSort: (key: CustomerSortKey) => void
): DataTableColumn<CustomerRow>[] {
    return [
        {
            id: "name",
            size: 240,
            header: (
                <button
                    type="button"
                    onClick={() => onSort("name")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                >
                    Customer
                    <ArrowUpDown className="size-3.5 opacity-60" />
                </button>
            ),
            cell: (customer) => (
                <div className="min-w-0">
                    <p
                        title={customer.name}
                        className="truncate text-sm font-bold leading-tight text-obsidian"
                    >
                        {customer.name}
                    </p>
                    <p
                        title={customer.email}
                        className="truncate text-[11px] leading-tight text-obsidian/50"
                    >
                        {customer.email}
                    </p>
                </div>
            ),
        },
        {
            id: "contact",
            header: "Contact",
            size: 175,
            cell: (customer) =>
                customer.mobile ? (
                    <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap text-xs font-semibold leading-none text-obsidian">
                        <Phone size={12} className="shrink-0" aria-hidden="true" />
                        <span className="truncate tabular-nums">{customer.mobile}</span>
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-amber-700">
                        <PhoneOff size={12} className="shrink-0" aria-hidden="true" />
                        Missing
                    </span>
                ),
        },
        {
            id: "location",
            header: "Location",
            size: 165,
            cell: (customer) => {
                const location = [customer.city, customer.state]
                    .filter(Boolean)
                    .join(", ");

                return location ? (
                    <span
                        title={location}
                        className="flex min-w-0 items-center gap-1 text-xs text-obsidian/70"
                    >
                        <MapPin size={12} className="shrink-0 text-obsidian/40" aria-hidden="true" />
                        <span className="truncate">{location}</span>
                    </span>
                ) : (
                    <span className="text-xs text-obsidian/40">—</span>
                );
            },
        },
        {
            id: "createdAt",
            size: 125,
            cellClassName: "whitespace-nowrap text-xs tabular-nums text-obsidian/70",
            header: (
                <button
                    type="button"
                    onClick={() => onSort("createdAt")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                >
                    Joined
                    <ArrowUpDown className="size-3.5 opacity-60" />
                </button>
            ),
            cell: (customer) => formatDate(customer.createdAt),
        },
        {
            id: "totalOrders",
            size: 110,
            header: (
                <button
                    type="button"
                    onClick={() => onSort("totalOrders")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                >
                    Orders
                    <ArrowUpDown className="size-3.5 opacity-60" />
                </button>
            ),
            cell: (customer) => (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-obsidian/15 bg-ivory/60 px-2.5 py-1 text-[11px] font-semibold leading-none tabular-nums text-obsidian">
                    <ShoppingBag size={12} className="shrink-0 text-obsidian/55" aria-hidden="true" />
                    {customer.totalOrders}
                </span>
            ),
        },
        {
            id: "lifetimeValue",
            size: 145,
            headerClassName: "text-right",
            cellClassName: "text-right font-black tabular-nums text-obsidian",
            header: (
                <button
                    type="button"
                    onClick={() => onSort("lifetimeValue")}
                    className="inline-flex cursor-pointer items-center justify-end gap-1 hover:text-obsidian"
                >
                    Lifetime Spend
                    <ArrowUpDown className="size-3.5 opacity-60" />
                </button>
            ),
            cell: (customer) => formatAmount(customer.lifetimeValue),
        },
        {
            id: "averageOrderValue",
            size: 125,
            headerClassName: "text-right",
            cellClassName: "text-right text-xs font-semibold tabular-nums text-obsidian/70",
            header: (
                <button
                    type="button"
                    onClick={() => onSort("averageOrderValue")}
                    className="inline-flex cursor-pointer items-center justify-end gap-1 hover:text-obsidian"
                >
                    Avg. Order
                    <ArrowUpDown className="size-3.5 opacity-60" />
                </button>
            ),
            cell: (customer) => formatAmount(customer.averageOrderValue),
        },
        {
            id: "lastOrderAt",
            size: 125,
            cellClassName: "whitespace-nowrap text-xs tabular-nums text-obsidian/70",
            header: (
                <button
                    type="button"
                    onClick={() => onSort("lastOrderAt")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-obsidian"
                >
                    Last Order
                    <ArrowUpDown className="size-3.5 opacity-60" />
                </button>
            ),
            cell: (customer) => formatDate(customer.lastOrderAt),
        },
        {
            id: "actions",
            header: "Action",
            size: 75,
            headerClassName: "text-right",
            cellClassName: "text-right overflow-visible",
            cell: (customer) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <button
                                    type="button"
                                    aria-label={`Actions for ${customer.name}`}
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-obsidian/60 transition-colors hover:bg-ivory hover:text-obsidian focus:outline-none"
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
                </div>
            ),
        },
    ];
}