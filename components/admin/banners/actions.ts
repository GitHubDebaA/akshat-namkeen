"use server";

import { revalidatePath } from "next/cache";
import { BannerType } from "@prisma/client";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth"; // adjust path if different

async function requireAdmin() {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        throw new Error("Unauthorized");
    }
    // If you have role checks on your session, enforce them here:
    // if (session.user.role !== "ADMIN") throw new Error("Forbidden");
}

export type BannerFormInput = {
    image: string;
    mobileImage?: string | null;
    title?: string | null;
    subtitle?: string | null;
    ctaLabel?: string | null;
    href?: string | null;
    sortOrder?: number;
    type: BannerType;
    isActive: boolean;
    startsAt?: string | null; // ISO / datetime-local string
    endsAt?: string | null;
};

function parseOptionalDate(value?: string | null): Date | null {
    if (!value || !value.trim()) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeString(value?: string | null): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}

export async function getAdminBanners() {
    await requireAdmin();
    return prisma.banner.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
}

export async function createBannerAction(input: BannerFormInput) {
    await requireAdmin();

    if (!input.image?.trim()) {
        return { success: false, error: "Desktop banner image URL is required." };
    }

    const banner = await prisma.banner.create({
        data: {
            image: input.image.trim(),
            mobileImage: normalizeString(input.mobileImage),
            title: normalizeString(input.title),
            subtitle: normalizeString(input.subtitle),
            ctaLabel: normalizeString(input.ctaLabel),
            href: normalizeString(input.href) ?? "/products",
            sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
            type: input.type,
            isActive: input.isActive,
            startsAt: parseOptionalDate(input.startsAt),
            endsAt: parseOptionalDate(input.endsAt),
        },
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");
    return { success: true, data: banner };
}

export async function updateBannerAction(id: string, input: BannerFormInput) {
    await requireAdmin();

    if (!id) return { success: false, error: "Banner ID is required." };
    if (!input.image?.trim()) {
        return { success: false, error: "Desktop banner image URL is required." };
    }

    const banner = await prisma.banner.update({
        where: { id },
        data: {
            image: input.image.trim(),
            mobileImage: normalizeString(input.mobileImage),
            title: normalizeString(input.title),
            subtitle: normalizeString(input.subtitle),
            ctaLabel: normalizeString(input.ctaLabel),
            href: normalizeString(input.href) ?? "/products",
            sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
            type: input.type,
            isActive: input.isActive,
            startsAt: parseOptionalDate(input.startsAt),
            endsAt: parseOptionalDate(input.endsAt),
        },
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");
    return { success: true, data: banner };
}

export async function toggleBannerActiveAction(id: string, isActive: boolean) {
    await requireAdmin();

    await prisma.banner.update({
        where: { id },
        data: { isActive },
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");
    return { success: true };
}

export async function cloneBannerAction(id: string) {
    await requireAdmin();

    const original = await prisma.banner.findUnique({ where: { id } });
    if (!original) {
        return { success: false, error: "Original banner not found." };
    }

    const cloned = await prisma.banner.create({
        data: {
            image: original.image,
            mobileImage: original.mobileImage,
            title: original.title ? `${original.title} (Copy)` : "Untitled Banner (Copy)",
            subtitle: original.subtitle,
            ctaLabel: original.ctaLabel,
            href: original.href,
            sortOrder: original.sortOrder + 1,
            type: original.type,
            isActive: false, // keep clones inactive until admin reviews & publishes
            startsAt: original.startsAt,
            endsAt: original.endsAt,
        },
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");
    return { success: true, data: cloned };
}

export async function deleteBannerAction(id: string) {
    await requireAdmin();

    await prisma.banner.delete({ where: { id } });

    revalidatePath("/");
    revalidatePath("/admin/banners");
    return { success: true };
}

export async function getBannerById(id: string) {
    await requireAdmin();
    return prisma.banner.findUnique({ where: { id } });
}