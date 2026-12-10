import "server-only";

import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";

export type CustomerReportRange = "all" | "30d" | "90d" | "365d";
export type CustomerPhoneFilter = "ALL" | "HAS_PHONE" | "MISSING_PHONE";

function getStartDate(range: CustomerReportRange, now: Date) {
    const days: Partial<Record<CustomerReportRange, number>> = { "30d": 30, "90d": 90, "365d": 365 };
    const count = days[range];
    return count ? new Date(now.getTime() - count * 24 * 60 * 60 * 1000) : null;
}

function toFiniteAmount(value: unknown) {
    const amount = typeof value === "number" ? value : Number(value ?? 0);
    if (!Number.isFinite(amount)) return 0;
    return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function phoneCondition(filter: CustomerPhoneFilter): Prisma.UserWhereInput {
    if (filter === "HAS_PHONE") {
        return { AND: [{ OR: [{ mobile: { not: "" } }, { addresses: { some: { mobile: { not: "" } } } }] }] };
    }
    if (filter === "MISSING_PHONE") {
        return {
            AND: [
                { OR: [{ mobile: null }, { mobile: "" }] },
                { addresses: { none: { mobile: { not: "" } } } },
            ],
        };
    }
    return {};
}

export async function getCustomerReport(input: {
    range: CustomerReportRange;
    phone: CustomerPhoneFilter;
    search: string;
    page: number;
}) {
    const now = new Date();
    const startDate = getStartDate(input.range, now);
    const search = input.search.trim().slice(0, 100);
    const baseWhere: Prisma.UserWhereInput = {
        ...(startDate ? { createdAt: { gte: startDate } } : {}),
    };
    const where: Prisma.UserWhereInput = {
        ...baseWhere,
        ...phoneCondition(input.phone),
        ...(search ? {
            OR: [
                { id: { contains: search, mode: "insensitive" } },
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { mobile: { contains: search, mode: "insensitive" } },
                { addresses: { some: { mobile: { contains: search, mode: "insensitive" } } } },
            ],
        } : {}),
    };
    const pageSize = 25;
    const skip = (input.page - 1) * pageSize;

    const [totalCustomers, withPhone, customersMatching, customers] = await Promise.all([
        prisma.user.count({ where: baseWhere }),
        prisma.user.count({ where: { ...baseWhere, ...phoneCondition("HAS_PHONE") } }),
        prisma.user.count({ where }),
        prisma.user.findMany({
            where,
            orderBy: [{ createdAt: "desc" }, { id: "asc" }],
            skip,
            take: pageSize,
            select: {
                id: true,
                name: true,
                email: true,
                mobile: true,
                createdAt: true,
                addresses: {
                    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
                    take: 1,
                    select: { mobile: true, city: true, state: true },
                },
            },
        }),
    ]);

    const orderGroups = customers.length ? await prisma.order.groupBy({
        by: ["userId"],
        where: {
            userId: { in: customers.map((customer) => customer.id) },
            status: { not: "CANCELLED" },
            paymentStatus: { not: "REFUNDED" },
        },
        _count: { _all: true },
        _sum: { total: true },
        _avg: { total: true },
        _max: { createdAt: true },
    }) : [];
    const ordersByCustomer = new Map(orderGroups.map((group) => [group.userId, {
        totalOrders: group._count._all,
        lifetimeValue: toFiniteAmount(group._sum.total),
        averageOrderValue: toFiniteAmount(group._avg.total),
        lastOrderAt: group._max.createdAt?.toISOString() ?? null,
    }]));

    return {
        summary: { totalCustomers, withPhone, missingPhone: Math.max(0, totalCustomers - withPhone) },
        customers: customers.map((customer) => {
            const profilePhone = customer.mobile?.trim() || null;
            const addressPhone = customer.addresses[0]?.mobile.trim() || null;
            return {
                id: customer.id,
                name: customer.name?.trim() || "Unnamed customer",
                email: customer.email,
                mobile: profilePhone || addressPhone,
                mobileSource: profilePhone ? "PROFILE" as const : addressPhone ? "ADDRESS" as const : null,
                city: customer.addresses[0]?.city ?? null,
                state: customer.addresses[0]?.state ?? null,
                createdAt: customer.createdAt.toISOString(),
                ...(ordersByCustomer.get(customer.id) ?? {
                    totalOrders: 0,
                    lifetimeValue: 0,
                    averageOrderValue: 0,
                    lastOrderAt: null,
                }),
            };
        }),
        pagination: {
            page: input.page,
            pageSize,
            total: customersMatching,
            totalPages: Math.max(1, Math.ceil(customersMatching / pageSize)),
        },
        generatedAt: now.toISOString(),
    };
}

export type CustomerReport = Awaited<ReturnType<typeof getCustomerReport>>;
