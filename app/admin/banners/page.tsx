import { Suspense } from "react";
import Banner from "@/components/admin/banners/banners-manager-controller";
import { ListViewSkeleton } from "@/components/ui/crm/ListviewSkeleton";

export const dynamic = "force-dynamic";

export default function AdminBannersPage() {
    return (
        <Suspense
            fallback={
                <ListViewSkeleton
                    kpiCount={4}
                    columnCount={6}
                    rowCount={6}
                    hasAction={true}
                />
            }
        >
            <Banner />
        </Suspense>
    );
}