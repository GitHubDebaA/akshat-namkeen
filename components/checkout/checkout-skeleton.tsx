export default function CheckoutSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="min-h-[calc(100vh-4rem)] animate-pulse bg-[#FAF9F6] pb-24 lg:pb-8"
        >
            {/* Top Checkout Step Bar */}
            <div className="border-b border-obsidian/[0.07] bg-white/95">
                <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-3 py-3 sm:px-5">
                    <div className="flex items-center gap-2">
                        <div className="size-4 rounded bg-obsidian/10" />
                        <div className="hidden h-3 w-28 rounded bg-obsidian/10 sm:block" />
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4">
                        <div className="h-3 w-8 rounded bg-emerald-600/20" />
                        <div className="h-px w-6 bg-obsidian/15 sm:w-12" />
                        <div className="h-3 w-14 rounded bg-obsidian/10" />
                        <div className="h-px w-6 bg-obsidian/15 sm:w-12" />
                        <div className="h-3 w-14 rounded bg-obsidian/10" />
                    </div>

                    <div className="hidden items-center gap-1.5 sm:flex">
                        <div className="size-4 rounded-full bg-emerald-600/20" />
                        <div className="h-3 w-24 rounded bg-obsidian/10" />
                    </div>
                </div>
            </div>

            {/* Main Wider 2-Column Layout */}
            <div className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-5 lg:py-6">
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
                    {/* LEFT COLUMN: Delivery Strip + Progress + Compact Bag */}
                    <div className="space-y-3.5 lg:col-span-8">
                        {/* Compact Delivery Address Strip */}
                        <div className="flex flex-col justify-between gap-3 rounded-xl bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ring-1 ring-obsidian/[0.06] sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex items-center gap-2">
                                    <div className="h-4 w-48 rounded bg-obsidian/10" />
                                    <div className="h-4 w-12 rounded bg-obsidian/[0.07]" />
                                </div>
                                <div className="h-3 w-3/4 max-w-md rounded bg-obsidian/[0.07]" />
                                <div className="h-3 w-44 rounded bg-emerald-600/15" />
                            </div>
                            <div className="h-8 w-32 shrink-0 rounded-md bg-obsidian/10" />
                        </div>

                        {/* Free Delivery Progress Banner */}
                        <div className="rounded-xl bg-white px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ring-1 ring-obsidian/[0.06]">
                            <div className="mb-2 flex items-center gap-2">
                                <div className="size-4 rounded bg-obsidian/10" />
                                <div className="h-3 w-56 rounded bg-obsidian/10" />
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-obsidian/[0.08]" />
                        </div>

                        {/* Borderless Compact CheckoutItems Card */}
                        <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] ring-1 ring-obsidian/[0.06]">
                            {/* Compact Header */}
                            <div className="flex items-center justify-between border-b border-obsidian/10 px-3.5 py-2.5">
                                <div className="h-3 w-24 rounded bg-obsidian/10" />
                                <div className="h-3 w-16 rounded bg-obsidian/10" />
                            </div>

                            {/* Compact Item Rows */}
                            <div className="divide-y divide-obsidian/[0.08]">
                                {[1, 2, 3].map((row) => (
                                    <div
                                        key={row}
                                        className="flex items-start gap-3 px-3.5 py-2.5 sm:items-center sm:gap-3.5"
                                    >
                                        {/* Thumbnail */}
                                        <div className="h-16 w-16 shrink-0 rounded-md bg-ivory sm:h-[72px] sm:w-[72px]" />

                                        {/* Details + Inline Qty Pill */}
                                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                                            <div className="min-w-0 flex-1 space-y-1.5">
                                                {/* Line 1: Product Name + Variant Badge */}
                                                <div className="flex items-center gap-1.5">
                                                    <div className="h-4 w-36 rounded bg-obsidian/10 sm:w-44" />
                                                    <div className="h-4 w-16 rounded bg-obsidian/[0.07]" />
                                                </div>

                                                {/* Line 2: Discount Badge + Selling Price */}
                                                <div className="flex items-center gap-1.5">
                                                    <div className="h-4 w-12 rounded bg-emerald-600/15" />
                                                    <div className="h-3.5 w-16 rounded bg-obsidian/10" />
                                                </div>

                                                {/* Line 3: Total Amount */}
                                                <div className="h-4 w-32 rounded bg-obsidian/10" />
                                            </div>

                                            {/* Qty Pill */}
                                            <div className="h-8 w-30 shrink-0 rounded-full bg-obsidian/10" />
                                        </div>

                                        {/* Inline Remove Icon */}
                                        <div className="mt-1 size-5 shrink-0 rounded-full bg-obsidian/[0.07] sm:mt-0" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Sticky Price Details & Place Order */}
                    <aside className="lg:sticky lg:top-4 lg:col-span-4">
                        <div className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ring-1 ring-obsidian/[0.06]">
                            <div className="h-3 w-36 rounded bg-obsidian/10" />

                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="h-3.5 w-20 rounded bg-obsidian/[0.08]" />
                                    <div className="h-3.5 w-16 rounded bg-obsidian/[0.08]" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="h-3.5 w-24 rounded bg-obsidian/[0.08]" />
                                    <div className="h-3.5 w-12 rounded bg-emerald-600/15" />
                                </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-obsidian/10 pt-4">
                                <div className="h-4 w-28 rounded bg-obsidian/15" />
                                <div className="h-5 w-20 rounded bg-obsidian/15" />
                            </div>

                            {/* COD Box */}
                            <div className="mt-4 h-10 w-full rounded-lg bg-[#FAF9F6] ring-1 ring-obsidian/[0.05]" />

                            {/* Optional Delivery Note */}
                            <div className="mt-3 border-t border-obsidian/[0.06] pt-3">
                                <div className="h-3.5 w-40 rounded bg-obsidian/[0.08]" />
                            </div>

                            {/* Place Order Button */}
                            <div className="mt-4 h-12 w-full rounded-lg bg-obsidian/15" />

                            {/* Freshness & Trust Micro-Strip */}
                            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-obsidian/[0.06] pt-4">
                                {[1, 2, 3].map((item) => (
                                    <div key={item} className="flex flex-col items-center gap-1.5">
                                        <div className="size-4 rounded-full bg-obsidian/10" />
                                        <div className="h-2.5 w-14 rounded bg-obsidian/[0.07]" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </aside>
                </div>
            </div>

            {/* Mobile Sticky Bottom Bar */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-obsidian/10 bg-white/95 px-4 py-3 lg:hidden">
                <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="h-4 w-20 rounded bg-obsidian/15" />
                        <div className="h-2.5 w-16 rounded bg-obsidian/10" />
                    </div>
                    <div className="h-11 flex-1 max-w-[200px] rounded-lg bg-obsidian/15" />
                </div>
            </div>
        </div>
    );
}