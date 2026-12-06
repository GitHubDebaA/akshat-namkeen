import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

type EventPayload = {
    sessionId?: unknown;
    eventType?: unknown;
    path?: unknown;
    target?: unknown;
};

const sessionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rateBuckets = new Map<string, { startedAt: number; count: number }>();

function sameOrigin(request: NextRequest) {
    const origin = request.headers.get("origin");
    if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
    try {
        return new URL(origin).origin === request.nextUrl.origin;
    } catch {
        return false;
    }
}

function normalizePath(value: unknown) {
    if (typeof value !== "string" || value.length > 300 || !value.startsWith("/") || value.startsWith("//")) return null;
    try {
        const path = new URL(value, "https://activity.invalid").pathname;
        return path.startsWith("/admin") ? null : path.slice(0, 200);
    } catch {
        return null;
    }
}

function rateLimited(sessionId: string) {
    const now = Date.now();
    const current = rateBuckets.get(sessionId);
    if (!current || now - current.startedAt > 60_000) {
        rateBuckets.set(sessionId, { startedAt: now, count: 1 });
        if (rateBuckets.size > 5000) {
            for (const [key, bucket] of rateBuckets) {
                if (now - bucket.startedAt > 60_000) rateBuckets.delete(key);
            }
            for (const key of rateBuckets.keys()) {
                if (rateBuckets.size <= 4000) break;
                rateBuckets.delete(key);
            }
        }
        return false;
    }
    current.count += 1;
    return current.count > 180;
}

function noContent() {
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

function getApproximateLocation(request: NextRequest) {
    // Only trust Vercel's platform-injected location headers in deployed environments.
    if (process.env.VERCEL !== "1") return null;
    const city = request.headers.get("x-vercel-ip-city");
    const region = request.headers.get("x-vercel-ip-country-region");
    const countryCode = request.headers.get("x-vercel-ip-country");
    const latitude = Number(request.headers.get("x-vercel-ip-latitude"));
    const longitude = Number(request.headers.get("x-vercel-ip-longitude"));
    const validCoordinates = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
        && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
    const decode = (value: string | null, max: number) => {
        if (!value) return null;
        try {
            return decodeURIComponent(value.replaceAll("+", " ")).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) || null;
        } catch {
            return value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) || null;
        }
    };
    const normalizedCountryCode = decode(countryCode, 2)?.toUpperCase() ?? null;
    const country = normalizedCountryCode
        ? new Intl.DisplayNames(["en"], { type: "region" }).of(normalizedCountryCode) ?? normalizedCountryCode
        : null;
    return {
        locationCity: decode(city, 100),
        locationRegion: decode(region, 100),
        locationCountry: decode(country, 100),
        locationCountryCode: normalizedCountryCode,
        latitude: validCoordinates ? Math.round(latitude * 10) / 10 : null,
        longitude: validCoordinates ? Math.round(longitude * 10) / 10 : null,
    };
}

async function readLimitedBody(request: NextRequest, maxBytes: number) {
    const reader = request.body?.getReader();
    if (!reader) return "";
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
            await reader.cancel();
            return null;
        }
        chunks.push(value);
    }
    const body = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
        body.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return new TextDecoder().decode(body);
}

export async function POST(request: NextRequest) {
    if (!sameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
        return NextResponse.json({ message: "Unsupported content type." }, { status: 415 });
    }
    const declaredSize = Number(request.headers.get("content-length") || 0);
    if (declaredSize > 4096) return NextResponse.json({ message: "Payload too large." }, { status: 413 });

    let payload: EventPayload;
    try {
        const body = await readLimitedBody(request, 4096);
        if (body === null) return NextResponse.json({ message: "Payload too large." }, { status: 413 });
        const parsed: unknown = JSON.parse(body);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return NextResponse.json({ message: "Invalid payload." }, { status: 400 });
        }
        payload = parsed as EventPayload;
    } catch {
        return NextResponse.json({ message: "Invalid payload." }, { status: 400 });
    }

    if (typeof payload.sessionId !== "string" || !sessionIdPattern.test(payload.sessionId)) {
        return NextResponse.json({ message: "Invalid activity session." }, { status: 400 });
    }
    if (!["PAGE_VIEW", "CLICK", "SESSION_END"].includes(String(payload.eventType))) {
        return NextResponse.json({ message: "Invalid activity type." }, { status: 400 });
    }

    const authSession = await getServerSession(authOptions);
    if (authSession?.user?.role === "ADMIN") return noContent();
    const userId = authSession?.user?.id ?? null;
    const sessionId = payload.sessionId;
    const eventType = payload.eventType as "PAGE_VIEW" | "CLICK" | "SESSION_END";
    const approximateLocation = getApproximateLocation(request);

    if (eventType !== "SESSION_END" && rateLimited(sessionId)) {
        return NextResponse.json({ message: "Too many activity events." }, { status: 429 });
    }

    try {
        const existing = await prisma.customerActivitySession.findUnique({
            where: { id: sessionId },
            select: { userId: true, startedAt: true },
        });
        if (existing?.userId && existing.userId !== userId) return noContent();

        const now = new Date();
        if (eventType === "SESSION_END") {
            if (existing) {
                await prisma.customerActivitySession.update({
                    where: { id: sessionId },
                    data: {
                        endedAt: now,
                        durationSeconds: Math.max(0, Math.floor((now.getTime() - existing.startedAt.getTime()) / 1000)),
                    },
                });
            }
            return noContent();
        }

        const path = normalizePath(payload.path);
        if (!path) return NextResponse.json({ message: "Invalid activity path." }, { status: 400 });
        const target = typeof payload.target === "string"
            ? payload.target.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 100) || null
            : null;

        await prisma.$transaction(async (tx) => {
            const current = await tx.customerActivitySession.findUnique({
                where: { id: sessionId },
                select: { userId: true, startedAt: true },
            });
            if (current?.userId && current.userId !== userId) return;
            const ownerId = current?.userId ?? userId;
            const startedAt = current?.startedAt ?? now;
            const durationSeconds = Math.max(0, Math.floor((now.getTime() - startedAt.getTime()) / 1000));

            await tx.customerActivitySession.upsert({
                where: { id: sessionId },
                create: { id: sessionId, userId: ownerId, startedAt: now, lastActivityAt: now, ...(approximateLocation ?? {}) },
                update: {
                    userId: ownerId,
                    lastActivityAt: now,
                    endedAt: null,
                    durationSeconds,
                    ...(approximateLocation ? {
                        locationCity: approximateLocation.locationCity ?? undefined,
                        locationRegion: approximateLocation.locationRegion ?? undefined,
                        locationCountry: approximateLocation.locationCountry ?? undefined,
                        locationCountryCode: approximateLocation.locationCountryCode ?? undefined,
                        latitude: approximateLocation.latitude ?? undefined,
                        longitude: approximateLocation.longitude ?? undefined,
                    } : {}),
                },
            });
            await tx.customerActivityEvent.create({
                data: { eventType, userId: ownerId, sessionId, path, target },
            });
        });
        return noContent();
    } catch {
        return NextResponse.json({ message: "Unable to record activity." }, { status: 500 });
    }
}
