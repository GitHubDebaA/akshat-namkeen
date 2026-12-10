"use client";

import type { DataTableColumn } from "@/components/ui/datatable";
import type { ProductWithVariants } from "@/types/product";

export const productColumns: DataTableColumn<ProductWithVariants>[] = [
    {
        id: "name",
        header: "Product",
        size: 320,
        cell: (product) => (
            <div className="min-w-0">
                <div className="truncate font-semibold text-obsidian">
                    {product.name}
                </div>
                {product.description && (
                    <div className="truncate text-xs text-obsidian/50">
                        {product.description}
                    </div>
                )}
            </div>
        ),
    },
    {
        id: "code",
        header: "Code",
        size: 140,
        cell: (product) => (
            <span className="font-mono text-xs text-obsidian/75">
                {product.code || "—"}
            </span>
        ),
    },
    {
        id: "variants",
        header: "Variants",
        size: 130,
        cell: (product) => {
            const count = product.variants.length;
            return (
                <span className="inline-flex items-center rounded-md bg-ivory px-2 py-0.5 text-xs font-medium text-obsidian">
                    {count} {count === 1 ? "variant" : "variants"}
                </span>
            );
        },
    },
    {
        id: "sellingPrice",
        header: "Selling Price",
        size: 140,
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums",
        cell: (product) => {
            const defaultVariant = product.variants[0];
            if (!defaultVariant) return "—";

            return (
                <span className="font-semibold text-obsidian">
                    ₹{defaultVariant.sellingPrice.toLocaleString("en-IN")}
                </span>
            );
        },
    },
    {
        id: "mrp",
        header: "MRP",
        size: 130,
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums text-obsidian/55",
        cell: (product) => {
            const defaultVariant = product.variants[0];
            if (!defaultVariant) return "—";

            return <span>₹{defaultVariant.mrp.toLocaleString("en-IN")}</span>;
        },
    },
    {
        id: "createdAt",
        header: "Created",
        size: 140,
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums text-xs text-obsidian/60",
        cell: (product) => {
            const date = new Date(product.createdAt);
            return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        },
    },
];