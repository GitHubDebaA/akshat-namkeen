"use server";

import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { mapOrder } from "@/lib/mappers/order";
import { sendNewOrderEmails } from "@/lib/mailer/order/orders";
import { authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";

const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_CHARGE = 40;

export type VariantPricing = {
    id: string;
    mrp: number;
    sellingPrice: number;
};

const placeOrderSchema = z.object({
    addressId: z.string().min(1),
    items: z.array(
        z.object({
            variantId: z.string().min(1),
            quantity: z.number().int().min(1).max(99),
        })
    ).min(1, "Your bag is empty."),
});

export async function placeOrderAction(
    input: z.infer<typeof placeOrderSchema>
) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        throw new Error("Please sign in to place an order.");
    }

    const parsed = placeOrderSchema.safeParse(input);
    if (!parsed.success) {
        throw new Error("Invalid order details.");
    }

    const { addressId, items } = parsed.data;
    const userId = session.user.id;

    // Verify the address belongs to this user
    const address = await prisma.address.findFirst({
        where: { id: addressId, userId },
    });
    if (!address) {
        throw new Error("Selected delivery address was not found.");
    }

    // Load authoritative variant prices from the database
    const variantIds = items.map((item) => item.variantId);
    const variants = await prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: true },
    });

    const variantMap = new Map(variants.map((v) => [v.id, v]));

    let subtotal = 0;
    const orderItemsData = items.map((item) => {
        const variant = variantMap.get(item.variantId);
        if (!variant) {
            throw new Error("One or more items in your bag are no longer available.");
        }

        const unitPrice = Number(variant.sellingPrice);
        const totalPrice = unitPrice * item.quantity;
        subtotal += totalPrice;

        return {
            productId: variant.productId,
            variantId: variant.id,
            productName: variant.product.name,
            variantName: variant.name,
            image: variant.displayURL ?? "",
            quantity: item.quantity,
            unitPrice: new Prisma.Decimal(unitPrice.toFixed(2)),
            totalPrice: new Prisma.Decimal(totalPrice.toFixed(2)),
        };
    });

    const shippingCost = subtotal > FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
    const grandTotal = subtotal + shippingCost;
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}${Math.floor(
        10 + Math.random() * 90
    )}`;

    const createdOrder = await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
            data: {
                orderNumber,
                userId,
                addressId: address.id,
                status: "PROCESSING",
                paymentMethod: "COD",
                paymentStatus: "PENDING",
                shippingCharge: new Prisma.Decimal(shippingCost.toFixed(2)),
                subtotal: new Prisma.Decimal(subtotal.toFixed(2)),
                total: new Prisma.Decimal(grandTotal.toFixed(2)),
                items: {
                    create: orderItemsData,
                },
                statusHistory: {
                    create: {
                        status: "PROCESSING",
                        description: "Order placed (Cash on Delivery).",
                    },
                },
            },
            include: {
                address: true,
                items: true,
                statusHistory: { orderBy: { createdAt: "asc" } },
                user: { select: { name: true, email: true } },
            },
        });

        return order;
    });

    // Send customer confirmation + admin alert after DB commit
    await sendNewOrderEmails({
        ...mapOrder(createdOrder),
        customer: {
            name: createdOrder.user.name?.trim() || createdOrder.address.fullName,
            email: createdOrder.user.email,
        },
    });

    return {
        id: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
    };
}

export async function getCartVariantPricingAction(
    variantIds: string[]
): Promise<Record<string, VariantPricing>> {
    const uniqueIds = Array.from(new Set(variantIds.filter(Boolean)));
    if (uniqueIds.length === 0) return {};

    const variants = await prisma.productVariant.findMany({
        where: { id: { in: uniqueIds } },
        select: {
            id: true,
            mrp: true,
            sellingPrice: true, // or `price: true` if that's your column name
        },
    });

    const pricingMap: Record<string, VariantPricing> = {};
    for (const variant of variants) {
        pricingMap[variant.id] = {
            id: variant.id,
            mrp: Number(variant.mrp ?? 0),
            sellingPrice: Number(variant.sellingPrice ?? 0),
        };
    }

    return pricingMap;
}