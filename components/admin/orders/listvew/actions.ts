"use server";

import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/admin";
import { mapOrder } from "@/lib/mappers/order";
import prisma from "@/lib/prisma";
import type { Order, OrderStatus } from "@/types/order";
import { sendOrderStatusUpdateEmail } from "@/lib/mailer/order/orders";

export type AdminOrder = Order & {
    customer: { name: string; email: string };
};

export type OrderSummary = {
    total: number;
    pending: number;
    processing: number;
    cancelledThisMonth: number;
    delivered: number;
};

export type OrderTab =
    | "ALL"
    | "PENDING"
    | "PROCESSING"
    | "CONFIRMED"
    | "PACKED"
    | "SHIPPED"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELLED";

export type DateFilter = "ALL" | "TODAY" | "7D" | "30D";
export type PaymentFilter = "ALL" | "PAID" | "PENDING" | "FAILED" | "REFUNDED";

export type OrdersPayload = {
    orders: AdminOrder[];
    summary: OrderSummary;
    pagination: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    };
};

const statusSchema = z.enum([
    "PROCESSING",
    "CONFIRMED",
    "PACKED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
]);

const updateSchema = z
    .object({
        orderId: z.string().min(1),
        status: statusSchema.optional(),
        paymentStatus: z.enum(["PENDING", "PAID", "FAILED"]).optional(),
        courierName: z.string().trim().max(100).nullable().optional(),
        trackingNumber: z.string().trim().max(150).nullable().optional(),
        estimatedDelivery: z.string().date().nullable().optional(),
    })
    .refine(
        (data) =>
            data.status ||
            data.paymentStatus ||
            data.courierName !== undefined ||
            data.trackingNumber !== undefined ||
            data.estimatedDelivery !== undefined
    );

const transitions: Record<OrderStatus, OrderStatus[]> = {
    PROCESSING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PACKED", "CANCELLED"],
    PACKED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
    OUT_FOR_DELIVERY: ["SHIPPED", "DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};

function indiaStartOfDay(now: Date) {
    const indiaTime = new Date(now.getTime() + 330 * 60 * 1000);
    return new Date(
        Date.UTC(
            indiaTime.getUTCFullYear(),
            indiaTime.getUTCMonth(),
            indiaTime.getUTCDate()
        ) -
        330 * 60 * 1000
    );
}

function indiaStartOfMonth(now: Date) {
    const indiaTime = new Date(now.getTime() + 330 * 60 * 1000);
    return new Date(
        Date.UTC(indiaTime.getUTCFullYear(), indiaTime.getUTCMonth(), 1) -
        330 * 60 * 1000
    );
}

export async function loadOrders(params?: {
    page?: number;
    search?: string;
    tab?: OrderTab;
    date?: DateFilter;
    payment?: PaymentFilter;
}): Promise<OrdersPayload> {
    if (!(await getAdminSession())) {
        throw new Error("Unauthorized");
    }

    const page = Math.max(1, params?.page ?? 1);
    const search = params?.search?.trim() ?? "";
    const tab = params?.tab ?? "ALL";
    const date = params?.date ?? "ALL";
    const payment = params?.payment ?? "ALL";

    if (search.length > 100) {
        throw new Error("Search query is too long.");
    }

    const now = new Date();
    const monthStart = indiaStartOfMonth(now);
    const dateStart =
        date === "TODAY"
            ? indiaStartOfDay(now)
            : date === "7D"
                ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
                : date === "30D"
                    ? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
                    : null;

    const conditions: Prisma.OrderWhereInput[] = [];
    if (dateStart) conditions.push({ createdAt: { gte: dateStart } });
    if (payment !== "ALL") conditions.push({ paymentStatus: payment });

    if (tab === "PENDING") {
        conditions.push({ status: { in: ["PROCESSING", "CONFIRMED"] } });
    } else if (tab !== "ALL") {
        conditions.push({ status: tab });
    }

    if (search) {
        conditions.push({
            OR: [
                { orderNumber: { contains: search, mode: "insensitive" } },
                { user: { is: { name: { contains: search, mode: "insensitive" } } } },
                { user: { is: { email: { contains: search, mode: "insensitive" } } } },
                {
                    items: {
                        some: {
                            OR: [
                                { productName: { contains: search, mode: "insensitive" } },
                                { variantName: { contains: search, mode: "insensitive" } },
                            ],
                        },
                    },
                },
            ],
        });
    }

    const where: Prisma.OrderWhereInput = conditions.length
        ? { AND: conditions }
        : {};
    const pageSize = 25;

    const [
        orders,
        total,
        pending,
        processing,
        cancelledThisMonth,
        delivered,
        filteredCount,
    ] = await Promise.all([
        prisma.order.findMany({
            where,
            include: {
                address: true,
                items: true,
                statusHistory: { orderBy: { createdAt: "asc" } },
                user: { select: { name: true, email: true } },
            },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
        }),
        prisma.order.count(),
        prisma.order.count({
            where: { status: { in: ["PROCESSING", "CONFIRMED"] } },
        }),
        prisma.order.count({
            where: { status: { in: ["PACKED", "SHIPPED", "OUT_FOR_DELIVERY"] } },
        }),
        prisma.order.count({
            where: { status: "CANCELLED", createdAt: { gte: monthStart } },
        }),
        prisma.order.count({ where: { status: "DELIVERED" } }),
        prisma.order.count({ where }),
    ]);

    return {
        orders: orders.map((order) => ({
            ...mapOrder(order),
            customer: {
                name: order.user.name?.trim() || order.address.fullName,
                email: order.user.email,
            },
        })),
        summary: { total, pending, processing, cancelledThisMonth, delivered },
        pagination: {
            page,
            pageSize,
            total: filteredCount,
            totalPages: Math.max(1, Math.ceil(filteredCount / pageSize)),
        },
    };
}

export async function updateOrderAction(input: z.infer<typeof updateSchema>) {
    if (!(await getAdminSession())) {
        throw new Error("Unauthorized");
    }

    const parsed = updateSchema.safeParse(input);
    if (!parsed.success) {
        throw new Error("Check the order update details.");
    }

    const {
        orderId,
        status,
        paymentStatus,
        courierName,
        trackingNumber,
        estimatedDelivery,
    } = parsed.data;

    const current = await prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true },
    });

    if (!current) {
        throw new Error("Order not found.");
    }

    if (status && status !== current.status && !transitions[current.status].includes(status)) {
        throw new Error(`An order cannot move from ${current.status} to ${status}.`);
    }

    const statusChanged = Boolean(status && status !== current.status);

    const updatedOrder = await prisma.$transaction(async (transaction) => {
        const order = await transaction.order.update({
            where: { id: orderId },
            data: {
                ...(status ? { status } : {}),
                ...(paymentStatus ? { paymentStatus } : {}),
                ...(courierName !== undefined ? { courierName: courierName || null } : {}),
                ...(trackingNumber !== undefined ? { trackingNumber: trackingNumber || null } : {}),
                ...(estimatedDelivery !== undefined ? { estimatedDelivery: estimatedDelivery ? new Date(`${estimatedDelivery}T00:00:00.000Z`) : null, } : {}),
            },
            include: {
                address: true,
                items: true,
                statusHistory: { orderBy: { createdAt: "asc" } },
                user: { select: { name: true, email: true } },
            },
        });

        if (statusChanged && status) {
            await transaction.orderEvent.create({
                data: {
                    orderId,
                    status,
                    description: `Order status updated to ${status.toLowerCase().replaceAll("_", " ")}.`,
                },
            });
        }
        return order;
    });

    if (statusChanged && status) {
        await sendOrderStatusUpdateEmail(
            {
                ...mapOrder(updatedOrder),
                customer: {
                    name: updatedOrder.user.name?.trim() || updatedOrder.address.fullName,
                    email: updatedOrder.user.email,
                },
            },
            status
        );
    }

    return { success: true };
}