import { Prisma } from "@prisma/client";

// ============================================================
// Prisma Payload Types
// ============================================================

export type PrismaWishlistItemWithProduct = Prisma.WishlistItemGetPayload<{
    include: {
        variant: {
            include: {
                product: true;
            };
        };
    };
}>;

export type PrismaWishlistWithItems = Prisma.WishlistGetPayload<{
    include: {
        items: {
            include: {
                variant: {
                    include: {
                        product: true;
                    };
                };
            };
        };
    };
}>;

export type PrismaAdminWishlistItem = Prisma.WishlistItemGetPayload<{
    include: {
        wishlist: {
            include: {
                user: true;
            };
        };
        variant: {
            include: {
                product: true;
            };
        };
    };
}>;

// ============================================================
// Mapped Application Types (Decimal -> number)
// ============================================================

export type WishlistItemWithProduct = Omit<
    PrismaWishlistItemWithProduct,
    "variant"
> & {
    variant: Omit<
        PrismaWishlistItemWithProduct["variant"],
        "mrp" | "sellingPrice"
    > & {
        mrp: number;
        sellingPrice: number;
    };
};

export type WishlistWithItems = Omit<PrismaWishlistWithItems, "items"> & {
    items: WishlistItemWithProduct[];
};

export type AdminWishlistItemWithProduct = Omit<
    PrismaAdminWishlistItem,
    "variant"
> & {
    variant: Omit<
        PrismaAdminWishlistItem["variant"],
        "mrp" | "sellingPrice"
    > & {
        mrp: number;
        sellingPrice: number;
    };
};