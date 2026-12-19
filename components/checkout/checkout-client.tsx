"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft,
    Banknote,
    CalendarClock,
    Check,
    CheckCircle2,
    ChevronDown,
    MapPin,
    MessageSquareText,
    PackageCheck,
    Plus,
    ShieldCheck,
    Sparkles,
    Truck,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { useAccountOptions } from "@/store/account/options/option";
import { useAddressOptions } from "@/store/address/address";
import { useCart } from "@/store/cart";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import CheckoutItems from "./checkout-items";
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

const STEPS = [
    { id: "bag", label: "BAG" },
    { id: "address", label: "ADDRESS" },
    { id: "payment", label: "PAYMENT" },
];

const CARD_CLASS =
    "rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] ring-1 ring-obsidian/[0.06]";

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

function getEstimatedDeliveryRange(): string {
    const addDays = (days: number) => {
        const date = new Date();
        date.setDate(date.getDate() + days);
        return new Intl.NumberFormat
            ? new Intl.DateTimeFormat("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
            }).format(date)
            : "";
    };
    return `${addDays(3)} – ${addDays(5)}`;
}

export default function Checkout({
    isLoggedIn,
    initialAddresses,
}: {
    isLoggedIn: boolean;
    initialAddresses: SavedAddress[];
}) {
    const isClient = useIsClient();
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
    const [addressModalOpen, setAddressModalOpen] = useState(false);
    const [addressLoading, setAddressLoading] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [noteOpen, setNoteOpen] = useState(false);
    const [deliveryNote, setDeliveryNote] = useState("");
    const initialRevision = useRef(addressRevision);

    const estimatedDelivery = useMemo(
        () => (isClient ? getEstimatedDeliveryRange() : ""),
        [isClient]
    );

    // Prompt sign-in if unauthenticated
    useEffect(() => {
        if (!isLoggedIn) {
            openAccountOptions();
        }
    }, [isLoggedIn, openAccountOptions]);

    // Lock background scroll while Change Address modal is open
    useEffect(() => {
        if (!addressModalOpen) return;

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, [addressModalOpen]);

    // Refresh saved addresses when the user adds/edits one
    useEffect(() => {
        if (!isLoggedIn || addressRevision === initialRevision.current) return;
        let active = true;
        setAddressLoading(true);
        fetch("/api/address/get")
            .then(async (response) => {
                if (!response.ok) throw new Error("Couldn't load saved addresses.");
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

    const selectedAddress = useMemo(
        () => addresses.find((a) => a.id === selectedAddressId) ?? addresses[0],
        [addresses, selectedAddressId]
    );

    const checkoutItems = useMemo(
        () => (isClient ? items : []),
        [isClient, items]
    );
    const count = isClient ? itemCount() : 0;
    const subtotal = isClient ? total() : 0;
    const qualifiesFreeDelivery = subtotal > FREE_DELIVERY_THRESHOLD;
    const delivery =
        !checkoutItems.length || qualifiesFreeDelivery ? 0 : DELIVERY_CHARGE;
    const grandTotal = subtotal + delivery;
    const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const freeDeliveryProgress = Math.min(
        100,
        (subtotal / FREE_DELIVERY_THRESHOLD) * 100
    );

    const isActionDisabled =
        placingOrder ||
        addressLoading ||
        !checkoutItems.length ||
        (isLoggedIn && !selectedAddress);

    async function placeOrder() {
        if (!isLoggedIn) {
            openAccountOptions();
            return;
        }
        if (!selectedAddress?.id) {
            toast.error("Add a delivery address before placing your order.");
            openAddressOptions();
            return;
        }
        if (!checkoutItems.length) return;

        setPlacingOrder(true);
        try {
            const data = await placeOrderAction({
                addressId: selectedAddress.id,
                items: checkoutItems.map(({ variantId, quantity }) => ({
                    variantId,
                    quantity,
                })),
            });
            clearCart();
            toast.success(`Order #${data.orderNumber} placed. Pay on delivery.`);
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
        <div className="min-h-[calc(100vh-4rem)] bg-[#FAF9F6] pb-24 lg:pb-8">
            {/* Top Checkout Step Bar */}
            <div className="border-b border-obsidian/[0.07] bg-white/95 backdrop-blur-sm">
                <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-3 py-3 sm:px-5">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-obsidian/70 transition-colors hover:text-obsidian"
                    >
                        <ArrowLeft className="size-4" />
                        <span className="hidden sm:inline">Continue Shopping</span>
                    </Link>

                    <nav
                        aria-label="Checkout steps"
                        className="flex items-center gap-2 text-[11px] font-bold tracking-widest sm:gap-4"
                    >
                        {STEPS.map((step, idx) => (
                            <div key={step.id} className="flex items-center gap-2 sm:gap-4">
                                <span
                                    className={
                                        idx === 0
                                            ? "border-b-2 border-emerald-600 pb-0.5 text-emerald-700"
                                            : idx === 1 && selectedAddress
                                                ? "text-emerald-700"
                                                : "text-obsidian/45"
                                    }
                                >
                                    {step.label}
                                </span>
                                {idx < STEPS.length - 1 && (
                                    <span className="h-px w-6 border-t border-dashed border-obsidian/25 sm:w-12" />
                                )}
                            </div>
                        ))}
                    </nav>

                    <div className="hidden items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 sm:flex">
                        <ShieldCheck className="size-4" />
                        Secure Checkout
                    </div>
                </div>
            </div>

            {/* Main Wider 2-Column Layout */}
            <div className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-5 lg:py-6">
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
                    {/* LEFT COLUMN: Compact Delivery Strip + Progress + Borderless Bag */}
                    <div className="space-y-3.5 lg:col-span-8">
                        {/* Single-Row Delivery Address Strip */}
                        <div
                            className={`${CARD_CLASS} flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center`}
                        >
                            {!isLoggedIn ? (
                                <>
                                    <div className="flex items-center gap-2.5 text-sm text-obsidian/70">
                                        <MapPin className="size-4 shrink-0 text-project_primary" />
                                        <span>Sign in to choose your delivery address</span>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={openAccountOptions}
                                        className="h-8 cursor-pointer border-obsidian text-xs font-bold uppercase tracking-wider text-obsidian hover:bg-ivory"
                                    >
                                        Sign In
                                    </Button>
                                </>
                            ) : addressLoading ? (
                                <div className="flex items-center gap-2 text-xs text-obsidian/60">
                                    <Spinner />
                                    Loading delivery address…
                                </div>
                            ) : selectedAddress ? (
                                <>
                                    <div className="min-w-0 space-y-1">
                                        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-obsidian">
                                            <span>Deliver to:</span>
                                            <strong className="font-bold">
                                                {selectedAddress.fullName}, {selectedAddress.postalCode}
                                            </strong>
                                            <span className="rounded bg-obsidian/5 px-1.5 py-0.5 text-[10px] font-bold uppercase text-obsidian/65">
                                                {selectedAddress.addressType}
                                            </span>
                                        </p>
                                        <p className="truncate text-xs text-obsidian/55">
                                            {selectedAddress.addressLine1}
                                            {selectedAddress.addressLine2
                                                ? `, ${selectedAddress.addressLine2}`
                                                : ""}
                                            , {selectedAddress.city}, {selectedAddress.state}
                                        </p>
                                        {estimatedDelivery && (
                                            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                                                <CalendarClock className="size-3.5 shrink-0" />
                                                Estimated delivery: {estimatedDelivery}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setAddressModalOpen(true)}
                                        className="h-8 shrink-0 cursor-pointer rounded-md border border-project_primary/60 bg-white px-3.5 text-[11px] font-bold uppercase tracking-wider text-project_primary transition-colors hover:bg-project_primary hover:text-white"
                                    >
                                        Change Address
                                    </button>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2.5 text-sm text-obsidian/70">
                                        <MapPin className="size-4 shrink-0 text-project_primary" />
                                        <span>No delivery address selected</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={openAddressOptions}
                                        className="h-8 shrink-0 cursor-pointer rounded-md border border-obsidian bg-white px-3.5 text-[11px] font-bold uppercase tracking-wider text-obsidian transition-colors hover:bg-obsidian hover:text-ivory"
                                    >
                                        Add Address
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Free Delivery Progress Banner */}
                        {checkoutItems.length > 0 && (
                            <div className={`${CARD_CLASS} px-4 py-3`}>
                                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-obsidian">
                                    <Truck
                                        className={`size-4 ${qualifiesFreeDelivery
                                                ? "text-emerald-600"
                                                : "text-project_primary"
                                            }`}
                                    />
                                    {qualifiesFreeDelivery
                                        ? "Yay! You unlocked FREE delivery on this order."
                                        : `Add ${formatAmount(remainingForFree)} more for FREE delivery.`}
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian/[0.08]">
                                    <motion.div
                                        initial={false}
                                        animate={{ width: `${freeDeliveryProgress}%` }}
                                        transition={{ duration: 0.35, ease: "easeOut" }}
                                        className={`h-full rounded-full ${qualifiesFreeDelivery
                                                ? "bg-emerald-600"
                                                : "bg-project_primary"
                                            }`}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Borderless Bag Container */}
                        <div className={`${CARD_CLASS} overflow-hidden`}>
                            <CheckoutItems />
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Sticky Price Details & Place Order */}
                    <aside
                        id="price-details"
                        className="lg:sticky lg:top-4 lg:col-span-4"
                    >
                        <div className={`${CARD_CLASS} p-5`}>
                            <h2 className="text-xs font-bold uppercase tracking-wider text-obsidian/60">
                                Price Details ({count} {count === 1 ? "Item" : "Items"})
                            </h2>

                            <div className="mt-4 space-y-2.5 text-sm">
                                <div className="flex justify-between text-obsidian/80">
                                    <span>Total MRP</span>
                                    <span className="tabular-nums">{formatAmount(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-obsidian/80">
                                    <span>Delivery Fee</span>
                                    <span
                                        className={`font-semibold tabular-nums ${delivery === 0 ? "text-emerald-700" : "text-obsidian"
                                            }`}
                                    >
                                        {checkoutItems.length === 0
                                            ? "—"
                                            : delivery === 0
                                                ? "FREE"
                                                : formatAmount(delivery)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-obsidian/10 pt-4 text-base font-black text-obsidian">
                                <span>Total Amount</span>
                                <motion.span
                                    key={grandTotal}
                                    initial={{ opacity: 0.4, y: -3 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="tabular-nums"
                                >
                                    {formatAmount(grandTotal)}
                                </motion.span>
                            </div>

                            {/* Payment Mode (COD) */}
                            <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-[#FAF9F6] px-3 py-2.5 text-xs text-obsidian/80 ring-1 ring-obsidian/[0.05]">
                                <Banknote className="size-4 shrink-0 text-obsidian" />
                                <span>
                                    <strong className="text-obsidian">Cash on Delivery</strong> ·
                                    Pay {formatAmount(grandTotal)} when it arrives
                                </span>
                            </div>

                            {/* Collapsible Delivery Note (Optional) */}
                            <div className="mt-3 border-t border-obsidian/[0.06] pt-3">
                                <button
                                    type="button"
                                    onClick={() => setNoteOpen((prev) => !prev)}
                                    className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-obsidian/70 transition-colors hover:text-obsidian"
                                >
                                    <span className="inline-flex items-center gap-1.5">
                                        <MessageSquareText className="size-3.5" />
                                        Add delivery note (optional)
                                    </span>
                                    <ChevronDown
                                        className={`size-3.5 transition-transform duration-200 ${noteOpen ? "rotate-180" : ""
                                            }`}
                                    />
                                </button>
                                <AnimatePresence initial={false}>
                                    {noteOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="overflow-hidden"
                                        >
                                            <textarea
                                                rows={2}
                                                maxLength={200}
                                                value={deliveryNote}
                                                onChange={(e) => setDeliveryNote(e.target.value)}
                                                placeholder="E.g., Call before delivery, leave with security..."
                                                className="mt-2.5 w-full resize-none rounded-lg border border-obsidian/15 bg-white px-3 py-2 text-xs text-obsidian placeholder:text-obsidian/40 focus:border-obsidian focus:outline-none"
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Desktop Place Order Button */}
                            <Button
                                type="button"
                                onClick={placeOrder}
                                disabled={isActionDisabled}
                                className="mt-4 h-12 w-full cursor-pointer rounded-lg bg-obsidian text-xs font-bold uppercase tracking-widest text-ivory shadow-sm transition-all hover:bg-obsidian/90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {placingOrder ? (
                                    <span className="inline-flex items-center gap-2">
                                        <Spinner />
                                        Confirming your order...
                                    </span>
                                ) : isLoggedIn ? (
                                    "Place Order"
                                ) : (
                                    "Sign in to Place Order"
                                )}
                            </Button>

                            {/* Freshness & Trust Micro-Strip */}
                            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-obsidian/[0.06] pt-4 text-center">
                                <div className="flex flex-col items-center gap-1">
                                    <Sparkles className="size-4 text-obsidian/60" />
                                    <span className="text-[10px] font-semibold leading-tight text-obsidian/65">
                                        Freshly Packed
                                    </span>
                                </div>
                                <div className="flex flex-col items-center gap-1">
                                    <PackageCheck className="size-4 text-obsidian/60" />
                                    <span className="text-[10px] font-semibold leading-tight text-obsidian/65">
                                        Moisture-Lock Seal
                                    </span>
                                </div>
                                <div className="flex flex-col items-center gap-1">
                                    <ShieldCheck className="size-4 text-emerald-600" />
                                    <span className="text-[10px] font-semibold leading-tight text-obsidian/65">
                                        Safe COD
                                    </span>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>

            {/* Mobile Sticky Bottom Bar */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-obsidian/10 bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur-md lg:hidden">
                <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-base font-black leading-tight tabular-nums text-obsidian">
                            {formatAmount(grandTotal)}
                        </p>
                        <a
                            href="#price-details"
                            className="text-[11px] font-bold uppercase tracking-wider text-project_primary"
                        >
                            View Details
                        </a>
                    </div>
                    <Button
                        type="button"
                        onClick={placeOrder}
                        disabled={isActionDisabled}
                        className="h-11 flex-1 max-w-[200px] cursor-pointer rounded-lg bg-obsidian text-xs font-bold uppercase tracking-widest text-ivory hover:bg-obsidian/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {placingOrder ? (
                            <span className="inline-flex items-center gap-2">
                                <Spinner />
                                Placing...
                            </span>
                        ) : isLoggedIn ? (
                            "Place Order"
                        ) : (
                            "Sign In"
                        )}
                    </Button>
                </div>
            </div>

            {/* Change Address Modal */}
            {addressModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/50 p-4 backdrop-blur-[2px]"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="select-address-title"
                >
                    <div
                        className="fixed inset-0"
                        onClick={() => setAddressModalOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-obsidian/10 px-5 py-4">
                            <h3
                                id="select-address-title"
                                className="text-sm font-bold uppercase tracking-wider text-obsidian"
                            >
                                Select Delivery Address
                            </h3>
                            <button
                                type="button"
                                onClick={() => setAddressModalOpen(false)}
                                aria-label="Close address selector"
                                className="cursor-pointer rounded-full p-1 text-obsidian/50 hover:bg-ivory hover:text-obsidian"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-5">
                            {addresses.map((address) => {
                                const isSelected = address.id === selectedAddress?.id;
                                return (
                                    <button
                                        key={address.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedAddressId(address.id);
                                            setAddressModalOpen(false);
                                        }}
                                        className={`w-full cursor-pointer rounded-lg border p-3.5 text-left transition-all ${isSelected
                                                ? "border-obsidian bg-ivory/70 ring-1 ring-obsidian"
                                                : "border-obsidian/15 bg-white hover:border-obsidian/40"
                                            }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold text-obsidian">
                                                    {address.fullName}
                                                </span>
                                                <span className="rounded bg-obsidian/5 px-1.5 py-0.5 text-[10px] font-bold uppercase text-obsidian/65">
                                                    {address.addressType}
                                                </span>
                                                {address.isDefault && (
                                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                                        <Check className="size-3" /> Default
                                                    </span>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <CheckCircle2 className="size-4 shrink-0 text-obsidian" />
                                            )}
                                        </div>
                                        <p className="mt-1.5 text-xs leading-relaxed text-obsidian/65">
                                            {address.addressLine1}
                                            {address.addressLine2 ? `, ${address.addressLine2}` : ""},{" "}
                                            {address.city}, {address.state} - {address.postalCode}
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-obsidian/80">
                                            Mobile: {address.mobile}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="border-t border-obsidian/10 bg-ivory/40 px-5 py-3.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setAddressModalOpen(false);
                                    openAddressOptions();
                                }}
                                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-obsidian/30 bg-white py-2.5 text-xs font-bold uppercase tracking-wider text-obsidian transition-colors hover:border-obsidian hover:bg-ivory"
                            >
                                <Plus className="size-4" />
                                Add / Manage Addresses
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}