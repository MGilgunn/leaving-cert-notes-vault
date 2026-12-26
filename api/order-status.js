const { retrieveCheckoutSession } = require("../lib/stripe");

function jsonResponse(status, payload) {
    return Response.json(payload, { status });
}

module.exports = {
    async fetch(request) {
        if (request.method !== "GET") {
            return jsonResponse(405, { error: "Method not allowed." });
        }

        const url = new URL(request.url);
        const sessionId = url.searchParams.get("session_id");
        if (!sessionId) {
            return jsonResponse(400, {
                error: "A checkout session is required."
            });
        }

        try {
            const session = await retrieveCheckoutSession(sessionId);
            if (session.payment_status !== "paid") {
                return jsonResponse(403, {
                    error: "Payment has not been completed."
                });
            }

            const lineItem = session.line_items?.data?.[0];
            return jsonResponse(200, {
                payment_status: session.payment_status,
                order_status: session.metadata?.order_status || "pending",
                product:
                    lineItem?.description ||
                    lineItem?.price?.nickname ||
                    "Physical Geography booklet",
                quantity: lineItem?.quantity || 1,
                amount_total: session.amount_total,
                currency: session.currency
            });
        } catch (error) {
            console.error("Order status check failed.", error);
            return jsonResponse(500, {
                error: "Order status could not be verified."
            });
        }
    }
};
