"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";

type ActivityKind = "PAGE_VIEW" | "CLICK" | "SESSION_END";
const SESSION_PREFIX = "akshat-customer-activity";

function getActivitySessionId(owner: string) {
    const key = `${SESSION_PREFIX}:${owner}`;
    try {
        const existing = window.sessionStorage.getItem(key);
        if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    } catch {
        // Keep tracking functional when browser storage is disabled.
    }
    const created = window.crypto.randomUUID();
    try {
        window.sessionStorage.setItem(key, created);
    } catch {
        // The session can still be recorded for this page view.
    }
    return created;
}

export default function CustomerActivityTracker() {
    const pathname = usePathname();
    const { data: session, status } = useSession();

    useEffect(() => {
        if (status === "loading" || pathname.startsWith("/admin") || session?.user?.role === "ADMIN") return;

        const owner = session?.user?.id || "guest";
        const sessionId = getActivitySessionId(owner);
        const send = (eventType: ActivityKind, target?: string, keepalive = false) => {
            const payload = JSON.stringify({ sessionId, eventType, path: pathname, target });
            if (eventType === "SESSION_END" && navigator.sendBeacon) {
                navigator.sendBeacon("/api/analytics/events", new Blob([payload], { type: "application/json" }));
                return;
            }
            void fetch("/api/analytics/events", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: payload,
                keepalive,
                credentials: "same-origin",
            }).catch(() => undefined);
        };

        const pageViewKey = `${SESSION_PREFIX}:last-page:${sessionId}:${pathname}`;
        let shouldRecordPageView = true;
        try {
            const previousView = Number(window.sessionStorage.getItem(pageViewKey) || 0);
            shouldRecordPageView = Date.now() - previousView > 1500;
            if (shouldRecordPageView) window.sessionStorage.setItem(pageViewKey, String(Date.now()));
        } catch {
            // Continue with the page view when browser storage is unavailable.
        }
        if (shouldRecordPageView) send("PAGE_VIEW");
        const trackClick = (event: MouseEvent) => {
            const origin = event.target;
            if (!(origin instanceof Element)) return;
            const control = origin.closest("a,button,[role='button']");
            if (!control || control.closest("[data-analytics-ignore]")) return;
            const explicitTarget = control.getAttribute("data-analytics")
                || control.getAttribute("aria-label")
                || control.getAttribute("title")
                || control.tagName.toLowerCase();
            send("CLICK", explicitTarget.slice(0, 100), true);
        };
        const endSession = () => send("SESSION_END", undefined, true);

        document.addEventListener("click", trackClick, { passive: true });
        window.addEventListener("pagehide", endSession);
        return () => {
            document.removeEventListener("click", trackClick);
            window.removeEventListener("pagehide", endSession);
        };
    }, [pathname, session?.user?.id, session?.user?.role, status]);

    return null;
}
