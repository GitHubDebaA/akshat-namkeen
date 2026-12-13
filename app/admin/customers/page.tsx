import { Suspense } from "react";
import Customers from "@/components/admin/customers/listview/customerController";
import { ListViewSkeleton } from "@/components/ui/crm/ListviewSkeleton";

export default function CustomerListView() {
    return (
        <Suspense fallback={<ListViewSkeleton kpiCount={3} columnCount={6} rowCount={10} hasAction={true} />}>
            <Customers />
        </Suspense>
    );
}
