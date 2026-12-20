import prisma from "@/lib/prisma";

export type HeroBannerDTO = {
    id: string;
    title: string;
    subtitle: string | null;
    badge: string | null;
    ctaLabel: string | null;
    href: string;
    desktopImageUrl: string;
    mobileImageUrl: string | null;
};

export async function getActiveHeroBanners(): Promise<HeroBannerDTO[]> {
    try {
        const now = new Date();
        const banners = await prisma.banner.findMany({
            where: {
                isActive: true,
                type: { in: ["HOME", "OFFER", "FESTIVAL", "PROMOTION"] },
                AND: [
                    { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
                    { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
                ],
            },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
            select: {
                id: true,
                image: true,
                mobileImage: true,
                title: true,
                subtitle: true,
                ctaLabel: true,
                href: true,
                type: true,
            },
        });

        return banners.map((banner) => ({
            id: banner.id,
            title: banner.title || "Akshat Namkeen",
            subtitle: banner.subtitle,
            badge:
                banner.subtitle || banner.ctaLabel
                    ? banner.type !== "HOME"
                        ? banner.type
                        : null
                    : null,
            ctaLabel: banner.ctaLabel,
            href: banner.href || "/products",
            desktopImageUrl: banner.image,
            mobileImageUrl: banner.mobileImage,
        }));
    } catch (error) {
        console.error("Failed to fetch hero banners:", error);
        return [];
    }
}