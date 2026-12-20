import { getAdminBanners } from "./actions";
import BannersManager from "./banners-manager";

export default async function BannerController() {
    const banners = await getAdminBanners();

    const serialized = banners.map((b) => ({
        id: b.id,
        image: b.image,
        mobileImage: b.mobileImage,
        title: b.title,
        subtitle: b.subtitle,
        ctaLabel: b.ctaLabel,
        href: b.href,
        sortOrder: b.sortOrder,
        type: b.type,
        isActive: b.isActive,
        startsAt: b.startsAt ? b.startsAt.toISOString() : null,
        endsAt: b.endsAt ? b.endsAt.toISOString() : null,
        createdAt: b.createdAt.toISOString(),
    }));

    return <BannersManager initialBanners={serialized} />;
}