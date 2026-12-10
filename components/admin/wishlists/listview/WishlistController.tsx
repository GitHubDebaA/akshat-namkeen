import { getAllWishlistItems } from "@/lib/data/wishlist";
import { mapAdminWishlistItem } from "@/lib/mappers/wishlist";
import WishlistHelper from "./WishlistHelper";

export default async function WishlistController() {
    const rawItems = await getAllWishlistItems();
    const items = rawItems.map(mapAdminWishlistItem);

    return <WishlistHelper initialItems={items} />;
}