import prisma from "@/lib/prisma";
import BannerForm from "@/components/admin/banners/banner-form";

export const dynamic = "force-dynamic";

export default async function NewBannerPage() {
    const count = await prisma.banner.count();
    return <BannerForm defaultSortOrder={count} />;
}