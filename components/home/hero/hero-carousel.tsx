"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight } from "lucide-react";

import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
    type CarouselApi,
} from "@/components/ui/carousel";
import type { HeroBannerDTO } from "./get-hero-banners";

export default function HeroCarousel({
    banners,
}: {
    banners: HeroBannerDTO[];
}) {
    const [api, setApi] = useState<CarouselApi | null>(null);
    const [current, setCurrent] = useState(0);
    const [count, setCount] = useState(banners.length);

    const autoplayRef = useRef(
        Autoplay({
            delay: 4500,
            stopOnInteraction: false,
            stopOnMouseEnter: true,
        })
    );

    useEffect(() => {
        if (!api) return;

        const syncState = () => {
            setCount(api.scrollSnapList().length);
            setCurrent(api.selectedScrollSnap());
        };

        api.on("init", syncState);
        api.on("reInit", syncState);
        api.on("select", syncState);

        return () => {
            api.off("init", syncState);
            api.off("reInit", syncState);
            api.off("select", syncState);
        };
    }, [api]);

    if (banners.length === 0) return null;

    return (
        <section
            aria-label="Promotional banners"
            className="group relative w-full overflow-hidden bg-ivory"
        >
            <Carousel
                setApi={setApi}
                opts={{ loop: true, align: "start" }}
                plugins={banners.length > 1 ? [autoplayRef.current] : []}
                className="relative w-full"
            >
                <CarouselContent className="-ml-0">
                    {banners.map((banner, index) => {
                        const isFirst = index === 0;
                        const hasOverlayCopy = Boolean(
                            banner.badge || banner.subtitle || banner.ctaLabel
                        );

                        return (
                            <CarouselItem
                                key={banner.id}
                                className="relative h-[220px] w-full basis-full pl-0 sm:h-[300px] md:h-[380px] lg:h-[460px] xl:h-[500px]"
                            >
                                <Link
                                    href={banner.href || "/products"}
                                    className="relative block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-obsidian"
                                >
                                    {/* Desktop / Default Image */}
                                    <Image
                                        src={banner.desktopImageUrl}
                                        alt={banner.title}
                                        fill
                                        priority={isFirst}
                                        sizes="100vw"
                                        className={
                                            banner.mobileImageUrl
                                                ? "hidden object-cover object-center sm:block"
                                                : "object-cover object-center"
                                        }
                                    />

                                    {/* Optional Dedicated Mobile Image */}
                                    {banner.mobileImageUrl && (
                                        <Image
                                            src={banner.mobileImageUrl}
                                            alt={banner.title}
                                            fill
                                            priority={isFirst}
                                            sizes="100vw"
                                            className="object-cover object-center sm:hidden"
                                        />
                                    )}

                                    {/* Subtle Amazon-style Bottom & Left Gradient Scrim */}
                                    {hasOverlayCopy && (
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 bg-gradient-to-r from-obsidian/70 via-obsidian/30 to-transparent"
                                        />
                                    )}

                                    {/* Overlay Copy & CTA */}
                                    {hasOverlayCopy && (
                                        <div className="relative z-10 flex h-full w-full max-w-xl flex-col justify-center px-5 py-6 sm:px-10 md:px-14 lg:px-16">
                                            {banner.badge && (
                                                <span className="mb-2 inline-flex w-fit rounded bg-project_primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white sm:text-xs">
                                                    {banner.badge}
                                                </span>
                                            )}

                                            <h1 className="line-clamp-2 text-lg font-black leading-tight text-white drop-shadow-sm sm:text-2xl md:text-3xl lg:text-4xl">
                                                {banner.title}
                                            </h1>

                                            {banner.subtitle && (
                                                <p className="mt-1.5 line-clamp-2 text-xs text-white/90 sm:mt-2.5 sm:text-sm md:text-base">
                                                    {banner.subtitle}
                                                </p>
                                            )}

                                            {banner.ctaLabel && (
                                                <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-obsidian shadow-sm transition-transform group-hover:translate-x-0.5 sm:mt-5 sm:px-6 sm:py-2.5 sm:text-xs">
                                                    {banner.ctaLabel}
                                                    <ArrowRight className="size-3.5" />
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </Link>
                            </CarouselItem>
                        );
                    })}
                </CarouselContent>

                {/* Prev / Next Arrows — Visible on Desktop Hover */}
                {banners.length > 1 && (
                    <>
                        <CarouselPrevious
                            aria-label="Previous banner"
                            className="left-3 z-20 hidden h-11 w-11 border-white/40 bg-white/85 text-obsidian shadow-md backdrop-blur-sm transition-opacity hover:bg-white md:inline-flex md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                        />
                        <CarouselNext
                            aria-label="Next banner"
                            className="right-3 z-20 hidden h-11 w-11 border-white/40 bg-white/85 text-obsidian shadow-md backdrop-blur-sm transition-opacity hover:bg-white md:inline-flex md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                        />
                    </>
                )}

                {/* Pagination Dots */}
                {count > 1 && (
                    <div
                        role="tablist"
                        aria-label="Banner slides"
                        className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-obsidian/30 px-2.5 py-1.5 backdrop-blur-xs sm:bottom-4"
                    >
                        {Array.from({ length: count }).map((_, index) => {
                            const isActive = current === index;
                            return (
                                <button
                                    key={index}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-label={`Go to slide ${index + 1}`}
                                    onClick={() => api?.scrollTo(index)}
                                    className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${isActive
                                            ? "w-6 bg-white"
                                            : "w-1.5 bg-white/55 hover:bg-white/85"
                                        }`}
                                />
                            );
                        })}
                    </div>
                )}
            </Carousel>

            {/* Bottom fade into page background (Amazon-style soft transition) */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/15 to-transparent sm:h-12"
            />
        </section>
    );
}