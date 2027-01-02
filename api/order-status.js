const { retrieveCheckoutSession } = require("../lib/stripe");
const { sendJson } = require("../lib/http");

module.exports = async function orderStatusHandler(req, res) {
    if (req.method !== "GET") {
        return sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET" });
    }
    const url = new URL(req.url, `https://${req.headers.host || "localhost"}`);
    const sessionId = url.searchParams.get("session_id");
    if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
        return sendJson(res, 400, { error: "A valid checkout session is required." });
    }
    try {
        const session = await retrieveCheckoutSession(sessionId);
        if (session.payment_status !== "paid") {
            return sendJson(res, 403, { error: "Payment has not been completed." });
        }
        const lineItem = session.line_items?.data?.[0];
        return sendJson(res, 200, {
            payment_status: session.payment_status,
            order_status: session.metadata?.order_status || "pending",
            product: lineItem?.description || lineItem?.price?.nickname || "Physical Geography booklet",
            quantity: lineItem?.quantity || 1,
            delivery_charge_cents: Number(session.metadata?.delivery_charge_cents || 270),
            delivery_charge_quantity: Number(session.metadata?.delivery_charge_quantity || 1),
            owner_email_status: session.metadata?.owner_email_status || "pending",
            customer_email_status: session.metadata?.customer_email_status || "pending",
            owner_email_error: session.metadata?.owner_email_error || "",
            customer_email_error: session.metadata?.customer_email_error || "",
            amount_total: session.amount_total,
            currency: session.currency
        });
    } catch (error) {
        console.error("Order status check failed:", error.message);
        return sendJson(res, 500, { error: "Order status could not be verified." });
    }
};
