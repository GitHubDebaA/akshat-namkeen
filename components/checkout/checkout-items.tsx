"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/store/cart";
import {
    ShoppingBag,
    ArrowRight,
    Minus,
    Plus,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import {
    getCartVariantPricingAction,
    type VariantPricing,
} from "./actions";

function formatAmount(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safeValue);
}

export default function CheckoutItems() {
    const { items, updateQuantity, removeItem } = useCart();
    const [pricingMap, setPricingMap] = useState<Record<string, VariantPricing>>({});

    // Only re-fetch when the set of variant IDs changes, not on quantity updates
    const variantKey = useMemo(() =>
        items.map((item) => item.variantId).sort().join(","), [items]
    );

    useEffect(() => {
        if (!variantKey) return;

        let active = true;
        const ids = variantKey.split(",");

        getCartVariantPricingAction(
            ids
        ).then((data) => {
            if (active) setPricingMap(data);
        }).catch((error) => {
            console.error("Failed to fetch live variant pricing:", error);
        });

        return () => {
            active = false;
        };
    }, [variantKey]);

    return (
        <div className="w-full">
            <AnimatePresence mode="popLayout">
                {items.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center justify-center rounded-xl bg-white px-6 py-12 text-center"
                    >
                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-ivory">
                            <ShoppingBag className="size-6 text-obsidian/40" />
                        </div>
                        <p className="text-base font-bold text-obsidian">
                            Your bag is empty
                        </p>
                        <p className="mt-1 text-xs text-obsidian/55">
                            Looks like you haven&apos;t added anything to your bag yet.
                        </p>
                        <Button
                            className="mt-5 gap-2 bg-obsidian px-6 py-4 text-xs font-bold uppercase tracking-wider text-ivory hover:bg-obsidian/90"
                            onClick={() => {
                                window.location.href = "/";
                            }}
                        >
                            Explore Products
                            <ArrowRight className="size-3.5" />
                        </Button>
                    </motion.div>
                ) : (
                    <div className="bg-white">
                        {/* Compact Header */}
                        <div className="flex items-center justify-between border-b border-obsidian/10 px-3.5 py-2.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-obsidian">
                                {items.length} {items.length === 1 ? "Item" : "Items"} Selected
                            </span>
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-project_primary underline-offset-4 hover:underline"
                            >
                                <Plus className="size-3" />
                                Add More
                            </Link>
                        </div>

                        {/* Compact Borderless Item Rows */}
                        <div className="divide-y divide-obsidian/[0.08]">
                            {items.map((item) => {
                                const livePricing = pricingMap[item.variantId];
                                const sellingPrice = livePricing?.sellingPrice ?? item.price;
                                const mrp = livePricing?.mrp ?? 0;
                                const hasDiscount = mrp > sellingPrice && mrp > 0;
                                const discountPercent = hasDiscount ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

                                return (
                                    <motion.div
                                        key={item.variantId}
                                        layout
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -16 }}
                                        transition={{ duration: 0.18 }}
                                        className="group flex items-start gap-3 px-3.5 py-2.5 sm:items-center sm:gap-3.5"
                                    >
                                        {/* Product Thumbnail */}
                                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-ivory sm:h-[72px] sm:w-[72px]">
                                            {item.displayURL ? (
                                                <Image
                                                    src={item.displayURL}
                                                    alt={item.productName}
                                                    fill
                                                    sizes="72px"
                                                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center">
                                                    <ShoppingBag className="size-5 text-obsidian/20" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Details + Inline Quantity Pill */}
                                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                {/* Line 1: Product Name + Variant Badge */}
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <h3 className="truncate text-sm font-semibold leading-snug text-obsidian">
                                                        {item.productName}
                                                    </h3>
                                                    {item.variantName && (
                                                        <span className="shrink-0 rounded bg-obsidian/5 px-1.5 py-0.5 text-[11px] font-semibold text-obsidian/75">
                                                            {item.variantName}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Line 2: Live Selling Price + MRP + Discount % */}
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    {hasDiscount && (
                                                        <span className="self-center rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                                            {discountPercent}% OFF
                                                        </span>
                                                    )}
                                                    <span className="text-[14px] leading-tight tabular-nums text-obsidian/85">
                                                        {formatAmount(sellingPrice)}
                                                    </span>
                                                </div>

                                                {/* Line 3: Total Amount */}
                                                <p className="text-md tabular-nums text-obsidian">
                                                    {formatAmount(sellingPrice * item.quantity)}
                                                    <span className="text-[11px]"> for {item.quantity} {item.quantity === 1 ? "unit" : "units"}</span>
                                                </p>
                                            </div>

                                            {/* Qty Pill */}
                                            <div className="flex h-8 w-30 shrink-0 overflow-hidden rounded-full bg-obsidian text-white shadow-xs">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQuantity(item.variantId, item.quantity - 1)
                                                    }
                                                    aria-label={`Decrease quantity of ${item.productName}`}
                                                    className="flex flex-1 cursor-pointer items-center justify-center border-r border-white/25 transition duration-150 hover:bg-white/10 active:scale-95 active:bg-white/20"
                                                >
                                                    <Minus className="h-3 w-3" />
                                                </button>

                                                <div className="flex w-7 items-center justify-center text-xs font-semibold tabular-nums">
                                                    {item.quantity}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQuantity(item.variantId, item.quantity + 1)
                                                    }
                                                    aria-label={`Increase quantity of ${item.productName}`}
                                                    className="flex flex-1 cursor-pointer items-center justify-center border-l border-white/25 transition duration-150 hover:bg-project_primary/90 active:scale-95 active:bg-project_primary"
                                                >
                                                    <Plus className="h-3 w-3" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Inline Remove Button */}
                                        <button
                                            type="button"
                                            onClick={() => removeItem(item.variantId)}
                                            aria-label={`Remove ${item.productName}`}
                                            className="mt-0.5 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-obsidian/35 transition-colors hover:bg-obsidian/5 hover:text-obsidian sm:mt-0"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}