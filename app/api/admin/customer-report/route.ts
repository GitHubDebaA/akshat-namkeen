import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/auth";
import { getCustomerReport, type CustomerPhoneFilter, type CustomerReportRange } from "@/lib/admin/customer-report";

export const dynamic = "force-dynamic";

const ranges = new Set<CustomerReportRange>(["all", "30d", "90d", "365d"]);
const phoneFilters = new Set<CustomerPhoneFilter>(["ALL", "HAS_PHONE", "MISSING_PHONE"]);

export async function GET(request: NextRequest) {
    if (!(await getAdminSession())) return NextResponse.json({ message: "Not found" }, { status: 404 });

    const params = request.nextUrl.searchParams;
    const range = params.get("range") || "all";
    const phone = params.get("phone") || "ALL";
    const search = params.get("search") || "";
    const rawPage = params.get("page") || "1";
    const page = Number(rawPage);
    if (!ranges.has(range as CustomerReportRange) || !phoneFilters.has(phone as CustomerPhoneFilter)
        || !/^\d{1,6}$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1 || search.length > 100) {
        return NextResponse.json({ message: "Invalid customer report filters." }, { status: 400 });
    }

    try {
        const report = await getCustomerReport({ range: range as CustomerReportRange, phone: phone as CustomerPhoneFilter, search, page });
        return NextResponse.json(report, { headers: { "Cache-Control": "no-store, max-age=0" } });
    } catch (error) {
        const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
            ? error.code
            : error instanceof Error ? error.name : "UnknownError";
        console.error("Customer report query failed:", code);
        return NextResponse.json({ message: "Unable to load the customer report." }, { status: 500 });
    }
}
