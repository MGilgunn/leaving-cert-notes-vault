const {
    retrieveCheckoutSession,
    signAccessToken
} = require("../lib/stripe");
const { getProductById } = require("../lib/catalog");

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

            if (session.metadata?.access_granted !== "true") {
                return jsonResponse(202, {
                    pending: true,
                    message: "Payment is confirmed; access is still being prepared."
                });
            }

            let productIds;
            try {
                productIds = JSON.parse(session.metadata.product_ids || "[]");
            } catch {
                return jsonResponse(403, {
                    error: "The purchase is invalid."
                });
            }

            if (
                !Array.isArray(productIds) ||
                productIds.length === 0 ||
                productIds.some((id) => !getProductById(id))
            ) {
                return jsonResponse(403, {
                    error: "The purchase is invalid."
                });
            }

            const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
            const token = signAccessToken({
                sessionId,
                productIds,
                exp: expiresAt
            });

            const files = productIds.map((productId) => {
                const product = getProductById(productId);
                return {
                    productId,
                    name: product.name,
                    file: product.accessFile
                };
            });

            return jsonResponse(200, { token, expiresAt, files });
        } catch (error) {
            console.error("Purchase access check failed.", error);
            return jsonResponse(500, {
                error: "Purchase access could not be verified."
            });
        }
    }
};
