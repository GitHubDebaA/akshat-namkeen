"use server";

import { getAdminSession } from "@/lib/admin/auth";
import {
    getCustomerReport,
    type CustomerPhoneFilter,
    type CustomerReportRange,
} from "@/lib/data/customer";

const ranges = new Set<CustomerReportRange>(["all", "30d", "90d", "365d"]);
const phoneFilters = new Set<CustomerPhoneFilter>(["ALL", "HAS_PHONE", "MISSING_PHONE"]);

export async function loadCustomerReport(input: {
    range: CustomerReportRange;
    phone: CustomerPhoneFilter;
    search: string;
    page: number;
}) {
    if (!(await getAdminSession())) throw new Error("Unauthorized");
    if (
        !ranges.has(input.range) ||
        !phoneFilters.has(input.phone) ||
        typeof input.search !== "string" || input.search.length > 100 ||
        !Number.isSafeInteger(input.page) || input.page < 1 || input.page > 1_000_000
    ) {
        throw new Error("Invalid customer report filters.");
    }

    return getCustomerReport(input);
}
