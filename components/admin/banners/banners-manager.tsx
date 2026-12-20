"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, Pencil, X, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import type { BannerType } from "@prisma/client";
import Link from "next/link";

import { PageListHeader, type RangeOption } from "@/components/ui/crm/PageHeader";
import { DataTable } from "@/components/ui/datatable";
import { Button } from "@/components/ui/button";
import {
    createBannerAction,
    updateBannerAction,
    deleteBannerAction,
    cloneBannerAction,
    toggleBannerActiveAction,
    type BannerFormInput,
} from "./actions";
import {
    getBannerColumns,
    getBannerStatus,
    type AdminBannerDTO,
} from "./columns";

type BannerFilter = "ALL" | BannerType;

const BANNER_TYPES: BannerType[] = ["HOME", "OFFER", "FESTIVAL", "PROMOTION"];

const TYPE_OPTIONS: RangeOption<BannerFilter>[] = [
    { value: "ALL", label: "All Banners" },
    { value: "HOME", label: "Home" },
    { value: "OFFER", label: "Offer" },
    { value: "FESTIVAL", label: "Festival" },
    { value: "PROMOTION", label: "Promotion" },
];

const EMPTY_FORM: BannerFormInput = {
    image: "",
    mobileImage: "",
    title: "",
    subtitle: "",
    ctaLabel: "",
    href: "/products",
    sortOrder: 0,
    type: "HOME",
    isActive: true,
    startsAt: "",
    endsAt: "",
};

const PAGE_SIZE = 25;

function toDateTimeLocal(iso: string | null): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export default function BannersManager({
    initialBanners,
}: {
    initialBanners: AdminBannerDTO[];
}) {
    const [banners, setBanners] = useState<AdminBannerDTO[]>(initialBanners);
    const [typeFilter, setTypeFilter] = useState<BannerFilter>("ALL");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [isPending, startTransition] = useTransition();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<BannerFormInput>(EMPTY_FORM);
    const [previewBanner, setPreviewBanner] = useState<AdminBannerDTO | null>(null);
    const router = useRouter();

    const kpis = useMemo(() => {
        let live = 0;
        let scheduled = 0;
        let inactive = 0;
        for (const b of banners) {
            const label = getBannerStatus(b).label;
            if (label === "Live") live++;
            else if (label === "Scheduled") scheduled++;
            else inactive++;
        }
        return { total: banners.length, live, scheduled, inactive };
    }, [banners]);

    const filteredBanners = useMemo(() => {
        const q = query.trim().toLowerCase();
        return banners.filter((b) => {
            if (typeFilter !== "ALL" && b.type !== typeFilter) return false;
            if (!q) return true;
            return (
                (b.title ?? "").toLowerCase().includes(q) ||
                (b.subtitle ?? "").toLowerCase().includes(q) ||
                (b.href ?? "").toLowerCase().includes(q)
            );
        });
    }, [banners, typeFilter, query]);

    const total = filteredBanners.length;
    const pagedBanners = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filteredBanners.slice(start, start + PAGE_SIZE);
    }, [filteredBanners, page]);

    const firstRow = total ? (page - 1) * PAGE_SIZE + 1 : 0;
    const lastRow = Math.min(page * PAGE_SIZE, total);

    const openEditModal = useCallback((banner: AdminBannerDTO) => {
        setEditingId(banner.id);
        setForm({
            image: banner.image,
            mobileImage: banner.mobileImage ?? "",
            title: banner.title ?? "",
            subtitle: banner.subtitle ?? "",
            ctaLabel: banner.ctaLabel ?? "",
            href: banner.href ?? "/products",
            sortOrder: banner.sortOrder,
            type: banner.type,
            isActive: banner.isActive,
            startsAt: toDateTimeLocal(banner.startsAt),
            endsAt: toDateTimeLocal(banner.endsAt),
        });
        setIsModalOpen(true);
    }, []);

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingId(null);
        setForm(EMPTY_FORM);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.image.trim()) {
            toast.error("Please provide a desktop banner image URL.");
            return;
        }

        startTransition(async () => {
            try {
                if (editingId) {
                    const res = await updateBannerAction(editingId, form);
                    if (!res.success || !res.data) {
                        toast.error(res.error ?? "Failed to update banner.");
                        return;
                    }
                    const updated: AdminBannerDTO = {
                        ...res.data,
                        startsAt: res.data.startsAt ? res.data.startsAt.toISOString() : null,
                        endsAt: res.data.endsAt ? res.data.endsAt.toISOString() : null,
                        createdAt: res.data.createdAt.toISOString(),
                    };
                    setBanners((prev) =>
                        prev.map((b) => (b.id === editingId ? updated : b)).sort((a, b) => a.sortOrder - b.sortOrder)
                    );
                    toast.success("Banner updated.");
                } else {
                    const res = await createBannerAction(form);
                    if (!res.success || !res.data) {
                        toast.error(res.error ?? "Failed to create banner.");
                        return;
                    }
                    const created: AdminBannerDTO = {
                        ...res.data,
                        startsAt: res.data.startsAt ? res.data.startsAt.toISOString() : null,
                        endsAt: res.data.endsAt ? res.data.endsAt.toISOString() : null,
                        createdAt: res.data.createdAt.toISOString(),
                    };
                    setBanners((prev) =>
                        [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder)
                    );
                    toast.success("Banner added.");
                }
                closeModal();
            } catch {
                toast.error("Something went wrong while saving.");
            }
        });
    };

    const handleClone = useCallback((id: string) => {
        startTransition(async () => {
            try {
                const res = await cloneBannerAction(id);
                if (!res.success || !res.data) {
                    toast.error(res.error ?? "Failed to clone banner.");
                    return;
                }
                const cloned: AdminBannerDTO = {
                    ...res.data,
                    startsAt: res.data.startsAt ? res.data.startsAt.toISOString() : null,
                    endsAt: res.data.endsAt ? res.data.endsAt.toISOString() : null,
                    createdAt: res.data.createdAt.toISOString(),
                };
                setBanners((prev) =>
                    [...prev, cloned].sort((a, b) => a.sortOrder - b.sortOrder)
                );
                toast.success("Banner cloned as inactive draft.");
            } catch {
                toast.error("Failed to clone banner.");
            }
        });
    }, []);

    const handleToggleActive = useCallback((banner: AdminBannerDTO) => {
        const nextActive = !banner.isActive;
        startTransition(async () => {
            try {
                await toggleBannerActiveAction(banner.id, nextActive);
                setBanners((prev) =>
                    prev.map((b) =>
                        b.id === banner.id ? { ...b, isActive: nextActive } : b
                    )
                );
                toast.success(nextActive ? "Banner activated." : "Banner hidden.");
            } catch {
                toast.error("Failed to update status.");
            }
        });
    }, []);

    const handleDelete = useCallback((banner: AdminBannerDTO) => {
        if (!window.confirm(`Delete "${banner.title || "this banner"}"?`)) return;

        startTransition(async () => {
            try {
                await deleteBannerAction(banner.id);
                setBanners((prev) => prev.filter((b) => b.id !== banner.id));
                setPreviewBanner((prev) => (prev?.id === banner.id ? null : prev));
                toast.success("Banner deleted.");
            } catch {
                toast.error("Failed to delete banner.");
            }
        });
    }, []);

    const columns = useMemo(
        () =>
            getBannerColumns({
                isPending,
                onPreview: setPreviewBanner,
                onEdit: (banner) => router.push(`/admin/banners/${banner.id}/edit`),
                onClone: handleClone,
                onToggleActive: handleToggleActive,
                onDelete: handleDelete,
            }),
        [handleClone, handleDelete, handleToggleActive, isPending, router]
    );

    return (
        <main>
            <PageListHeader<BannerFilter>
                eyebrow="Banners"
                dropdownLabel="By Banner Type"
                rangeOptions={TYPE_OPTIONS}
                selectedRange={typeFilter}
                onRangeChange={(value) => {
                    setTypeFilter(value);
                    setPage(1);
                }}
                searchQuery={query}
                onSearchChange={(value) => {
                    setQuery(value);
                    setPage(1);
                }}
                searchPlaceholder="Search banners..."
                kpis={[
                    { label: "Total Banners", value: kpis.total },
                    { label: "Live", value: kpis.live },
                    { label: "Scheduled", value: kpis.scheduled },
                    { label: "Inactive / Expired", value: kpis.inactive },
                ]}
                actions={
                    <Link
                        href="/admin/banners/new"
                        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-ivory/25 bg-ivory px-3.5 text-xs font-semibold text-obsidian transition-colors hover:bg-ivory/90"
                    >
                        <Plus size={14} strokeWidth={2.5} className="shrink-0 text-obsidian" />
                        <span>Add Banner</span>
                    </Link>
                }
                pagination={{
                    firstRow,
                    lastRow,
                    total,
                    entityName: "banners",
                }}
                footnote="Click a banner row to preview it"
            />

            <DataTable
                columns={columns}
                data={pagedBanners}
                getRowId={(banner) => banner.id}
                isLoading={isPending}
                minTableWidth="min-w-[820px]"
                emptyMessage="No hero banners yet. Click Add Banner to create your first slide."
                pagination={{
                    page,
                    pageSize: PAGE_SIZE,
                    total,
                    onPageChange: setPage,
                }}
            />

            {/* Preview Modal */}
            {previewBanner && (
                <div
                    onClick={() => setPreviewBanner(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900">
                                    {previewBanner.title || "Untitled Banner"}
                                </h2>
                                <p className="text-[11px] text-slate-500">
                                    Storefront preview · {previewBanner.href || "/products"}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewBanner(null)}
                                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Close preview"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="relative h-64 w-full bg-slate-100 sm:h-80">
                            <Image
                                src={previewBanner.image}
                                alt={previewBanner.title || "Banner preview"}
                                fill
                                unoptimized
                                sizes="(max-width: 768px) 100vw, 768px"
                                className="object-cover"
                            />
                            {(previewBanner.subtitle || previewBanner.ctaLabel) && (
                                <>
                                    <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
                                    <div className="relative z-10 flex h-full max-w-md flex-col justify-center px-6 sm:px-10">
                                        {previewBanner.type !== "HOME" && (
                                            <span className="mb-2 inline-flex w-fit rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-900">
                                                {previewBanner.type}
                                            </span>
                                        )}
                                        <h3 className="text-xl font-black leading-tight text-white sm:text-2xl">
                                            {previewBanner.title}
                                        </h3>
                                        {previewBanner.subtitle && (
                                            <p className="mt-1.5 text-xs text-white/90 sm:text-sm">
                                                {previewBanner.subtitle}
                                            </p>
                                        )}
                                        {previewBanner.ctaLabel && (
                                            <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-md bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-900">
                                                {previewBanner.ctaLabel}
                                                <ArrowRight className="size-3.5" />
                                            </span>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    const target = previewBanner;
                                    setPreviewBanner(null);
                                    openEditModal(target);
                                }}
                                className="cursor-pointer gap-1.5 text-xs"
                            >
                                <Pencil className="size-3.5" />
                                Edit Banner
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => setPreviewBanner(null)}
                                className="cursor-pointer bg-slate-900 text-xs text-white hover:bg-slate-800"
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Edit Modal */}
            {isModalOpen && (
                <div
                    onClick={closeModal}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                            <h2 className="text-sm font-bold text-slate-900">
                                {editingId ? "Edit Banner" : "Add New Banner"}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Close modal"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
                        >
                            {form.image.trim() && (
                                <div className="relative h-32 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                    <Image
                                        src={form.image}
                                        alt="Banner live preview"
                                        fill
                                        unoptimized
                                        sizes="(max-width: 768px) 100vw, 640px"
                                        className="object-cover"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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

                            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={closeModal}
                                    disabled={isPending}
                                    className="cursor-pointer"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={isPending}
                                    className="cursor-pointer bg-slate-900 text-white hover:bg-slate-800"
                                >
                                    {isPending
                                        ? "Saving..."
                                        : editingId
                                            ? "Save Changes"
                                            : "Create Banner"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}