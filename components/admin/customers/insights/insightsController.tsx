import { getCustomerInsights } from "@/lib/admin/customer-insights";
import InsightsHelper from "./insightsHelper";

export default async function InsightsController() {
    const initialData = await getCustomerInsights({
        range: "7d",
        type: "ALL",
        search: "",
    });

    return <InsightsHelper initialData={initialData} />;
}