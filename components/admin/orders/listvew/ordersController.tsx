import { loadOrders } from "./actions";
import OrdersHelper from "./ordersHelper";

export default async function OrdersController() {
    const initialPayload = await loadOrders({
        page: 1,
        tab: "ALL",
        date: "ALL",
        payment: "ALL",
        search: "",
    });

    return <OrdersHelper initialPayload={initialPayload} />;
}