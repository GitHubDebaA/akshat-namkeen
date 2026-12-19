"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    Banknote,
    CheckCircle2,
    MapPin,
    Plus,
    ShoppingBag,
    Truck,
} from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/store/cart";
import { useAccountOptions } from "@/store/account/options/option";
import { useAddressOptions } from "@/store/address/address";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { placeOrderAction } from "./actions";

export type SavedAddress = {
    id: string;
    fullName: string;
    mobile: string;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    addressType: string;
    isDefault: boolean;
};

const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_CHARGE = 40;

function formatAmount(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safeValue);
}

export default function OrderSummaryClient({
    isLoggedIn,
    initialAddresses,
}: {
    isLoggedIn: boolean;
    initialAddresses: SavedAddress[];
}) {
    const router = useRouter();
    const { items, itemCount, total, clearCart } = useCart();
    const { openAccountOptions } = useAccountOptions();
    const { openAddressOptions, addressRevision } = useAddressOptions();

    const [addresses, setAddresses] = useState<SavedAddress[]>(initialAddresses);
    const [selectedAddressId, setSelectedAddressId] = useState<string>(
        () =>
            initialAddresses.find((item) => item.isDefault)?.id ||
            initialAddresses[0]?.id ||
            ""
    );
    const [addressLoading, setAddressLoading] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);
    const initialRevision = useRef(addressRevision);

    const subtotal = total();
    const qualifiesFreeDelivery = subtotal > FREE_DELIVERY_THRESHOLD;
    const delivery = !items.length || qualifiesFreeDelivery ? 0 : DELIVERY_CHARGE;
    const grandTotal = subtotal + delivery;
    const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const freeDeliveryProgress = Math.min( 100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100 );

    useEffect(() => {
        if (!isLoggedIn || addressRevision === initialRevision.current) return;
        let active = true;
        setAddressLoading(true);
        fetch("/api/address/get")
            .then(async (response) => {
                if (!response.ok) throw new Error("Couldn't load your saved addresses.");
                return response.json();
            })
            .then((data: { address: SavedAddress[] }) => {
                if (!active) return;
                const saved = data.address ?? [];
                setAddresses(saved);
                setSelectedAddressId(
                    (current) =>
                        (saved.some((item) => item.id === current) ? current : "") ||
                        saved.find((item) => item.isDefault)?.id ||
                        saved[0]?.id ||
                        ""
                );
            })
            .catch(() => {
                if (active) toast.error("Couldn't load your saved addresses.");
            })
            .finally(() => {
                if (active) setAddressLoading(false);
            });
        return () => {
            active = false;
        };
    }, [isLoggedIn, addressRevision]);

    async function placeOrder() {
        if (!isLoggedIn) {
            openAccountOptions();
            return;
        }
        if (!selectedAddressId) {
            toast.error("Add a delivery address before placing your order.");
            openAddressOptions();
            return;
        }
        if (!items.length) return;

        setPlacingOrder(true);
        try {
            const data = await placeOrderAction({
                addressId: selectedAddressId,
                items: items.map(({ variantId, quantity }) => ({
                    variantId,
                    quantity,
                })),
            });
            clearCart();
            toast.success(`Order ${data.orderNumber} placed. Pay on delivery.`);
            router.push(`/orders/${data.id}`);
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "We couldn't place your order."
            );
        } finally {
            setPlacingOrder(false);
        }
    }

    return (
        <div className="space-y-5" aria-labelledby="order-summary-title">
            {/* Free Delivery Progress */}
            {items.length > 0 && (
                <div className="rounded-lg border border-obsidian/10 bg-ivory/60 p-3">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-obsidian">
                            <Truck className="size-3.5 text-project_primary" />
                            {qualifiesFreeDelivery
                                ? "Unlocked FREE delivery!"
                                : `Add ${formatAmount(remainingForFree)} for FREE delivery`}
                        </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian/10">
                        <div
                            className={`h-full rounded-full transition-all duration-300 ${qualifiesFreeDelivery ? "bg-emerald-600" : "bg-project_primary"
                                }`}
                            style={{ width: `${freeDeliveryProgress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Price Breakdown */}
            <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-obsidian/70">
                    <span className="flex items-center gap-1.5">
                        <ShoppingBag className="size-3.5" />
                        Items ({itemCount()})
                    </span>
                    <span className="font-semibold tabular-nums text-obsidian">
                        {formatAmount(subtotal)}
                    </span>
                </div>
                <div className="flex justify-between text-obsidian/70">
                    <span>Delivery</span>
                    <span
                        className={`font-semibold tabular-nums ${delivery === 0 ? "text-emerald-700" : "text-obsidian"
                            }`}
                    >
                        {items.length === 0
                            ? "—"
                            : delivery === 0
                                ? "FREE"
                                : formatAmount(delivery)}
                    </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-obsidian/15 pt-3">
                    <span className="text-sm font-bold text-obsidian">Grand Total</span>
                    <span className="text-lg font-black tabular-nums text-project_primary">
                        {formatAmount(grandTotal)}
                    </span>
                </div>
            </div>

            {/* Delivery Address Selector */}
            <div className="space-y-2.5 border-t border-obsidian/10 pt-4">
                <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-obsidian/70">
                        <MapPin className="size-3.5" />
                        Delivery Address
                    </h3>
                    {addresses.length > 0 && (
                        <button
                            type="button"
                            onClick={openAddressOptions}
                            className="cursor-pointer text-xs font-semibold text-project_primary underline-offset-2 hover:underline"
                        >
                            Manage
                        </button>
                    )}
                </div>

                {!isLoggedIn ? (
                    <div className="rounded-lg border border-dashed border-obsidian/20 bg-ivory/40 p-3.5 text-xs text-obsidian/65">
                        Sign in to view and choose your saved delivery addresses.
                    </div>
                ) : addressLoading ? (
                    <div className="flex items-center gap-2 rounded-lg border border-obsidian/10 bg-ivory/40 p-3.5 text-xs text-obsidian/60">
                        <Spinner />
                        Loading saved addresses…
                    </div>
                ) : addresses.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-obsidian/25 bg-ivory/40 p-4 text-center">
                        <p className="text-xs text-obsidian/65">
                            No saved delivery address yet.
                        </p>
                        <Button
                            type="button"
                            variant="link"
                            className="mt-1 h-auto p-0 text-xs font-bold text-project_primary"
                            onClick={openAddressOptions}
                        >
                            <Plus className="mr-1 size-3.5" />
                            Add delivery address
                        </Button>
                    </div>
                ) : (
                    <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                        {addresses.map((address) => {
                            const isSelected = address.id === selectedAddressId;
                            return (
                                <button
                                    key={address.id}
                                    type="button"
                                    onClick={() => setSelectedAddressId(address.id)}
                                    className={`w-full cursor-pointer rounded-lg border p-3 text-left transition-all ${isSelected
                                            ? "border-obsidian bg-ivory/70 ring-1 ring-obsidian"
                                            : "border-obsidian/15 bg-white hover:border-obsidian/35"
                                        }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-bold text-obsidian">
                                                {address.fullName}
                                            </span>
                                            <span className="rounded bg-obsidian/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-obsidian/65">
                                                {address.addressType}
                                            </span>
                                        </div>
                                        {isSelected && (
                                            <CheckCircle2 className="size-4 shrink-0 text-obsidian" />
                                        )}
                                    </div>
                                    <p className="mt-1 text-[11px] leading-relaxed text-obsidian/60">
                                        {address.addressLine1}
                                        {address.addressLine2 ? `, ${address.addressLine2}` : ""},{" "}
                                        {address.city}, {address.state} {address.postalCode}
                                    </p>
                                    <p className="mt-0.5 text-[11px] font-medium text-obsidian/70">
                                        {address.mobile}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Payment Method (COD Only for now) */}
            <div className="space-y-2.5 border-t border-obsidian/10 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-obsidian/70">
                    Payment Method
                </h3>
                <div className="flex items-start gap-3 rounded-lg border border-obsidian bg-ivory/70 p-3 ring-1 ring-obsidian">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-obsidian text-ivory">
                        <Banknote className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-obsidian">
                                Cash on Delivery (COD)
                            </span>
                            <CheckCircle2 className="size-4 shrink-0 text-obsidian" />
                        </div>
                        <p className="mt-0.5 text-[11px] text-obsidian/60">
                            Pay {formatAmount(grandTotal)} in cash or UPI when your order
                            arrives.
                        </p>
                    </div>
                </div>
            </div>

            {/* Primary Action */}
            <Button
                type="button"
                className="h-12 w-full cursor-pointer rounded-lg bg-obsidian text-xs font-bold uppercase tracking-wider text-ivory transition-colors hover:bg-obsidian/90 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={placeOrder}
                disabled={
                    placingOrder ||
                    addressLoading ||
                    !items.length ||
                    (isLoggedIn && !selectedAddressId)
                }
            >
                {placingOrder ? (
                    <span className="inline-flex items-center gap-2">
                        <Spinner />
                        Placing Order...
                    </span>
                ) : isLoggedIn ? (
                    `Place COD Order · ${formatAmount(grandTotal)}`
                ) : (
                    "Sign in to Place Order"
                )}
            </Button>

            {!items.length && (
                <p className="text-center text-xs text-obsidian/55">
                    Add an item to your bag to continue.
                </p>
            )}
        </div>
    );
}