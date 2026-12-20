"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    X,
    Minus,
    Plus,
    ShoppingBag,
    ArrowRight,
    Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { useCart } from "@/store/cart";
import { Button } from "../ui/button";
import {
    getCartVariantPricingAction,
    type VariantPricing,
} from "@/components/checkout/actions";

const FREE_DELIVERY_THRESHOLD = 500;

const emptySubscribe = () => () => { };
function useIsClient() {
    return useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    );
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

export default function Cart() {
    const isClient = useIsClient();
    const {
        items,
        isOpen,
        closeCart,
        removeItem,
        updateQuantity,
        itemCount,
    } = useCart();

    const cartItems = useMemo(
        () => (isClient ? items : []),
        [isClient, items]
    );
    const cartItemCount = isClient ? itemCount() : 0;
    const [pricingMap, setPricingMap] = useState<Record<string, VariantPricing>>({});

    // Lock background scroll while drawer is open
    useEffect(() => {
        if (!isOpen) return;
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, [isOpen]);

    // Only re-fetch when the drawer is open and the set of variant IDs changes
    const variantKey = useMemo(
        () => cartItems.map((item) => item.variantId).sort().join(","),
        [cartItems]
    );

    useEffect(() => {
        if (!isOpen || !variantKey) return;

        let active = true;
        const ids = variantKey.split(",");

        getCartVariantPricingAction(ids)
            .then((data) => {
                if (active) setPricingMap(data);
            })
            .catch((error) => {
                console.error("Failed to fetch live cart pricing:", error);
            });

        return () => {
            active = false;
        };
    }, [isOpen, variantKey]);

    const cartTotal = useMemo(() => {
        return cartItems.reduce((sum, item) => {
            const livePrice = pricingMap[item.variantId]?.sellingPrice ?? item.price;
            return sum + livePrice * item.quantity;
        }, 0);
    }, [cartItems, pricingMap]);

    const qualifiesFreeDelivery = cartTotal > FREE_DELIVERY_THRESHOLD;
    const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - cartTotal);
    const progressPct = Math.min(100, (cartTotal / FREE_DELIVERY_THRESHOLD) * 100);

    const handleExplore = () => {
        closeCart();
        window.location.href = "/";
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={closeCart}
                        className="fixed inset-0 z-50 bg-obsidian/45 backdrop-blur-[2px]"
                    />

                    {/* Drawer */}
                    <motion.aside
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{
                            type: "spring",
                            stiffness: 360,
                            damping: 36,
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Shopping Bag"
                        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col bg-[#FAF9F6] shadow-2xl"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-obsidian/10 bg-white px-4 py-3.5">
                            <div className="flex items-center gap-2">
                                <ShoppingBag className="size-4 text-obsidian" />
                                <h2 className="text-sm font-bold uppercase tracking-wider text-obsidian">
                                    Your Bag
                                </h2>
                                <span className="rounded bg-obsidian/5 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-obsidian/70">
                                    {cartItemCount}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={closeCart}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-obsidian/55 transition-colors hover:bg-obsidian/5 hover:text-obsidian"
                                aria-label="Close cart"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {/* Free Delivery Progress Strip */}
                        {cartItems.length > 0 && (
                            <div className="border-b border-obsidian/[0.07] bg-white px-4 py-2.5">
                                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-obsidian">
                                    <Truck
                                        className={`size-3.5 shrink-0 ${qualifiesFreeDelivery
                                            ? "text-emerald-600"
                                            : "text-project_primary"
                                            }`}
                                    />
                                    {qualifiesFreeDelivery
                                        ? "You unlocked FREE delivery!"
                                        : `Add ${formatAmount(remainingForFree)} more for FREE delivery.`}
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian/[0.08]">
                                    <motion.div
                                        initial={false}
                                        animate={{ width: `${progressPct}%` }}
                                        transition={{ duration: 0.3, ease: "easeOut" }}
                                        className={`h-full rounded-full ${qualifiesFreeDelivery
                                            ? "bg-emerald-600"
                                            : "bg-project_primary"
                                            }`}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Items List */}
                        <div className="flex-1 overflow-y-auto overscroll-contain bg-white">
                            <AnimatePresence mode="popLayout">
                                {cartItems.length === 0 ? (
                                    <motion.div
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="flex h-full min-h-[320px] flex-col items-center justify-center px-6 text-center"
                                    >
                                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-ivory">
                                            <ShoppingBag className="size-6 text-obsidian/35" />
                                        </div>
                                        <p className="text-base font-bold text-obsidian">
                                            Your bag is empty
                                        </p>
                                        <p className="mt-1 text-xs text-obsidian/55">
                                            Looks like you haven&apos;t added anything yet.
                                        </p>
                                        <Button
                                            onClick={handleExplore}
                                            className="mt-5 cursor-pointer gap-2 bg-obsidian px-6 py-4 text-xs font-bold uppercase tracking-wider text-ivory hover:bg-obsidian/90"
                                        >
                                            Explore Products
                                            <ArrowRight className="size-3.5" />
                                        </Button>
                                    </motion.div>
                                ) : (
                                    <div className="divide-y divide-obsidian/[0.08]">
                                        {cartItems.map((item) => {
                                            const livePricing = pricingMap[item.variantId];
                                            const sellingPrice = livePricing?.sellingPrice ?? item.price;
                                            const mrp = livePricing?.mrp ?? 0;
                                            const hasDiscount = mrp > sellingPrice && mrp > 0;
                                            const discountPercent = hasDiscount
                                                ? Math.round(((mrp - sellingPrice) / mrp) * 100)
                                                : 0;
                                            const isRowLoading = !livePricing;

                                            return (
                                                <motion.div
                                                    key={item.variantId}
                                                    layout
                                                    initial={{ opacity: 0, y: 8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, x: -18 }}
                                                    transition={{ duration: 0.18 }}
                                                    className="group flex items-start gap-3 px-4 py-3"
                                                >
                                                    {/* Product Thumbnail */}
                                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-ivory">
                                                        {item.displayURL ? (
                                                            <Image
                                                                src={item.displayURL}
                                                                alt={`${item.productName} - ${item.variantName}`}
                                                                fill
                                                                sizes="64px"
                                                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center">
                                                                <ShoppingBag className="size-5 text-obsidian/20" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Details + Qty Pill */}
                                                    <div className="min-w-0 flex-1 space-y-1">
                                                        {/* Line 1: Name + Variant Badge + Remove */}
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                                                <h3 className="truncate text-sm font-semibold leading-snug text-obsidian">
                                                                    {item.productName}
                                                                </h3>
                                                                {item.variantName && (
                                                                    <span className="shrink-0 rounded bg-obsidian/5 px-1.5 py-0.5 text-[10px] font-semibold text-obsidian/75">
                                                                        {item.variantName}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeItem(item.variantId)}
                                                                aria-label={`Remove ${item.productName}`}
                                                                className="-mr-1 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-obsidian/35 transition-colors hover:bg-obsidian/5 hover:text-obsidian"
                                                            >
                                                                <X className="size-3.5" />
                                                            </button>
                                                        </div>

                                                        {/* Line 2: Discount Badge + Selling Price (with Skeleton) */}
                                                        {isRowLoading ? (
                                                            <div className="flex items-center gap-1.5 py-0.5 animate-pulse">
                                                                <div className="h-3.5 w-11 rounded bg-emerald-600/15" />
                                                                <div className="h-3.5 w-14 rounded bg-obsidian/10" />
                                                            </div>
                                                        ) : (
                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                {hasDiscount && (
                                                                    <span className="self-center rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold leading-none text-emerald-700">
                                                                        {discountPercent}% OFF
                                                                    </span>
                                                                )}
                                                                <span className="text-[13px] leading-tight tabular-nums text-obsidian/85">
                                                                    {formatAmount(sellingPrice)}
                                                                </span>
                                                                {hasDiscount && (
                                                                    <span className="text-[11px] leading-tight tabular-nums text-obsidian/40 line-through">
                                                                        {formatAmount(mrp)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}

                                                        {/* Line 3: Line Total + Compact Qty Pill */}
                                                        <div className="flex items-center justify-between gap-2 pt-0.5">
                                                            <p className="text-sm font-bold tabular-nums text-obsidian">
                                                                {formatAmount(sellingPrice * item.quantity)}
                                                                <span className="text-[11px] font-normal text-obsidian/55">
                                                                    {" "}for {item.quantity} {item.quantity === 1 ? "unit" : "units"}
                                                                </span>
                                                            </p>

                                                            <div className="flex h-7 w-24 shrink-0 overflow-hidden rounded-full bg-obsidian text-white shadow-xs">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateQuantity(item.variantId, item.quantity - 1)
                                                                    }
                                                                    aria-label={`Decrease quantity of ${item.productName}`}
                                                                    className="flex flex-1 cursor-pointer items-center justify-center border-r border-white/25 transition duration-150 hover:bg-white/10 active:scale-95 active:bg-white/20"
                                                                >
                                                                    <Minus className="size-3" />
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
                                                                    <Plus className="size-3" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Sticky Footer: Subtotal + Checkout Action */}
                        {cartItems.length > 0 && (
                            <div className="border-t border-obsidian/10 bg-white px-4 py-3.5 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
                                <div className="flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-obsidian/50">
                                            Subtotal ({cartItemCount} {cartItemCount === 1 ? "Item" : "Items"})
                                        </p>
                                        <p className="text-lg font-black leading-tight tabular-nums text-obsidian">
                                            {formatAmount(cartTotal)}
                                        </p>
                                    </div>

                                    <Link href="/checkout" onClick={closeCart} className="flex-1 max-w-[200px]">
                                        <Button
                                            size="lg"
                                            className="h-11 w-full cursor-pointer gap-2 rounded-lg bg-obsidian text-xs font-bold uppercase tracking-widest text-ivory transition-colors hover:bg-obsidian/90"
                                        >
                                            Checkout
                                            <ArrowRight className="size-3.5" />
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        )}
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    );
}