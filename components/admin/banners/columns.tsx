"use client";

import Image from "next/image";
import {
    Calendar,
    Copy,
    ExternalLink,
    Eye,
    EyeOff,
    MoreHorizontal,
    Pencil,
    Trash2,
} from "lucide-react";
import type { BannerType } from "@prisma/client";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DataTableColumn } from "@/components/ui/datatable";

export type AdminBannerDTO = {
    id: string;
    image: string;
    mobileImage: string | null;
    title: string | null;
    subtitle: string | null;
    ctaLabel: string | null;
    href: string | null;
    sortOrder: number;
    type: BannerType;
    isActive: boolean;
    startsAt: string | null;
    endsAt: string | null;
    createdAt: string;
};

export function getBannerStatus(banner: AdminBannerDTO): {
    label: string;
    className: string;
    dotClass: string;
} {
    if (!banner.isActive) {
        return {
            label: "Inactive",
            className: "bg-slate-100 text-slate-600 border-slate-200",
            dotClass: "bg-slate-400",
        };
    }
    const now = Date.now();
    if (banner.startsAt && new Date(banner.startsAt).getTime() > now) {
        return {
            label: "Scheduled",
            className: "bg-amber-50 text-amber-700 border-amber-200",
            dotClass: "bg-amber-500",
        };
    }
    if (banner.endsAt && new Date(banner.endsAt).getTime() < now) {
        return {
            label: "Expired",
            className: "bg-rose-50 text-rose-700 border-rose-200",
            dotClass: "bg-rose-500",
        };
    }
    return {
        label: "Live",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dotClass: "bg-emerald-500",
    };
}

type BannerColumnHandlers = {
    isPending: boolean;
    onPreview: (banner: AdminBannerDTO) => void;
    onEdit: (banner: AdminBannerDTO) => void;
    onClone: (id: string) => void;
    onToggleActive: (banner: AdminBannerDTO) => void;
    onDelete: (banner: AdminBannerDTO) => void;
};

export function getBannerColumns({
    isPending,
    onPreview,
    onEdit,
    onClone,
    onToggleActive,
    onDelete,
}: BannerColumnHandlers): DataTableColumn<AdminBannerDTO>[] {
    return [
        {
            id: "banner",
            header: "Banner",
            size: 280,
            cell: (banner) => (
                <button
                    type="button"
                    onClick={() => onPreview(banner)}
                    className="flex min-w-0 cursor-pointer items-center gap-3 text-left"
                >
                    <div className="relative h-10 w-20 shrink-0 overflow-hidden rounded border border-obsidian/10 bg-ivory/60">
                        <Image
                            src={banner.image}
                            alt={banner.title || "Banner preview"}
                            fill
                            sizes="80px"
                            className="object-cover"
                        />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold leading-tight text-obsidian">
                            {banner.title || "Untitled Banner"}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] leading-tight text-obsidian/50">
                            <ExternalLink size={11} className="shrink-0" aria-hidden="true" />
                            <span className="truncate">{banner.href || "/products"}</span>
                        </p>
                    </div>
                </button>
            ),
        },
        {
            id: "status",
            header: "Status",
            size: 130,
            cell: (banner) => {
                const status = getBannerStatus(banner);
                return (
                    <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-none ${status.className}`}
                    >
                        <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                        {status.label}
                    </span>
                );
            },
        },
        {
            id: "type",
            header: "Type",
            size: 120,
            cell: (banner) => (
                <span className="inline-flex whitespace-nowrap rounded-md border border-obsidian/15 bg-ivory/60 px-2 py-0.5 text-[11px] font-semibold leading-none text-obsidian">
                    {banner.type}
                </span>
            ),
        },
        {
            id: "schedule",
            header: "Schedule",
            size: 165,
            cell: (banner) =>
                banner.startsAt || banner.endsAt ? (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-obsidian/70">
                        <Calendar size={12} className="shrink-0 text-obsidian/45" aria-hidden="true" />
                        {banner.startsAt
                            ? new Date(banner.startsAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                            })
                            : "Now"}{" "}
                        –{" "}
                        {banner.endsAt
                            ? new Date(banner.endsAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                            })
                            : "Always"}
                    </span>
                ) : (
                    <span className="text-xs text-obsidian/40">Always on</span>
                ),
        },
        {
            id: "sortOrder",
            header: "Order",
            size: 80,
            headerClassName: "text-center",
            cellClassName: "text-center text-xs font-bold tabular-nums text-obsidian/75",
            cell: (banner) => `#${banner.sortOrder}`,
        },
        {
            id: "actions",
            header: "Action",
            size: 75,
            headerClassName: "text-right",
            cellClassName: "text-right overflow-visible",
            cell: (banner) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <button
                                    type="button"
                                    disabled={isPending}
                                    aria-label={`Actions for ${banner.title || "banner"}`}
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-obsidian/70 transition-colors hover:bg-ivory hover:text-obsidian focus:outline-none disabled:opacity-50"
                                >
                                    <MoreHorizontal size={16} aria-hidden="true" />
                                </button>
                            }
                        />
                        <DropdownMenuContent align="end" className="w-40 p-0 shadow-lg">
                            <DropdownMenuItem
                                onClick={() => onPreview(banner)}
                                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                            >
                                <Eye size={13} />
                                Preview
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => onToggleActive(banner)}
                                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                            >
                                {banner.isActive ? <EyeOff size={13} /> : <Eye size={13} />}
                                {banner.isActive ? "Hide" : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => onEdit(banner)}
                                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                            >
                                <Pencil size={13} />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => onClone(banner.id)}
                                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                            >
                                <Copy size={13} />
                                Clone
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => onDelete(banner)}
                                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 focus:bg-rose-50 data-[highlighted]:bg-rose-50"
                            >
                                <Trash2 size={13} />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            ),
        },
    ];
}