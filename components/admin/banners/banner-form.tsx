"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { BannerType } from "@prisma/client";

import { Button } from "@/components/ui/button";
import {
    createBannerAction,
    updateBannerAction,
    deleteBannerAction,
    type BannerFormInput,
} from "./actions";
import type { AdminBannerDTO } from "./columns";

const BANNER_TYPES: BannerType[] = ["HOME", "OFFER", "FESTIVAL", "PROMOTION"];

function toDateTimeLocal(iso: string | null): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export default function BannerForm({
    initialBanner,
    defaultSortOrder = 0,
}: {
    initialBanner?: AdminBannerDTO | null;
    defaultSortOrder?: number;
}) {
    const router = useRouter();
    const isEditing = Boolean(initialBanner);
    const [isPending, startTransition] = useTransition();

    const [form, setForm] = useState<BannerFormInput>(() => ({
        image: initialBanner?.image ?? "",
        mobileImage: initialBanner?.mobileImage ?? "",
        title: initialBanner?.title ?? "",
        subtitle: initialBanner?.subtitle ?? "",
        ctaLabel: initialBanner?.ctaLabel ?? "",
        href: initialBanner?.href ?? "/products",
        sortOrder: initialBanner?.sortOrder ?? defaultSortOrder,
        type: initialBanner?.type ?? "HOME",
        isActive: initialBanner?.isActive ?? true,
        startsAt: toDateTimeLocal(initialBanner?.startsAt ?? null),
        endsAt: toDateTimeLocal(initialBanner?.endsAt ?? null),
    }));

    const hasOverlay = Boolean(form.subtitle?.trim() || form.ctaLabel?.trim());

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.image.trim()) {
            toast.error("Please provide a desktop banner image URL.");
            return;
        }

        startTransition(async () => {
            try {
                if (isEditing && initialBanner) {
                    const res = await updateBannerAction(initialBanner.id, form);
                    if (!res.success) {
                        toast.error(res.error ?? "Failed to update banner.");
                        return;
                    }
                    toast.success("Banner updated.");
                } else {
                    const res = await createBannerAction(form);
                    if (!res.success) {
                        toast.error(res.error ?? "Failed to create banner.");
                        return;
                    }
                    toast.success("Banner created.");
                }
                router.push("/admin/banners");
                router.refresh();
            } catch {
                toast.error("Something went wrong while saving.");
            }
        });
    };

    const handleDelete = () => {
        if (!initialBanner) return;
        if (!window.confirm(`Delete "${initialBanner.title || "this banner"}"?`)) return;

        startTransition(async () => {
            try {
                await deleteBannerAction(initialBanner.id);
                toast.success("Banner deleted.");
                router.push("/admin/banners");
                router.refresh();
            } catch {
                toast.error("Failed to delete banner.");
            }
        });
    };

    return (
        <main className="min-h-full bg-slate-50/70">
            {/* Top Bar */}
            <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
                <div className="mx-auto flex max-w-5xl flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/admin/banners"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                            aria-label="Back to banners"
                        >
                            <ArrowLeft className="size-4" />
                        </Link>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight text-slate-900">
                                {isEditing ? "Edit Banner" : "Add New Banner"}
                            </h1>
                            <p className="text-xs text-slate-500">
                                {isEditing
                                    ? `Updating "${initialBanner?.title || "Untitled Banner"}"`
                                    : "Create a new slide for the home page hero carousel."}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {isEditing && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isPending}
                                onClick={handleDelete}
                                className="cursor-pointer gap-1.5 border-rose-200 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            >
                                <Trash2 className="size-3.5" />
                                Delete
                            </Button>
                        )}
                        <Button
                            type="submit"
                            form="banner-form"
                            size="sm"
                            disabled={isPending}
                            className="cursor-pointer gap-1.5 bg-slate-900 text-xs text-white hover:bg-slate-800"
                        >
                            <Save className="size-3.5" />
                            {isPending
                                ? "Saving..."
                                : isEditing
                                    ? "Save Changes"
                                    : "Create Banner"}
                        </Button>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
                {/* Saving Rules & Pattern Note */}
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs">
                    <p className="font-semibold text-slate-900">
                        Banner Rules &amp; Pattern
                    </p>
                    <ul className="mt-1.5 list-inside list-disc space-y-1 text-[11px] leading-relaxed">
                        <li>
                            <span className="font-medium text-slate-800">Image already has text?</span>{" "}
                            Leave <span className="font-medium text-slate-700">Subtitle</span> and{" "}
                            <span className="font-medium text-slate-700">CTA Button Label</span> empty so the image renders cleanly without the dark overlay scrim or duplicate text. (You can still fill <span className="font-medium text-slate-700">Title</span> for alt text/SEO.)
                        </li>
                        <li>
                            <span className="font-medium text-slate-800">Clean image without text?</span>{" "}
                            Add a <span className="font-medium text-slate-700">Subtitle</span> or{" "}
                            <span className="font-medium text-slate-700">CTA Label</span> to automatically enable the gradient scrim, overlay heading, and flat CTA button.
                        </li>
                        <li>
                            <span className="font-medium text-slate-800">Defaults &amp; Visibility:</span>{" "}
                            Empty links default to{" "}
                            <code className="rounded bg-slate-100 px-1 py-0.5 text-[10px] text-slate-800">
                                /products
                            </code>
                            . Lower <span className="font-medium text-slate-700">Sort Order</span> values appear first. When no banners are live within schedule, the hero section hides automatically.
                        </li>
                    </ul>
                </div>

                {/* Live Storefront Preview */}
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Live Storefront Preview
                        </span>
                        <span className="text-[11px] text-slate-400">
                            {hasOverlay ? "Overlay mode enabled" : "Image-only mode"}
                        </span>
                    </div>
                    <div className="relative h-[150px] w-full bg-slate-100 sm:h-[190px] lg:h-[230px]">
                        {form.image.trim() ? (
                            <>
                                <Image
                                    src={form.image}
                                    alt={form.title || "Banner preview"}
                                    fill
                                    unoptimized
                                    sizes="(max-width: 1024px) 100vw, 1024px"
                                    className="object-cover"
                                />
                                {hasOverlay && (
                                    <>
                                        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
                                        <div className="relative z-10 flex h-full max-w-xl flex-col justify-center px-6 sm:px-10">
                                            {form.type !== "HOME" && (
                                                <span className="mb-1 inline-flex w-fit rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-900">
                                                    {form.type}
                                                </span>
                                            )}
                                            <h2 className="line-clamp-1 text-base font-black leading-tight text-white sm:text-xl md:text-2xl">
                                                {form.title || "Banner Heading"}
                                            </h2>
                                            {form.subtitle && (
                                                <p className="mt-0.5 line-clamp-1 text-xs text-white/90 sm:text-sm">
                                                    {form.subtitle}
                                                </p>
                                            )}
                                            {form.ctaLabel && (
                                                <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-white px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-900 sm:text-xs">
                                                    {form.ctaLabel}
                                                    <ArrowRight className="size-3.5" />
                                                </span>
                                            )}
                                        </div>
                                    </>
                                )}
                            </>
                        ) : (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                Paste a Desktop Image URL below to preview the banner
                            </div>
                        )}
                    </div>
                </section>

                {/* Form Fields */}
                <form
                    id="banner-form"
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Desktop Image URL *
                            </label>
                            <input
                                type="url"
                                required
                                placeholder="https://..."
                                value={form.image}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, image: e.target.value }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Mobile Image URL (Optional)
                            </label>
                            <input
                                type="url"
                                placeholder="Optional square/portrait crop for mobile"
                                value={form.mobileImage ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        mobileImage: e.target.value,
                                    }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Title / Alt Text
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Festive Namkeen Sale"
                                value={form.title ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, title: e.target.value }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Link URL (href)
                            </label>
                            <input
                                type="text"
                                placeholder="/products"
                                value={form.href ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, href: e.target.value }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Subtitle (Optional Overlay Copy)
                            </label>
                            <input
                                type="text"
                                placeholder="Leave empty if text is already baked into the image"
                                value={form.subtitle ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        subtitle: e.target.value,
                                    }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                CTA Button Label (Optional)
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Shop Now"
                                value={form.ctaLabel ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        ctaLabel: e.target.value,
                                    }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Type
                                </label>
                                <select
                                    value={form.type}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            type: e.target.value as BannerType,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                                >
                                    {BANNER_TYPES.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Sort Order
                                </label>
                                <input
                                    type="number"
                                    value={form.sortOrder ?? 0}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            sortOrder: Number(e.target.value) || 0,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Start Schedule (Optional)
                            </label>
                            <input
                                type="datetime-local"
                                value={form.startsAt ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        startsAt: e.target.value,
                                    }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                End Schedule (Optional)
                            </label>
                            <input
                                type="datetime-local"
                                value={form.endsAt ?? ""}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, endsAt: e.target.value }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                        </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                        <input
                            type="checkbox"
                            checked={form.isActive}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    isActive: e.target.checked,
                                }))
                            }
                            className="size-4 accent-slate-900"
                        />
                        Active (visible on home page when within schedule)
                    </label>

                    <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                        <Link
                            href="/admin/banners"
                            className="inline-flex h-9 items-center rounded-md border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </Link>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={isPending}
                            className="cursor-pointer bg-slate-900 text-xs text-white hover:bg-slate-800"
                        >
                            {isPending
                                ? "Saving..."
                                : isEditing ? "Save Changes" : "Create Banner"}
                        </Button>
                    </div>
                </form>
            </div>
        </main>
    );
}