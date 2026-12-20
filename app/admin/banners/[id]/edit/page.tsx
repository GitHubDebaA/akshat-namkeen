import { notFound } from "next/navigation";
import { getBannerById } from "@/components/admin/banners/actions";
import BannerForm from "@/components/admin/banners/banner-form";

export const dynamic = "force-dynamic";

export default async function EditBannerPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const banner = await getBannerById(id);

    if (!banner) {
        notFound();
    }

    const serialized = {
        id: banner.id,
        image: banner.image,
        mobileImage: banner.mobileImage,
        title: banner.title,
        subtitle: banner.subtitle,
        ctaLabel: banner.ctaLabel,
        href: banner.href,
        sortOrder: banner.sortOrder,
        type: banner.type,
        isActive: banner.isActive,
        startsAt: banner.startsAt ? banner.startsAt.toISOString() : null,
        endsAt: banner.endsAt ? banner.endsAt.toISOString() : null,
        createdAt: banner.createdAt.toISOString(),
    };

    return <BannerForm initialBanner={serialized} />;
}