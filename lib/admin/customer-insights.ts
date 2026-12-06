import "server-only";

import type { CustomerActivityType, Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";

export type ActivityRange = "24h" | "7d" | "30d" | "90d";
export type ActivityFilter = "ALL" | CustomerActivityType;

export type CustomerActivityRow = {
    id: string;
    type: CustomerActivityType;
    userName: string;
    userEmail: string | null;
    guestReference: string | null;
    path: string;
    target: string | null;
    createdAt: string;
};

function rangeStart(range: ActivityRange, now: Date) {
    const hours: Record<ActivityRange, number> = { "24h": 24, "7d": 168, "30d": 720, "90d": 2160 };
    return new Date(now.getTime() - hours[range] * 60 * 60 * 1000);
}

export async function getCustomerInsights(input: {
    range: ActivityRange;
    type: ActivityFilter;
    search: string;
}) {
    const now = new Date();
    const start = rangeStart(input.range, now);
    const search = input.search.trim().slice(0, 100);
    const eventWhere: Prisma.CustomerActivityEventWhereInput = {
        createdAt: { gte: start },
        ...(input.type === "ALL" ? {} : { eventType: input.type }),
    };

    if (search) {
        eventWhere.OR = [
            { path: { contains: search, mode: "insensitive" } },
            { target: { contains: search, mode: "insensitive" } },
            { user: { is: { name: { contains: search, mode: "insensitive" } } } },
            { user: { is: { email: { contains: search, mode: "insensitive" } } } },
        ];
    }

    const [totalLogins, totalPageViews, clickEvents, averageDuration, events, locationGroups] = await Promise.all([
        prisma.customerActivityEvent.count({ where: { createdAt: { gte: start }, eventType: "LOGIN" } }),
        prisma.customerActivityEvent.count({ where: { createdAt: { gte: start }, eventType: "PAGE_VIEW" } }),
        prisma.customerActivityEvent.count({ where: { createdAt: { gte: start }, eventType: "CLICK" } }),
        prisma.customerActivitySession.aggregate({
            where: { startedAt: { gte: start }, durationSeconds: { gt: 0 } },
            _avg: { durationSeconds: true },
        }),
        prisma.customerActivityEvent.findMany({
            where: eventWhere,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 50,
            include: { user: { select: { name: true, email: true } } },
        }),
        prisma.customerActivitySession.groupBy({
            by: ["latitude", "longitude", "locationCity", "locationRegion", "locationCountry", "locationCountryCode"],
            where: { startedAt: { gte: start }, latitude: { not: null }, longitude: { not: null } },
            _count: { _all: true },
        }),
    ]);

    const rows: CustomerActivityRow[] = events.map((event) => ({
        id: event.id,
        type: event.eventType,
        userName: event.user?.name?.trim() || event.user?.email || "Guest visitor",
        userEmail: event.user?.email ?? null,
        guestReference: event.userId ? null : event.sessionId?.slice(0, 8) ?? null,
        path: event.path,
        target: event.target,
        createdAt: event.createdAt.toISOString(),
    }));

    return {
        summary: {
            totalLogins,
            totalPageViews,
            clickEvents,
            averageSessionSeconds: Math.round(averageDuration._avg.durationSeconds ?? 0),
        },
        events: rows,
        locations: locationGroups.map((group) => ({
            latitude: group.latitude!,
            longitude: group.longitude!,
            city: group.locationCity,
            region: group.locationRegion,
            country: group.locationCountry,
            countryCode: group.locationCountryCode,
            sessions: group._count._all,
        })),
        generatedAt: now.toISOString(),
    };
}
