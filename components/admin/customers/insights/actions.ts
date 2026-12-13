"use server";

import { getAdminSession } from "@/lib/admin/auth";
import {
    getCustomerInsights,
    type ActivityFilter,
    type ActivityRange,
} from "@/lib/admin/customer-insights";

const validRanges = new Set<ActivityRange>(["24h", "7d", "30d", "90d"]);
const validFilters = new Set<ActivityFilter>([
    "ALL",
    "LOGIN",
    "PAGE_VIEW",
    "CLICK",
]);

export async function loadCustomerInsights(params: {
    range: ActivityRange;
    type: ActivityFilter;
    search: string;
}) {
    const session = await getAdminSession();
    if (!session) {
        throw new Error("Unauthorized");
    }

    if (!validRanges.has(params.range) || !validFilters.has(params.type)) {
        throw new Error("Invalid filter.");
    }

    return getCustomerInsights({
        range: params.range,
        type: params.type,
        search: params.search || "",
    });
}