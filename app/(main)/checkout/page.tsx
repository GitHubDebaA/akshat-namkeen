import { Suspense } from "react";
import CheckoutController from "@/components/checkout/checkout-controller";
import CheckoutSkeleton from "@/components/checkout/checkout-skeleton";

export const dynamic = "force-dynamic";

export default function CheckoutPage() {
    return (
        <Suspense fallback={<CheckoutSkeleton />}>
            <CheckoutController />
        </Suspense>
    );
}