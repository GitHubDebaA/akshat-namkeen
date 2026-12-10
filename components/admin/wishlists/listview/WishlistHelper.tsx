"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageListHeader, RangeOption } from "@/components/ui/crm/PageHeader";
import { DataTable } from "@/components/ui/datatable";
import { wishlistColumns } from "./WishlistColumns";
import type { AdminWishlistItemWithProduct } from "@/types/wishlist";

type WishlistRange = "all" | "7d" | "30d" | "90d";

const RANGE_OPTIONS: RangeOption<WishlistRange>[] = [
    { label: "All Time", value: "all" },
    { label: "Last 7 Days", value: "7d" },
    { label: "Last 30 Days", value: "30d" },
    { label: "Last 90 Days", value: "90d" },
];

const DAYS_MAP: Record<Exclude<WishlistRange, "all">, number> = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
};

const PAGE_SIZE = 10;

export default function WishlistHelper({
    initialItems,
}: {
    initialItems: AdminWishlistItemWithProduct[];
}) {
    const router = useRouter();
    const [range, setRange] = useState<WishlistRange>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [page, setPage] = useState(1);

    // Capture timestamp once on mount to keep useMemo pure
    const [mountTime] = useState(() => Date.now());

    const filteredItems = useMemo(() => {
        return initialItems.filter((item) => {
            // 1. Date range filter
            if (range !== "all") {
                const cutoff = mountTime - DAYS_MAP[range] * 24 * 60 * 60 * 1000;
                const addedTime = new Date(item.createdAt).getTime();
                if (addedTime < cutoff) return false;
            }

            // 2. Search filter (Customer name/email/phone OR Product name/code/variant)
            if (searchQuery.trim() !== "") {
                const q = searchQuery.toLowerCase();
                const { variant } = item;
                const { product } = variant;
                const { user } = item.wishlist;

                const phone =
                    "phone" in user && typeof user.phone === "string"
                        ? user.phone.toLowerCase()
                        : "";

                const matchesCustomer =
                    user.name?.toLowerCase().includes(q) ||
                    user.email?.toLowerCase().includes(q) ||
                    phone.includes(q);
                const matchesProduct =
                    product.name.toLowerCase().includes(q) ||
                    product.code?.toLowerCase().includes(q);
                const matchesVariant = variant.variant?.toLowerCase().includes(q);

                if (!matchesCustomer && !matchesProduct && !matchesVariant) return false;
            }

            return true;
        });
    }, [initialItems, range, searchQuery, mountTime]);

    // Compute CRM KPIs from initialItems
    const { totalValue, uniqueCustomers } = useMemo(() => {
        const customerIds = new Set<string>();
        let value = 0;

        for (const item of initialItems) {
            customerIds.add(item.wishlist.userId);
            value += item.variant.sellingPrice;
        }

        return {
            totalValue: value,
            uniqueCustomers: customerIds.size,
        };
    }, [initialItems]);

    // Pagination bounds
    const total = filteredItems.length;
    const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const lastRow = Math.min(page * PAGE_SIZE, total);
    const paginatedItems = filteredItems.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE
    );

    return (
        <main>
            <PageListHeader<WishlistRange>
                eyebrow="Wishlists"
                dropdownLabel="By Date Added"
                rangeOptions={RANGE_OPTIONS}
                selectedRange={range}
                onRangeChange={(value) => {
                    setRange(value);
                    setPage(1);
                }}
                searchQuery={searchQuery}
                onSearchChange={(value) => {
                    setSearchQuery(value);
                    setPage(1);
                }}
                searchPlaceholder="Search customer, product, or code..."
                kpis={[
                    { label: "Wishlisted Items", value: initialItems.length },
                    { label: "Unique Customers", value: uniqueCustomers },
                    {
                        label: "Total Intent Value",
                        value: `₹${totalValue.toLocaleString("en-IN")}`,
                    },
                ]}
                pagination={{
                    firstRow,
                    lastRow,
                    total,
                    entityName: "items",
                }}
                footnote="Showing active customer wishlist items across all accounts"
            />

            <DataTable
                columns={wishlistColumns}
                data={paginatedItems}
                getRowId={(item) => item.id}
                emptyMessage="No wishlisted items match your current filters."
                onRowClick={(item) =>
                    router.push(`/admin/customers/${item.wishlist.userId}`)
                }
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