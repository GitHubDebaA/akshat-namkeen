import "server-only";

import prisma from "@/lib/prisma";
import { requireAdmin } from "./auth";

export type AdminDashboardSummary = {
    customerCount: number;
    activeProductCount: number;
    orderCount: number;
    openOrderCount: number;
    paidOrderRevenue: number;
};

/** Server-side read model for the dashboard; call only from a guarded admin route. */
export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
    await requireAdmin();
    const [customerCount, activeProductCount, orderCount, openOrderCount, paidOrders] = await Promise.all([
        prisma.user.count({ where: { role: "CUSTOMER" } }),
        prisma.product.count({ where: { isActive: true } }),
        prisma.order.count(),
        prisma.order.count({ where: { status: { in: ["PROCESSING", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY"] } } }),
        prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { total: true } }),
    ]);

    return {
        customerCount,
        activeProductCount,
        orderCount,
        openOrderCount,
        paidOrderRevenue: Number(paidOrders._sum.total ?? 0),
    };
}
