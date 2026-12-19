import { sendEmail } from "../mailer";
import type { Order, OrderStatus } from "@/types/order";
import { buildOrderConfirmationEmail } from "./order-confirmation-template";

export type OrderEmailPayload = Order & {
    customer: {
        name: string;
        email: string;
    };
};

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (char) => {
        if (char === "&") return "&amp;";
        if (char === "<") return "&lt;";
        if (char === ">") return "&gt;";
        if (char === '"') return "&quot;";
        return "&#39;";
    });
}

function formatINR(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
}

function emailLayout({
    eyebrow,
    title,
    intro,
    bodyHtml,
    ctaLabel,
    ctaUrl,
}: {
    eyebrow: string;
    title: string;
    intro: string;
    bodyHtml: string;
    ctaLabel?: string;
    ctaUrl?: string;
}) {
    return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#141417;padding:24px 28px;color:#fffff0;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,240,0.6);">
          ${escapeHtml(eyebrow)}
        </div>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;line-height:1.3;">
          ${escapeHtml(title)}
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
          ${escapeHtml(intro)}
        </p>
        ${bodyHtml}
        ${ctaLabel && ctaUrl
            ? `<div style="margin-top:24px;">
                <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#141417;color:#fffff0;text-decoration:none;font-size:13px;font-weight:700;padding:11px 20px;border-radius:8px;">
                  ${escapeHtml(ctaLabel)}
                </a>
              </div>`
            : ""
        }
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Akshat Namkeen · Need help? Reply directly to this email.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderOrderItemsTable(order: OrderEmailPayload): string {
    const rows = order.items
        .map((item) => {
            const unitPrice =
                "price" in item && typeof item.price === "number"
                    ? item.price
                    : "unitPrice" in item && typeof item.unitPrice === "number"
                        ? item.unitPrice
                        : 0;

            return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:13px;">
          <strong style="color:#0f172a;">${escapeHtml(item.productName)}</strong>
          ${item.variantName
                    ? `<div style="font-size:11px;color:#64748b;">${escapeHtml(item.variantName)}</div>`
                    : ""
                }
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #f1f5f9;font-size:13px;text-align:center;color:#475569;">
          × ${item.quantity}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:13px;text-align:right;font-weight:700;color:#0f172a;">
          ${escapeHtml(formatINR(unitPrice * item.quantity))}
        </td>
      </tr>`;
        })
        .join("");

    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-top:8px;">
    <thead>
      <tr>
        <th style="padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;text-align:left;">Item</th>
        <th style="padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;text-align:center;">Qty</th>
        <th style="padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="padding-top:12px;font-size:14px;font-weight:700;color:#0f172a;">Grand Total</td>
        <td style="padding-top:12px;font-size:15px;font-weight:800;color:#c62828;text-align:right;">${escapeHtml(formatINR(order.total))}</td>
      </tr>
    </tfoot>
  </table>`;
}

// ============================================================================
// 1. New Order Emails (Customer + Admin)
// ============================================================================

export async function sendNewOrderEmails(order: OrderEmailPayload) {
    const adminRecipients = (process.env.ADMIN_ORDER_EMAILS || "")
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean);

    const siteUrl = (APP_URL || process.env.NEXT_PUBLIC_APP_URL || "https://akshatnamkeen.com").replace(/\/$/, "");
    const supportEmail = process.env.SUPPORT_EMAIL || "support@akshatnamkeen.com";
    const logoUrl = process.env.EMAIL_LOGO_URL || `${siteUrl}/logo.png`;

    const estimatedDelivery = "3–5 business days";
    const paymentMethodLabel =
        order.payment.method === "COD"
            ? "Cash on Delivery (COD)"
            : `${order.payment.method} (${order.payment.status})`;

    // 1. Customer Email (Myntra / Flipkart-style confirmation template)
    const customerHtml = buildOrderConfirmationEmail({
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customer.name,
        orderDate: new Date(),
        estimatedDelivery,
        paymentMethod: paymentMethodLabel,
        subtotal: Number(order.subtotal),
        shippingCharge: Number(order.shippingCharge ?? 0),
        total: Number(order.total),
        address: {
            fullName: order.shippingAddress.name,
            mobile: order.shippingAddress.phone,
            addressLine1: order.shippingAddress.addressLine1,
            addressLine2: order.shippingAddress.addressLine2,
            city: order.shippingAddress.city,
            state: order.shippingAddress.state,
            postalCode: order.shippingAddress.postalCode,
        },
        items: order.items.map((item) => ({
            productName: item.productName,
            variantName: item.variantName,
            image: item.image,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            mrp: Number(item.unitPrice),
            totalPrice: Number(item.totalPrice),
        })),
        siteUrl,
        logoUrl,
        supportEmail,
    });

    // 2. Admin Email (Compact summary for quick fulfillment review)
    const itemsTable = renderOrderItemsTable(order);
    const addressBlock = `<div style="margin-top:18px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;line-height:1.5;color:#334155;">
    <strong style="display:block;margin-bottom:4px;color:#0f172a;">Shipping Address</strong>
    ${escapeHtml(order.shippingAddress.name)} · ${escapeHtml(order.shippingAddress.phone)}<br>
    ${escapeHtml(order.shippingAddress.addressLine1)}${order.shippingAddress.addressLine2
            ? `, ${escapeHtml(order.shippingAddress.addressLine2)}`
            : ""
        }<br>
    ${escapeHtml(
            `${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}`
        )}
  </div>`;

    const adminHtml = emailLayout({
        eyebrow: "New Store Order",
        title: `Order #${order.orderNumber} · ${formatINR(order.total)}`,
        intro: `Placed by ${order.customer.name} (${order.customer.email}) · Payment: ${order.payment.method} (${order.payment.status}).`,
        bodyHtml: `${itemsTable}${addressBlock}`,
        ctaLabel: "Review Order in Admin",
        ctaUrl: `${siteUrl}/admin/orders/${order.id}`,
    });

    await Promise.allSettled([
        sendEmail({
            to: order.customer.email,
            subject: `Order Confirmed · #${order.orderNumber}`,
            html: customerHtml,
        }),
        adminRecipients.length > 0
            ? sendEmail({
                to: adminRecipients,
                subject: `[New Order] #${order.orderNumber} — ${formatINR(order.total)}`,
                html: adminHtml,
                replyTo: order.customer.email,
            })
            : Promise.resolve(),
    ]);
}

// ============================================================================
// 2. Order Status Update Email (Customer)
// ============================================================================

const STATUS_COPY: Record<
    OrderStatus,
    { subjectPrefix: string; heading: string; message: string }
> = {
    PROCESSING: {
        subjectPrefix: "Order Received",
        heading: "We're processing your order",
        message: "Your order has been received and queued for confirmation.",
    },
    CONFIRMED: {
        subjectPrefix: "Order Confirmed",
        heading: "Your order is confirmed",
        message: "We've confirmed your order and started preparing your items.",
    },
    PACKED: {
        subjectPrefix: "Order Packed",
        heading: "Your order has been packed",
        message: "Your items are freshly packed and awaiting courier pickup.",
    },
    SHIPPED: {
        subjectPrefix: "Order Shipped",
        heading: "Your order is on its way!",
        message: "Your package has been handed over to our courier partner.",
    },
    OUT_FOR_DELIVERY: {
        subjectPrefix: "Out for Delivery",
        heading: "Your order is out for delivery today",
        message:
            "Our delivery partner is on the way to your address. Please keep your phone reachable.",
    },
    DELIVERED: {
        subjectPrefix: "Order Delivered",
        heading: "Your order has been delivered",
        message:
            "Your package has been delivered. We hope you enjoy your order!",
    },
    CANCELLED: {
        subjectPrefix: "Order Cancelled",
        heading: "Your order has been cancelled",
        message:
            "Your order has been cancelled. If you paid online, any eligible refund will be processed to your original payment method.",
    },
};

export async function sendOrderStatusUpdateEmail(
    order: OrderEmailPayload,
    newStatus: OrderStatus
) {
    const copy = STATUS_COPY[newStatus];

    const trackingDetails: string[] = [];
    if (order.tracking?.courier) {
        trackingDetails.push(
            `<strong>Courier:</strong> ${escapeHtml(order.tracking.courier)}`
        );
    }
    if (order.tracking?.trackingNumber) {
        trackingDetails.push(
            `<strong>Tracking Number:</strong> <span style="font-family:monospace;">${escapeHtml(
                order.tracking.trackingNumber
            )}</span>`
        );
    }
    if (order.tracking?.estimatedDelivery) {
        const formattedEta = new Intl.DateTimeFormat("en-IN", {
            dateStyle: "medium",
        }).format(new Date(order.tracking.estimatedDelivery));
        trackingDetails.push(
            `<strong>Estimated Delivery:</strong> ${escapeHtml(formattedEta)}`
        );
    }

    const trackingHtml =
        trackingDetails.length > 0
            ? `<div style="margin-bottom:18px;padding:12px 14px;background:#fffff0;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;line-height:1.7;color:#18181b;">
          ${trackingDetails.join("<br>")}
        </div>`
            : "";

    const html = emailLayout({
        eyebrow: `Order #${order.orderNumber} · ${copy.subjectPrefix}`,
        title: copy.heading,
        intro: `Hi ${order.customer.name}, ${copy.message}`,
        bodyHtml: `${trackingHtml}${renderOrderItemsTable(order)}`,
        ctaLabel: "Track Order Status",
        ctaUrl: `${APP_URL}/orders/${order.id}`,
    });

    await sendEmail({
        to: order.customer.email,
        subject: `${copy.subjectPrefix} · Order #${order.orderNumber}`,
        html,
    });
}