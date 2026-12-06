"use client";

import { useState } from "react";
import { User } from "lucide-react";

type AdminUserAvatarProps = {
    name: string;
    image?: string | null;
    size?: "small" | "large";
};

function safeImageSource(image?: string | null) {
    if (!image) return null;
    if (image.startsWith("/") && !image.startsWith("//")) return image;
    try {
        return new URL(image).protocol === "https:" ? image : null;
    } catch {
        return null;
    }
}

export default function AdminUserAvatar({ name, image, size = "small" }: AdminUserAvatarProps) {
    const [failed, setFailed] = useState(false);
    const source = safeImageSource(image);
    const large = size === "large";

    return (
        <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border ${large ? "h-10 w-10 border-slate-700 bg-slate-800 text-slate-300" : "h-8 w-8 border-slate-200 bg-slate-100 text-slate-500"}`}>
            <User aria-hidden="true" className={large ? "h-5 w-5" : "h-4 w-4"} strokeWidth={1.8} />
            {source && !failed && (
                <img
                    src={source}
                    alt={name}
                    onError={() => setFailed(true)}
                    className="absolute inset-0 h-full w-full rounded-full object-cover"
                />
            )}
        </span>
    );
}
