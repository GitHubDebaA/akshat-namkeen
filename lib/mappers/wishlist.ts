import type {
    PrismaWishlistItemWithProduct,
    PrismaWishlistWithItems,
    PrismaAdminWishlistItem,
    WishlistItemWithProduct,
    WishlistWithItems,
    AdminWishlistItemWithProduct,
} from "@/types/wishlist";

// ============================================================
// Wishlist Item (Storefront)
// ============================================================

export function mapWishlistItemWithProduct(
    item: PrismaWishlistItemWithProduct
): WishlistItemWithProduct {
    return {
        ...item,
        variant: {
            ...item.variant,
            mrp: Number(item.variant.mrp),
            sellingPrice: Number(item.variant.sellingPrice),
        },
    };
}

// ============================================================
// Wishlist (Storefront)
// ============================================================

export function mapWishlistWithItems(
    wishlist: PrismaWishlistWithItems | null
): WishlistWithItems | null {
    if (!wishlist) {
        return null;
    }

    return {
        ...wishlist,
        items: wishlist.items.map(mapWishlistItemWithProduct),
    };
}

// ============================================================
// Wishlist Item (Admin CRM View with Customer Details)
// ============================================================

export function mapAdminWishlistItem(
    item: PrismaAdminWishlistItem
): AdminWishlistItemWithProduct {
    return {
        ...item,
        variant: {
            ...item.variant,
            mrp: Number(item.variant.mrp),
            sellingPrice: Number(item.variant.sellingPrice),
        },
    };
}