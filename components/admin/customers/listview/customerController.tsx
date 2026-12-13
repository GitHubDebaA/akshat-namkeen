import { getCustomerReport } from "@/lib/data/customer";
import CustomerHelper from "./customerHelper";

export default async function CustomerController() {
    const report = await getCustomerReport({
        range: "all",
        phone: "ALL",
        search: "",
        page: 1,
    });

    return <CustomerHelper initialReport={report} />;
}