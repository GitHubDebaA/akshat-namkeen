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
                                className="relative h-[110px] w-full basis-full pl-0 sm:h-[150px] md:h-[190px] lg:h-[230px] xl:h-[250px]"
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
                                        <div className="relative z-10 flex h-full w-full max-w-xl flex-col justify-center px-4 py-2 sm:px-8 md:px-12 lg:px-16">
                                            {banner.badge && (
                                                <span className="mb-1 inline-flex w-fit rounded bg-project_primary px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white sm:text-[10px]">
                                                    {banner.badge}
                                                </span>
                                            )}

                                            <h1 className="line-clamp-1 text-sm font-black leading-tight text-white drop-shadow-sm sm:line-clamp-2 sm:text-lg md:text-2xl lg:text-3xl">
                                                {banner.title}
                                            </h1>

                                            {banner.subtitle && (
                                                <p className="mt-0.5 hidden line-clamp-1 text-xs text-white/90 sm:block md:text-sm">
                                                    {banner.subtitle}
                                                </p>
                                            )}

                                            {banner.ctaLabel && (
                                                <span className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-md bg-white px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-obsidian transition-colors group-hover:bg-ivory sm:mt-2.5 sm:px-5 sm:py-2 sm:text-xs">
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