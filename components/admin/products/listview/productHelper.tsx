"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageListHeader, RangeOption } from "@/components/ui/crm/PageHeader";
import { DataTable } from "@/components/ui/datatable";
import { productColumns } from "./columns";
import type { ProductWithVariants } from "@/types/product";

type ProductRange = "all" | "7d" | "30d" | "90d";

const RANGE_OPTIONS: RangeOption<ProductRange>[] = [
    { label: "All Time", value: "all" },
    { label: "Last 7 Days", value: "7d" },
    { label: "Last 30 Days", value: "30d" },
    { label: "Last 90 Days", value: "90d" },
];

const DAYS_MAP: Record<Exclude<ProductRange, "all">, number> = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
};

const PAGE_SIZE = 10;

export default function ProductHelper({
    initialProducts,
}: {
    initialProducts: ProductWithVariants[];
}) {
    const router = useRouter();
    const [range, setRange] = useState<ProductRange>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [page, setPage] = useState(1);

    const [mountTime] = useState(() => Date.now());

    const filteredProducts = useMemo(() => {
        return initialProducts.filter((product) => {
            if (range !== "all") {
                const cutoff = mountTime - DAYS_MAP[range] * 24 * 60 * 60 * 1000;
                const createdTime = new Date(product.createdAt).getTime();
                if (createdTime < cutoff) return false;
            }

            if (searchQuery.trim() !== "") {
                const q = searchQuery.toLowerCase();
                const matchesProduct =
                    product.name.toLowerCase().includes(q) ||
                    product.code?.toLowerCase().includes(q);
                const matchesVariant = product.variants.some((v) =>
                    v.variant?.toLowerCase().includes(q)
                );

                if (!matchesProduct && !matchesVariant) return false;
            }

            return true;
        });
    }, [initialProducts, range, searchQuery, mountTime]);

    const totalVariants = useMemo(
        () => initialProducts.reduce((sum, p) => sum + p.variants.length, 0),
        [initialProducts]
    );

    const total = filteredProducts.length;
    const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const lastRow = Math.min(page * PAGE_SIZE, total);
    const paginatedProducts = filteredProducts.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE
    );

    return (
        <main>
            <PageListHeader<ProductRange>
                eyebrow="Products"
                dropdownLabel="By Created Date"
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
                searchPlaceholder="Search by name, code, or variant..."
                kpis={[
                    { label: "Active Products", value: initialProducts.length },
                    { label: "Total Variants", value: totalVariants },
                    { label: "Filtered Results", value: total },
                ]}
                actions={
                    <button
                        type="button"
                        className="h-9 cursor-pointer rounded-lg bg-project_primary px-3.5 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90"
                    >
                        Add Product
                    </button>
                }
                pagination={{
                    firstRow,
                    lastRow,
                    total,
                    entityName: "products",
                }}
                footnote="Showing active catalog products with at least one active variant"
            />

            <DataTable
                columns={productColumns}
                data={paginatedProducts}
                emptyMessage="No products match your current filters."
                onRowClick={(product) => router.push(`/admin/products/${product.id}`)}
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