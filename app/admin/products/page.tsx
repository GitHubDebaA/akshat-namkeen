import { Suspense } from "react";
import Products from "@/components/admin/products/listview/productController";
import { ListViewSkeleton } from "@/components/ui/crm/ListviewSkeleton";
export default function ProductsPage() {
    return (
        <Suspense fallback={<ListViewSkeleton kpiCount={3} columnCount={6} rowCount={10} hasAction={true} />}>
            <Products />
        </Suspense>
    );
}
