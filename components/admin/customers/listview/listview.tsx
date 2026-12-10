import { getCustomerReport } from "@/lib/data/customer";
import ClientListView from "./clientListview";

export default async function CustomerListView() {
    const report = await getCustomerReport({
        range: "all",
        phone: "ALL",
        search: "",
        page: 1,
    });
    console.log("CustomerListView report", report);
    return <ClientListView initialReport={report} />;
}