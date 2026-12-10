"use client";

import type { DataTableColumn } from "@/components/ui/datatable";
import type { AdminWishlistItemWithProduct } from "@/types/wishlist";

export const wishlistColumns: DataTableColumn<AdminWishlistItemWithProduct>[] = [
    {
        id: "customer",
        header: "Customer",
        size: 240,
        cell: (item) => {
            const user = item.wishlist.user;
            const phone =
                "phone" in user && typeof user.phone === "string" ? user.phone : null;
            const secondaryInfo = user.email ?? phone;

            return (
                <div className="min-w-0">
                    <div className="truncate font-semibold text-obsidian">
                        {user.name || "Unnamed Customer"}
                    </div>
                    {secondaryInfo && (
                        <div className="truncate text-xs text-obsidian/50">
                            {secondaryInfo}
                        </div>
                    )}
                </div>
            );
        },
    },
    {
        id: "product",
        header: "Product",
        size: 260,
        cell: (item) => {
            const { variant } = item;
            const { product } = variant;

            return (
                <div className="min-w-0">
                    <div className="truncate font-medium text-obsidian">
                        {product.name}
                    </div>
                    {product.code && (
                        <div className="truncate font-mono text-xs text-obsidian/50">
                            {product.code}
                        </div>
                    )}
                </div>
            );
        },
    },
    {
        id: "variant",
        header: "Variant",
        size: 140,
        cell: (item) => (
            <span className="inline-flex items-center rounded-md bg-ivory px-2 py-0.5 text-xs font-medium text-obsidian">
                {item.variant.variant || "Default"}
            </span>
        ),
    },
    {
        id: "sellingPrice",
        header: "Selling Price",
        size: 130,
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums",
        cell: (item) => (
            <span className="font-semibold text-obsidian">
                ₹{item.variant.sellingPrice.toLocaleString("en-IN")}
            </span>
        ),
    },
    {
        id: "mrp",
        header: "MRP",
        size: 120,
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums text-obsidian/55",
        cell: (item) => (
            <span>₹{item.variant.mrp.toLocaleString("en-IN")}</span>
        ),
    },
    {
        id: "createdAt",
        header: "Added On",
        size: 130,
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums text-xs text-obsidian/60",
        cell: (item) => {
            const date = new Date(item.createdAt);
            return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        },
    },
];