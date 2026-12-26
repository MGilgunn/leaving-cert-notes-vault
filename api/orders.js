const crypto = require("crypto");
const {
    getOrdersApiKey,
    listCheckoutSessions
} = require("../lib/stripe");

function jsonResponse(status, payload) {
    return Response.json(payload, { status });
}

function hasValidAdminKey(request) {
    const authorization = request.headers.get("authorization") || "";
    if (!authorization.startsWith("Bearer ")) {
        return false;
    }

    const supplied = authorization.slice(7);
    const expected = getOrdersApiKey();
    const suppliedBuffer = Buffer.from(supplied);
    const expectedBuffer = Buffer.from(expected);

    return (
        suppliedBuffer.length === expectedBuffer.length &&
        crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)
    );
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

module.exports = {
    async fetch(request) {
        if (request.method !== "GET") {
            return jsonResponse(405, { error: "Method not allowed." });
        }

        try {
            if (!hasValidAdminKey(request)) {
                return jsonResponse(401, { error: "Unauthorized." });
            }

            const sessions = await listCheckoutSessions();
            const orders = sessions.data.map((session) => ({
                checkout_session_id: session.id,
                created_at: session.created,
                payment_status: session.payment_status,
                checkout_status: session.status,
                order_status: session.metadata?.order_status || "pending",
                fulfillment_type: session.metadata?.fulfillment_type || "physical",
                customer_name:
                    session.customer_details?.name ||
                    session.shipping_details?.name ||
                    "",
                email: session.customer_details?.email || "",
                delivery_address:
                    session.shipping_details?.address ||
                    session.customer_details?.address ||
                    null,
                line_items: getLineItems(session),
                amount_total: session.amount_total,
                currency: session.currency
            }));

            return jsonResponse(200, { orders });
        } catch (error) {
            console.error("Order retrieval failed.", error);
            return jsonResponse(500, {
                error: "Orders could not be retrieved."
            });
        }
    }
};
