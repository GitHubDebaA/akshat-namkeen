"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoProps = {
    className?: string;
    src?: string;
    alt?: string;
};

export default function Logo({
    className,
    src = "/logo.png", // place your logo file in /public/logo.png
    alt = "Akshat Namkeen",
}: LogoProps) {
    const [imageError, setImageError] = useState(false);

    return (
        <Link
            href="/"
            className={cn(
                "group inline-flex shrink-0 items-center gap-2 whitespace-nowrap",
                className
            )}
            aria-label={alt}
        >
            {src && !imageError ? (
                <Image
                    src={src}
                    alt={alt}
                    width={160}
                    height={40}
                    priority
                    onError={() => setImageError(true)}
                    className="h-9 w-auto object-contain sm:h-10"
                />
            ) : (
                <span className="text-lg font-black uppercase tracking-wider text-obsidian transition-colors group-hover:text-project_primary sm:text-xl">
                    Akshat
                    <span className="text-project_primary transition-colors group-hover:text-obsidian">
                        {" "}Namkeen
                    </span>
                </span>
            )}
        </Link>
    );
}