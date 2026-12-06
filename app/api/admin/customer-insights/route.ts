import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/auth";
import { getCustomerInsights, type ActivityFilter, type ActivityRange } from "@/lib/admin/customer-insights";

export const dynamic = "force-dynamic";

const ranges = new Set<ActivityRange>(["24h", "7d", "30d", "90d"]);
const filters = new Set<ActivityFilter>(["ALL", "LOGIN", "PAGE_VIEW", "CLICK"]);

export async function GET(request: NextRequest) {
    if (!(await getAdminSession())) return NextResponse.json({ message: "Not found" }, { status: 404 });

    const params = request.nextUrl.searchParams;
    const rawRange = params.get("range") || "7d";
    const rawType = params.get("type") || "ALL";
    if (!ranges.has(rawRange as ActivityRange) || !filters.has(rawType as ActivityFilter)) {
        return NextResponse.json({ message: "Invalid filter." }, { status: 400 });
    }

    try {
        const result = await getCustomerInsights({
            range: rawRange as ActivityRange,
            type: rawType as ActivityFilter,
            search: params.get("search") || "",
        });
        return NextResponse.json(result, { headers: { "Cache-Control": "no-store, max-age=0" } });
    } catch (error) {
        console.error("Customer insights query failed:", error);
        const errorCode = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
            ? error.code
            : error instanceof Error ? error.name : "UnknownError";
        console.error("Customer insights query failed:", errorCode);
        return NextResponse.json({ message: "Unable to load customer insights." }, { status: 500 });
    }
}
