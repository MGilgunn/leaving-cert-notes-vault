const crypto = require("crypto");
const { getOrdersApiKey, listCheckoutSessions } = require("../lib/stripe");
const { sendJson } = require("../lib/http");

function hasValidAdminKey(req) {
    const authorization = req.headers.authorization || "";
    if (!authorization.startsWith("Bearer ")) return false;
    const supplied = Buffer.from(authorization.slice(7));
    const expected = Buffer.from(getOrdersApiKey());
    return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

function getLineItems(session) {
    return (session.line_items?.data || []).map((item) => ({
        quantity: item.quantity,
        description: item.description || item.price?.nickname || item.price?.product?.name || "Physical Geography booklet",
        amount: item.amount_total,
        currency: item.currency
    }));
}

module.exports = async function ordersHandler(req, res) {
    if (req.method !== "GET") {
        return sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET" });
    }
    try {
        if (!hasValidAdminKey(req)) return sendJson(res, 401, { error: "Unauthorized." });
        const sessions = await listCheckoutSessions();
        const orders = sessions.data.map((session) => ({
            checkout_session_id: session.id,
            created_at: session.created,
            payment_status: session.payment_status,
            checkout_status: session.status,
            order_status: session.metadata?.order_status || "pending",
            fulfillment_type: session.metadata?.fulfillment_type || "physical",
            delivery_charge_cents: Number(session.metadata?.delivery_charge_cents || 270),
            delivery_charge_quantity: Number(session.metadata?.delivery_charge_quantity || 1),
            delivery_country: session.metadata?.delivery_country || "IE",
            owner_email_status: session.metadata?.owner_email_status || "pending",
            customer_email_status: session.metadata?.customer_email_status || "pending",
            owner_email_error: session.metadata?.owner_email_error || "",
            customer_email_error: session.metadata?.customer_email_error || "",
            customer_name: session.customer_details?.name || session.shipping_details?.name || "",
            email: session.customer_details?.email || "",
            delivery_address: session.shipping_details?.address || session.customer_details?.address || null,
            line_items: getLineItems(session),
            amount_total: session.amount_total,
            currency: session.currency
        }));
        return sendJson(res, 200, { orders });
    } catch (error) {
        console.error("Order retrieval failed:", error.message);
        return sendJson(res, 500, { error: "Orders could not be retrieved." });
    }
};
