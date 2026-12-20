import { getActiveHeroBanners } from "./get-hero-banners";
import HeroCarousel from "./hero-carousel";

export default async function HeroSection() {
    const banners = await getActiveHeroBanners();

    if (banners.length === 0) {
        return null;
    }

    return (
        <section aria-label="Featured promotions" className="overflow-hidden">
            <HeroCarousel banners={banners} />
        </section>
    );
}