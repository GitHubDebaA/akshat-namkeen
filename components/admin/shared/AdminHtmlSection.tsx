import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

export type AdminHtmlSectionName =
    | "dashboard"
    | "customer-reports" | "customer-feedback" | "customer-journey"
    | "product-reviews" | "add-product" | "bulk-upload" | "product-reports"
    | "inventory-management" | "inventory-reports"
    | "manage-orders" | "manage-returns" | "order-reports"
    | "payments" | "taxes" | "profit-analysis" | "finance-reports";

const sectionFiles: Record<AdminHtmlSectionName, string> = {
    dashboard: "dashboard.html",
    "customer-reports": "customer-reports.html",
    "customer-feedback": "customer-feedback.html",
    "customer-journey": "customer-journey.html",
    "product-reviews": "product-reviews.html",
    "add-product": "add-product.html",
    "bulk-upload": "bulk-upload.html",
    "product-reports": "product-reports.html",
    "inventory-management": "inventory-management.html",
    "inventory-reports": "inventory-reports.html",
    "manage-orders": "manage-orders.html",
    "manage-returns": "manage-returns.html",
    "order-reports": "order-reports.html",
    payments: "payments.html",
    taxes: "taxes.html",
    "profit-analysis": "profit-analysis.html",
    "finance-reports": "finance-reports.html",
};

export default async function AdminHtmlSection({ section }: { section: AdminHtmlSectionName }) {
    const html = await readFile(
        join(process.cwd(), "components", "admin", "views", "content", sectionFiles[section]),
        "utf8"
    );

    // These fragments are static project UI extracted from the supplied admin template.
    return <div className="min-h-full" dangerouslySetInnerHTML={{ __html: html }} />;
}
