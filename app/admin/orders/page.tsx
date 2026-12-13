import { Suspense } from "react";
import OrderListview from "@/components/admin/orders/listvew/ordersController";
import { ListViewSkeleton } from "@/components/ui/crm/ListviewSkeleton";

export default function Page() {
    return (
        <Suspense fallback={<ListViewSkeleton kpiCount={5} columnCount={8} rowCount={10} hasAction />}>
            <OrderListview />
        </Suspense>
    );
}
