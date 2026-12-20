"use client";

import { useSyncExternalStore } from "react";
import { ShoppingBag, User } from "lucide-react";
import { useSession } from "next-auth/react";

import { useCart } from "@/store/cart";
import { useAccountOptions } from "@/store/account/options/option";

const emptySubscribe = () => () => { };
function useIsClient() {
    return useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    );
}

export default function HeaderActions() {
    const isClient = useIsClient();
    const { data: session } = useSession();

    const { openCart, itemCount } = useCart();
    const { openAccountOptions } = useAccountOptions();

    const count = isClient ? itemCount() : 0;
    const userName = session?.user?.name?.trim();
    const firstName = userName ? userName.split(/\s+/)[0] : null;

    return (
        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
            {/* Minimal Editorial Bag Trigger with Inline Badge */}
            <button
                type="button"
                onClick={openCart}
                aria-label={`Open bag (${count} ${count === 1 ? "item" : "items"})`}
                className="group inline-flex cursor-pointer items-center gap-2 py-2 text-obsidian transition-colors hover:text-project_primary active:scale-95"
            >
                <ShoppingBag className="size-[18px] stroke-[1.75]" />
                <span className="hidden text-xs font-semibold uppercase tracking-[0.14em] sm:inline">
                    Bag
                </span>
                {count > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-obsidian px-1.5 text-[10px] font-bold leading-none tabular-nums text-ivory transition-colors group-hover:bg-project_primary">
                        {count > 99 ? "99+" : count}
                    </span>
                )}
            </button>

            {/* Subtle Vertical Divider */}
            <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-obsidian/15 sm:block"
            />

            {/* Clean Account Trigger */}
            <button
                type="button"
                onClick={openAccountOptions}
                aria-label={firstName ? `Account: ${firstName}` : "Sign in or account"}
                className="group inline-flex cursor-pointer items-center gap-2 py-2 text-obsidian transition-colors hover:text-project_primary active:scale-95"
            >
                <User className="size-[18px] stroke-[1.75]" />
                <span className="hidden max-w-[96px] truncate text-xs font-semibold uppercase tracking-[0.14em] sm:inline">
                    {firstName ?? "Sign In"}
                </span>
            </button>
        </div>
    );
}