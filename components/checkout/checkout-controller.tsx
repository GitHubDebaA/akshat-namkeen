import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import Checkout from "./checkout-client";
import type { SavedAddress } from "./order-summary-client";

export default async function CheckoutController() {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const isLoggedIn = Boolean(userId);

    let initialAddresses: SavedAddress[] = [];
    if (userId) {
        initialAddresses = await prisma.address.findMany({
            where: { userId },
            orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
            select: {
                id: true,
                fullName: true,
                mobile: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                postalCode: true,
                country: true,
                addressType: true,
                isDefault: true,
            },
        });
    }

    return (
        <Checkout
            isLoggedIn={isLoggedIn}
            initialAddresses={initialAddresses}
        />
    );
}