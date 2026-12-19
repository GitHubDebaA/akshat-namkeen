import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import OrderSummaryClient, { type SavedAddress } from "./order-summary-client";

export default async function OrderSummaryController() {
    const session = await getServerSession(authOptions);
    const isLoggedIn = Boolean(session?.user?.id);

    let initialAddresses: SavedAddress[] = [];
    if (session?.user?.id) {
        initialAddresses = await prisma.address.findMany({
            where: { userId: session.user.id },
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
        <OrderSummaryClient
            isLoggedIn={isLoggedIn}
            initialAddresses={initialAddresses}
        />
    );
}