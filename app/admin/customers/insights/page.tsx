import { Suspense } from "react";
import InsightsController from "@/components/admin/customers/insights/insightsController";
import { InsightsSkeleton } from "@/components/ui/crm/InsightsSkeleton";

export default function CustomerInsightsPage() {
    return (
        <Suspense fallback={<InsightsSkeleton />}>
            <InsightsController />
        </Suspense>
    );
}