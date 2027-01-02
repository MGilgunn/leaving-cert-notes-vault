function getEmailConfig() {
    const apiKey = process.env.RESEND_API_KEY;
    const from =
        process.env.RESEND_FROM_EMAIL ||
        process.env.FROM_EMAIL;
    const owner =
        process.env.OWNER_NOTIFICATION_EMAIL ||
        process.env.OWNER_EMAIL ||
        process.env.ORDER_NOTIFICATION_EMAIL ||
        "michaelgilgunn07@outlook.com";

    if (!apiKey) {
        throw new Error("RESEND_API_KEY is not configured.");
    }
    if (!from) {
        throw new Error("RESEND_FROM_EMAIL is not configured.");
    }
    if (!owner) {
        throw new Error("OWNER_NOTIFICATION_EMAIL is not configured.");
    }

    return { apiKey, from, owner };
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function formatAddress(address) {
    if (!address) {
        return "Delivery address unavailable";
    }

    return [
        address.line1,
        address.line2,
        address.city,
        address.state,
        address.postal_code,
        address.country
    ].filter(Boolean).join(", ");
}

function getLineItems(session) {
    const items = session.line_items?.data || [];
    return items
        .filter((item) => {
            const description =
                item.description ||
                item.price?.nickname ||
                item.price?.product?.name ||
                "";
            return !/delivery/i.test(description);
        })
        .map((item) => ({
            quantity: item.quantity,
            description:
                item.description ||
                item.price?.nickname ||
                item.price?.product?.name ||
                "Physical Geography booklet",
            amount: item.amount_total,
            currency: item.currency
        }));
}

function formatCurrency(amount, currency) {
    return new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: (currency || "eur").toUpperCase()
    }).format((amount || 0) / 100);
}

async function sendEmail({ to, subject, html, idempotencyKey }) {
    const { apiKey, from } = getEmailConfig();
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": idempotencyKey
        },
        body: JSON.stringify({
            from,
            to: [to],
            subject,
            html
        })
    });

    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.message || "Resend email request failed.");
    }
    return result;
}

function buildOwnerEmail(session) {
    const customerName =
        session.customer_details?.name ||
        session.shipping_details?.name ||
        "Customer";
    const customerEmail = session.customer_details?.email || "Unavailable";
    const address = formatAddress(
        session.shipping_details?.address ||
        session.customer_details?.address
    );
    const items = getLineItems(session);
    const itemRows = items.map((item) =>
        `<li>${escapeHtml(item.quantity)} × ${escapeHtml(item.description)} — ${escapeHtml(formatCurrency(item.amount, item.currency))}</li>`
    ).join("");
    const deliveryChargeCents = Number(session.metadata?.delivery_charge_cents || 270);
    const deliveryChargeQuantity = Number(session.metadata?.delivery_charge_quantity || 1);
    const currency = session.currency || "eur";

    return {
        subject: `New paid LC Notes Vault order — ${session.id}`,
        html: `
            <div style="font-family:Arial,sans-serif;max-width:680px;color:#1f2937">
                <h1 style="color:#111827">New paid LC Notes Vault order</h1>
                <p>A payment has been confirmed and the order is ready for processing.</p>
                <h2>Customer details</h2>
                <p><strong>Name:</strong> ${escapeHtml(customerName)}<br>
                <strong>Email:</strong> ${escapeHtml(customerEmail)}<br>
                <strong>Delivery address:</strong> ${escapeHtml(address)}</p>
                <p><strong>Payment status:</strong> ${escapeHtml(session.payment_status)}</p>
                <h2>Order summary</h2>
                <ul>${itemRows}</ul>
                <p><strong>Republic of Ireland delivery (x${escapeHtml(deliveryChargeQuantity)}):</strong>
                ${escapeHtml(formatCurrency(deliveryChargeCents * deliveryChargeQuantity, currency))}</p>
                <p><strong>Order total:</strong> ${escapeHtml(formatCurrency(session.amount_total, currency))}</p>
                <p><strong>Checkout session:</strong> ${escapeHtml(session.id)}</p>
            </div>
        `
    };
}

function buildCustomerEmail(session) {
    const customerName =
        session.customer_details?.name ||
        session.shipping_details?.name ||
        "Customer";
    const items = getLineItems(session);
    const itemRows = items.map((item) =>
        `<li>${escapeHtml(item.quantity)} × ${escapeHtml(item.description)} — ${escapeHtml(formatCurrency(item.amount, item.currency))}</li>`
    ).join("");
    const deliveryChargeCents = Number(session.metadata?.delivery_charge_cents || 270);
    const deliveryChargeQuantity = Number(session.metadata?.delivery_charge_quantity || 1);
    const currency = session.currency || "eur";

    return {
        subject: "Your LC Notes Vault order is confirmed",
        html: `
            <div style="font-family:Arial,sans-serif;max-width:680px;color:#1f2937">
                <h1 style="color:#111827">Thank you for your order</h1>
                <p>Hi ${escapeHtml(customerName)},</p>
                <p>Your payment has been confirmed. Your printed Physical Geography booklet will be prepared and posted to the delivery address provided at checkout.</p>
                <h2>Order summary</h2>
                <ul>${itemRows}</ul>
                <p><strong>Republic of Ireland delivery (x${escapeHtml(deliveryChargeQuantity)}):</strong>
                ${escapeHtml(formatCurrency(deliveryChargeCents * deliveryChargeQuantity, currency))}</p>
                <p style="font-size:18px"><strong>Order total:</strong> ${escapeHtml(formatCurrency(session.amount_total, currency))}</p>
                <p><strong>Order reference:</strong> ${escapeHtml(session.id)}</p>
                <p>Thank you for choosing LC Notes Vault.</p>
            </div>
        `
    };
}

async function sendOwnerNotification(session, eventId) {
    const { owner } = getEmailConfig();
    return sendEmail({
        to: owner,
        ...buildOwnerEmail(session),
        idempotencyKey: `owner_${eventId}`
    });
}

async function sendCustomerNotification(session, eventId) {
    const customerEmail = session.customer_details?.email;
    if (!customerEmail) {
        return null;
    }

    return sendEmail({
        to: customerEmail,
        ...buildCustomerEmail(session),
        idempotencyKey: `customer_${eventId}`
    });
}

module.exports = {
    sendOwnerNotification,
    sendCustomerNotification,
    buildOwnerEmail,
    buildCustomerEmail,
    getLineItems
};
