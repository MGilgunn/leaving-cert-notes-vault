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
    return items.map((item) => ({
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

    return {
        subject: `New paid LC Notes Vault order — ${session.id}`,
        html: `
            <h1>New paid order</h1>
            <p><strong>Checkout session:</strong> ${escapeHtml(session.id)}</p>
            <p><strong>Customer:</strong> ${escapeHtml(customerName)}</p>
            <p><strong>Email:</strong> ${escapeHtml(customerEmail)}</p>
            <p><strong>Delivery address:</strong> ${escapeHtml(address)}</p>
            <p><strong>Payment status:</strong> ${escapeHtml(session.payment_status)}</p>
            <h2>Items</h2>
            <ul>${itemRows}</ul>
            <p><strong>Total:</strong> ${escapeHtml(formatCurrency(session.amount_total, session.currency))}</p>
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
        `<li>${escapeHtml(item.quantity)} × ${escapeHtml(item.description)}</li>`
    ).join("");

    return {
        subject: "Your LC Notes Vault order is confirmed",
        html: `
            <h1>Thank you for your order</h1>
            <p>Hi ${escapeHtml(customerName)},</p>
            <p>Your payment has been confirmed. Your printed Physical Geography booklet will be prepared and posted to the delivery address provided at checkout.</p>
            <h2>Order summary</h2>
            <ul>${itemRows}</ul>
            <p><strong>Total:</strong> ${escapeHtml(formatCurrency(session.amount_total, session.currency))}</p>
            <p>Order reference: ${escapeHtml(session.id)}</p>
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
    sendCustomerNotification
};
