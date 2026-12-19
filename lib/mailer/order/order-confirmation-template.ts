export type OrderEmailItem = {
    productName: string;
    variantName?: string | null;
    image?: string | null;
    quantity: number;
    unitPrice: number; // Selling price per unit
    mrp?: number; // Optional MRP per unit (falls back to unitPrice if absent)
    totalPrice: number;
};

export type OrderConfirmationEmailProps = {
    orderId: string;
    orderNumber: string;
    customerName: string;
    orderDate: Date | string;
    estimatedDelivery: string; // e.g., "Wed, 23 Dec – Fri, 25 Dec"
    paymentMethod: string; // e.g., "Cash on Delivery (COD)"
    subtotal: number;
    shippingCharge: number;
    total: number;
    totalMrp?: number; // Optional explicit total MRP
    totalDiscount?: number; // Optional explicit discount amount
    address: {
        fullName: string;
        mobile: string;
        addressLine1: string;
        addressLine2?: string | null;
        city: string;
        state: string;
        postalCode: string;
        addressType?: string;
    };
    items: OrderEmailItem[];
    siteUrl: string; // e.g., process.env.NEXT_PUBLIC_APP_URL
    logoUrl?: string; // Public HTTPS URL to your Akshat Namkeen logo
    supportEmail?: string;
};

function formatINR(value: number): string {
    const safeValue = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safeValue);
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function buildOrderConfirmationEmail(
    props: OrderConfirmationEmailProps
): string {
    const {
        orderId,
        orderNumber,
        customerName,
        orderDate,
        estimatedDelivery,
        paymentMethod,
        subtotal,
        shippingCharge,
        total,
        address,
        items,
        siteUrl,
        logoUrl,
        supportEmail = "support@akshatnamkeen.com",
    } = props;

    const orderDetailsUrl = `${siteUrl.replace(/\/$/, "")}/orders/${orderId}`;

    // Calculate MRP & Discount if not explicitly provided
    const computedTotalMrp =
        props.totalMrp ??
        items.reduce((sum, item) => {
            const unitMrp =
                item.mrp && item.mrp > item.unitPrice ? item.mrp : item.unitPrice;
            return sum + unitMrp * item.quantity;
        }, 0);

    const totalDiscount =
        props.totalDiscount ?? Math.max(0, computedTotalMrp - subtotal);
    const discountedPrice = subtotal;

    const formattedOrderDate = new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(new Date(orderDate));

    const itemsHtml = items
        .map((item) => {
            const itemMrp =
                item.mrp && item.mrp > item.unitPrice ? item.mrp : item.unitPrice;
            const hasDiscount = itemMrp > item.unitPrice;

            return `
        <tr>
          <td style="padding: 14px 0; border-bottom: 1px solid #EFECE6; vertical-align: top;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="72" style="vertical-align: top; padding-right: 12px;">
                  ${item.image
                    ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.productName)}" width="68" height="68" style="display: block; width: 68px; height: 68px; object-fit: cover; border-radius: 6px; border: 1px solid #EFECE6; background-color: #FAF9F6;" />`
                    : `<div style="width: 68px; height: 68px; border-radius: 6px; background-color: #FAF9F6; border: 1px solid #EFECE6; text-align: center; line-height: 68px; font-size: 11px; color: #888;">No Image</div>`
                }
                </td>
                <td style="vertical-align: top;">
                  <div style="font-size: 14px; font-weight: 700; color: #1A1A1A; line-height: 1.35;">
                    ${escapeHtml(item.productName)}
                  </div>
                  ${item.variantName
                    ? `<div style="margin-top: 3px; font-size: 12px; color: #666666;">${escapeHtml(item.variantName)}</div>`
                    : ""
                }
                  <div style="margin-top: 6px; font-size: 12px; color: #444444;">
                    Qty: <strong>${item.quantity}</strong> &nbsp;·&nbsp;
                    ${formatINR(item.unitPrice)}
                    ${hasDiscount
                    ? `<span style="color: #999999; text-decoration: line-through; margin-left: 4px;">${formatINR(itemMrp)}</span>`
                    : ""
                }
                  </div>
                </td>
                <td align="right" style="vertical-align: top; white-space: nowrap; font-size: 14px; font-weight: 700; color: #1A1A1A; padding-left: 10px;">
                  ${formatINR(item.totalPrice)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `;
        })
        .join("");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Order Confirmed - ${escapeHtml(orderNumber)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F4F2ED; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1A1A1A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F4F2ED; padding: 24px 12px;">
    <tr>
      <td align="center">
        <!-- Main Email Container -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; background-color: #FFFFFF; border-radius: 10px; overflow: hidden; border: 1px solid #E8E4DC;">

          <!-- 1. Brand Bar -->
          <tr>
            <td align="center" style="background-color: #1A1A1A; padding: 18px 24px;">
              ${logoUrl
            ? `<img src="${escapeHtml(logoUrl)}" alt="Akshat Namkeen" height="36" style="display: block; height: 36px; width: auto;" />`
            : `<span style="font-size: 20px; font-weight: 800; letter-spacing: 1px; color: #FAF9F6; text-transform: uppercase;">AKSHAT NAMKEEN</span>`
        }
            </td>
          </tr>

          <!-- 2. Header Confirmation Banner -->
          <tr>
            <td align="center" style="padding: 32px 24px 28px 24px; background-color: #FFFFFF; border-bottom: 1px solid #EFECE6;">
              <div style="width: 48px; height: 48px; line-height: 48px; border-radius: 50%; background-color: #ECFDF5; color: #059669; font-size: 24px; font-weight: 700; margin: 0 auto 14px auto;">
                &#10003;
              </div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #1A1A1A;">
                Order Confirmed!
              </h1>
              <p style="margin: 8px 0 0 0; font-size: 14px; color: #555555; line-height: 1.5;">
                Hi <strong>${escapeHtml(customerName)}</strong>, thank you for shopping with Akshat Namkeen.<br />
                Your order <strong>${escapeHtml(orderNumber)}</strong> has been placed on ${formattedOrderDate}.
              </p>

              <!-- Estimated Delivery Pill -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 18px auto 22px auto;">
                <tr>
                  <td style="background-color: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 6px; padding: 10px 18px; font-size: 13px; color: #065F46;">
                    Estimated Delivery: <strong>${escapeHtml(estimatedDelivery)}</strong>
                  </td>
                </tr>
              </table>

              <!-- Primary CTA Button -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
                <tr>
                  <td align="center" style="border-radius: 6px; background-color: #1A1A1A;">
                    <a href="${escapeHtml(orderDetailsUrl)}" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 13px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: #FAF9F6; text-decoration: none;">
                      View Order Details
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 3. Order Items Section -->
          <tr>
            <td style="padding: 24px 24px 10px 24px;">
              <h2 style="margin: 0 0 8px 0; font-size: 13px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: #666666;">
                Order Items (${items.reduce((acc, i) => acc + i.quantity, 0)})
              </h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${itemsHtml}
              </table>
            </td>
          </tr>

          <!-- 4. Price Breakup Section -->
          <tr>
            <td style="padding: 16px 24px 24px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FAF9F6; border-radius: 8px; padding: 16px 18px; border: 1px solid #EFECE6;">
                <tr>
                  <td colspan="2" style="padding-bottom: 10px; font-size: 12px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: #666666; border-bottom: 1px solid #E8E4DC;">
                    Price Breakup
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 0 4px 0; font-size: 13px; color: #444444;">Total MRP</td>
                  <td align="right" style="padding: 10px 0 4px 0; font-size: 13px; color: #1A1A1A;">${formatINR(computedTotalMrp)}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; font-size: 13px; color: #444444;">Discount on MRP</td>
                  <td align="right" style="padding: 4px 0; font-size: 13px; font-weight: 600; color: #059669;">- ${formatINR(totalDiscount)}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; font-size: 13px; color: #444444;">Discounted Price</td>
                  <td align="right" style="padding: 4px 0; font-size: 13px; color: #1A1A1A;">${formatINR(discountedPrice)}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0 10px 0; font-size: 13px; color: #444444;">Delivery Fee</td>
                  <td align="right" style="padding: 4px 0 10px 0; font-size: 13px; font-weight: 600; color: ${shippingCharge === 0 ? "#059669" : "#1A1A1A"};">
                    ${shippingCharge === 0 ? "FREE" : formatINR(shippingCharge)}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0 0 0; font-size: 15px; font-weight: 800; color: #1A1A1A; border-top: 1px solid #E8E4DC;">Total Amount</td>
                  <td align="right" style="padding: 12px 0 0 0; font-size: 16px; font-weight: 800; color: #1A1A1A; border-top: 1px solid #E8E4DC;">${formatINR(total)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 5. Payment Mode & Delivery Address (2-Column) -->
          <tr>
            <td style="padding: 0 24px 28px 24px; border-bottom: 1px solid #EFECE6;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <!-- Mode of Payment -->
                  <td width="46%" style="vertical-align: top; padding-right: 12px;">
                    <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: #666666; margin-bottom: 8px;">
                      Mode of Payment
                    </div>
                    <div style="font-size: 13px; font-weight: 700; color: #1A1A1A; line-height: 1.5;">
                      ${escapeHtml(paymentMethod)}
                    </div>
                    <div style="font-size: 12px; color: #666666; margin-top: 2px;">
                      Pay ${formatINR(total)} when your order arrives.
                    </div>
                  </td>

                  <!-- Delivery Address -->
                  <td width="54%" style="vertical-align: top; padding-left: 12px; border-left: 1px solid #EFECE6;">
                    <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: #666666; margin-bottom: 8px;">
                      Delivery Address
                    </div>
                    <div style="font-size: 13px; font-weight: 700; color: #1A1A1A;">
                      ${escapeHtml(address.fullName)}
                      ${address.addressType
            ? `<span style="font-size: 10px; font-weight: 700; background-color: #EFECE6; color: #555; padding: 2px 6px; border-radius: 3px; margin-left: 6px; text-transform: uppercase;">${escapeHtml(address.addressType)}</span>`
            : ""
        }
                    </div>
                    <div style="font-size: 12px; color: #555555; line-height: 1.55; margin-top: 4px;">
                      ${escapeHtml(address.addressLine1)}${address.addressLine2 ? `, ${escapeHtml(address.addressLine2)}` : ""}<br />
                      ${escapeHtml(address.city)}, ${escapeHtml(address.state)} - ${escapeHtml(address.postalCode)}<br />
                      Mobile: <strong>${escapeHtml(address.mobile)}</strong>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 6. Footer: What's Next, Need Help, Security Notice -->
          <tr>
            <td style="padding: 24px; background-color: #FAF9F6;">
              <!-- What's Next -->
              <div style="margin-bottom: 18px;">
                <h3 style="margin: 0 0 6px 0; font-size: 13px; font-weight: 800; color: #1A1A1A;">
                  What&rsquo;s Next?
                </h3>
                <p style="margin: 0; font-size: 12px; color: #555555; line-height: 1.55;">
                  We are freshly packing your Akshat Namkeen order in moisture-lock packaging. You&rsquo;ll receive another email with live tracking details as soon as your package is shipped.
                </p>
              </div>

              <!-- Need Help -->
              <div style="margin-bottom: 18px;">
                <h3 style="margin: 0 0 6px 0; font-size: 13px; font-weight: 800; color: #1A1A1A;">
                  Need Help?
                </h3>
                <p style="margin: 0; font-size: 12px; color: #555555; line-height: 1.55;">
                  Have a question about your order? Reply to this email or contact us at
                  <a href="mailto:${escapeHtml(supportEmail)}" style="color: #1A1A1A; font-weight: 700; text-decoration: underline;">${escapeHtml(supportEmail)}</a>.
                </p>
              </div>

              <!-- Never Asks For (Security Notice) -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFBEB; border: 1px solid #FDE68A; border-radius: 6px; padding: 12px 14px; margin-bottom: 20px;">
                <tr>
                  <td style="font-size: 11px; color: #92400E; line-height: 1.5;">
                    <strong>Akshat Namkeen Never Asks For:</strong> Your OTP, UPI PIN, ATM PIN, CVV, or net banking password over phone, SMS, or email. Never share sensitive banking details with anyone claiming to be from our team.
                  </td>
                </tr>
              </table>

              <!-- Company Logo / Copyright -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid #E8E4DC; padding-top: 16px;">
                <tr>
                  <td align="center">
                    ${logoUrl
            ? `<img src="${escapeHtml(logoUrl)}" alt="Akshat Namkeen" height="24" style="display: block; height: 24px; width: auto; margin: 0 auto 8px auto; opacity: 0.85;" />`
            : `<div style="font-size: 14px; font-weight: 800; letter-spacing: 0.8px; color: #1A1A1A; text-transform: uppercase; margin-bottom: 6px;">AKSHAT NAMKEEN</div>`
        }
                    <p style="margin: 0; font-size: 11px; color: #888888; line-height: 1.5;">
                      &copy; ${new Date().getFullYear()} Akshat Namkeen. All rights reserved.<br />
                      Freshly made, delivered with care.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}