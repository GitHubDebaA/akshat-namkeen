import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/admin";
import { mapOrder } from "@/lib/mappers/order";
import prisma from "@/lib/prisma";

const statusSchema = z.enum(["PROCESSING", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]);
const updateSchema = z.object({
    orderId: z.string().min(1),
    status: statusSchema.optional(),
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED"]).optional(),
    courierName: z.string().trim().max(100).nullable().optional(),
    trackingNumber: z.string().trim().max(150).nullable().optional(),
    estimatedDelivery: z.string().date().nullable().optional(),
}).refine((data) => data.status || data.paymentStatus || data.courierName !== undefined || data.trackingNumber !== undefined || data.estimatedDelivery !== undefined);

const transitions: Record<z.infer<typeof statusSchema>, z.infer<typeof statusSchema>[]> = {
    PROCESSING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PACKED", "CANCELLED"],
    PACKED: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
    OUT_FOR_DELIVERY: ["SHIPPED", "DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};

async function requireAdmin() {
    return getAdminSession();
}

const tabs = new Set(["ALL", "PENDING", "PROCESSING", "DELIVERED", "CANCELLED"]);
const dateFilters = new Set(["ALL", "TODAY", "7D", "30D"]);
const paymentFilters = new Set(["ALL", "PAID", "PENDING", "FAILED", "REFUNDED"]);

function indiaStartOfDay(now: Date) {
    const indiaTime = new Date(now.getTime() + 330 * 60 * 1000);
    return new Date(Date.UTC(indiaTime.getUTCFullYear(), indiaTime.getUTCMonth(), indiaTime.getUTCDate()) - 330 * 60 * 1000);
}

function indiaStartOfMonth(now: Date) {
    const indiaTime = new Date(now.getTime() + 330 * 60 * 1000);
    return new Date(Date.UTC(indiaTime.getUTCFullYear(), indiaTime.getUTCMonth(), 1) - 330 * 60 * 1000);
}

export async function GET(request: Request) {
    if (!(await requireAdmin())) return Response.json({ message: "Not found" }, { status: 404 });
    try {
        const params = new URL(request.url).searchParams;
        const rawPage = params.get("page");
        const page = rawPage ? Number(rawPage) : 1;
        const search = params.get("search")?.trim() ?? "";
        const tab = params.get("tab") ?? "ALL";
        const date = params.get("date") ?? "ALL";
        const payment = params.get("payment") ?? "ALL";
        if ((rawPage && (!/^\d{1,7}$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1))
            || search.length > 100 || !tabs.has(tab) || !dateFilters.has(date) || !paymentFilters.has(payment)) {
            return Response.json({ message: "Invalid order filters." }, { status: 400 });
        }

        const monthStart = indiaStartOfMonth(new Date());
        const dateStart = date === "TODAY" ? indiaStartOfDay(new Date())
            : date === "7D" ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                : date === "30D" ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) : null;
        const conditions: Prisma.OrderWhereInput[] = [];
        if (dateStart) conditions.push({ createdAt: { gte: dateStart } });
        if (payment !== "ALL") conditions.push({ paymentStatus: payment as "PAID" | "PENDING" | "FAILED" | "REFUNDED" });
        if (tab === "PENDING") conditions.push({ status: { in: ["PROCESSING", "CONFIRMED"] } });
        else if (tab === "PROCESSING") conditions.push({ status: { in: ["PACKED", "SHIPPED", "OUT_FOR_DELIVERY"] } });
        else if (tab === "DELIVERED" || tab === "CANCELLED") conditions.push({ status: tab });
        if (search) conditions.push({
            OR: [
                { orderNumber: { contains: search, mode: "insensitive" } },
                { user: { is: { name: { contains: search, mode: "insensitive" } } } },
                { user: { is: { email: { contains: search, mode: "insensitive" } } } },
                { items: { some: { OR: [
                    { productName: { contains: search, mode: "insensitive" } },
                    { variantName: { contains: search, mode: "insensitive" } },
                ] } } },
            ],
        });
        const where: Prisma.OrderWhereInput = conditions.length ? { AND: conditions } : {};
        const pageSize = rawPage ? 25 : 200;
        const [orders, total, pending, processing, cancelledThisMonth, delivered, filteredCount] = await Promise.all([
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
            prisma.order.count({ where: { status: { in: ["PROCESSING", "CONFIRMED"] } } }),
            prisma.order.count({ where: { status: { in: ["PACKED", "SHIPPED", "OUT_FOR_DELIVERY"] } } }),
            prisma.order.count({ where: { status: "CANCELLED", createdAt: { gte: monthStart } } }),
            prisma.order.count({ where: { status: "DELIVERED" } }),
            prisma.order.count({ where }),
        ]);
        return Response.json({
            orders: orders.map((order) => ({
                ...mapOrder(order),
                customer: { name: order.user.name?.trim() || order.address.fullName, email: order.user.email },
            })),
            summary: { total, pending, processing, cancelledThisMonth, delivered },
            pagination: { page, pageSize, total: filteredCount, totalPages: Math.max(1, Math.ceil(filteredCount / pageSize)) },
        }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    } catch (error) {
        console.error("Admin order list failed", error);
        return Response.json({ message: "Unable to load orders." }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    if (!(await requireAdmin())) return Response.json({ message: "Not found" }, { status: 404 });
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ message: "Invalid order update." }, { status: 400 });
    }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return Response.json({ message: "Check the order update details." }, { status: 400 });

    const { orderId, status, paymentStatus, courierName, trackingNumber, estimatedDelivery } = parsed.data;
    try {
        const current = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
        if (!current) return Response.json({ message: "Order not found." }, { status: 404 });
        if (status && status !== current.status && !transitions[current.status].includes(status)) {
            return Response.json({ message: `An order cannot move from ${current.status} to ${status}.` }, { status: 409 });
        }

        await prisma.$transaction(async (transaction) => {
            await transaction.order.update({
                where: { id: orderId },
                data: {
                    ...(status ? { status } : {}),
                    ...(paymentStatus ? { paymentStatus } : {}),
                    ...(courierName !== undefined ? { courierName: courierName || null } : {}),
                    ...(trackingNumber !== undefined ? { trackingNumber: trackingNumber || null } : {}),
                    ...(estimatedDelivery !== undefined ? { estimatedDelivery: estimatedDelivery ? new Date(`${estimatedDelivery}T00:00:00.000Z`) : null } : {}),
                },
            });
            if (status && status !== current.status) {
                await transaction.orderEvent.create({
                    data: { orderId, status, description: `Order status updated to ${status.toLowerCase().replaceAll("_", " ")}.` },
                });
            }
        });
        return Response.json({ success: true });
    } catch (error) {
        console.error("Order update failed", error);
        return Response.json({ message: "Unable to update the order." }, { status: 500 });
    }
}
