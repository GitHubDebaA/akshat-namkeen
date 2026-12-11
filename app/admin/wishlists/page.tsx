import { Suspense } from "react";
import Wishlist from "@/components/admin/wishlists/listview/WishlistController";
import { ListViewSkeleton } from "@/components/ui/crm/ListviewSkeleton";

export default function WishlistsPage() {
    return (
        <Suspense fallback={<ListViewSkeleton kpiCount={3} columnCount={6} rowCount={10} hasAction={false} />}>
            <Wishlist />
        </Suspense>
    );
}
