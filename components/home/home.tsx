import { Suspense } from "react";
import { getActiveHeroBanners } from "./hero/get-hero-banners";
import HeroCarousel from "./hero/hero-carousel";
import ShopByCategory from "./shop-by-category/shop-by-category";
import JustDropped from "./just-dropped/just-dropped";
import Featured from "./featured/featured";
import WhyChooseUsSection from "./why-choose-us/why-choose-us";
import ViewAll from "./view-all/view-all";

function SectionRowSkeleton({ titleWidth = "w-44" }: { titleWidth?: string }) {
    return (
        <div aria-hidden="true" className="animate-pulse space-y-4 py-2">
            <div className="flex items-end justify-between">
                <div className="space-y-2">
                    <div className={`h-6 ${titleWidth} rounded bg-obsidian/10`} />
                    <div className="h-3.5 w-64 rounded bg-obsidian/[0.07]" />
                </div>
                <div className="h-4 w-16 rounded bg-obsidian/[0.07]" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {[1, 2, 3, 4].map((card) => (
                    <div
                        key={card}
                        className="overflow-hidden rounded-xl bg-white ring-1 ring-obsidian/[0.06]"
                    >
                        <div className="aspect-square w-full bg-ivory" />
                        <div className="space-y-2 p-3">
                            <div className="h-4 w-3/4 rounded bg-obsidian/10" />
                            <div className="h-3.5 w-1/2 rounded bg-obsidian/[0.07]" />
                            <div className="h-8 w-full rounded-full bg-obsidian/10" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default async function Home() {
    const banners = await getActiveHeroBanners();
    const hasBanners = banners.length > 0;

    return (
        <div
            className={`mb-12 space-y-10 overflow-x-clip sm:space-y-14 md:mb-20 md:space-y-16 ${hasBanners ? "" : "pt-6"
                }`}
        >
            {/* Hero — flush under navbar when active; omitted when empty */}
            {hasBanners && (
                <section aria-label="Featured promotions" className="overflow-hidden">
                    <HeroCarousel banners={banners} />
                </section>
            )}

            {/* Categories */}
            <Suspense fallback={<SectionRowSkeleton titleWidth="w-40" />}>
                <ShopByCategory />
            </Suspense>

            {/* Just Dropped */}
            <Suspense fallback={<SectionRowSkeleton titleWidth="w-36" />}>
                <JustDropped />
            </Suspense>

            {/* Featured */}
            <Suspense fallback={<SectionRowSkeleton titleWidth="w-32" />}>
                <Featured />
            </Suspense>

            {/* Trust / Value Props */}
            <WhyChooseUsSection />

            {/* Final CTA */}
            <ViewAll />
        </div>
    );
}