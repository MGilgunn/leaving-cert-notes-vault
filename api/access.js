const {
    retrieveCheckoutSession,
    signAccessToken
} = require("../lib/stripe");
const { getProductById } = require("../lib/catalog");

function sendJson(res, status, payload) {
    res.status(status).json(payload);
}

module.exports = async function accessPurchase(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return sendJson(res, 405, { error: "Method not allowed." });
    }

    const sessionId = req.query?.session_id;
    if (typeof sessionId !== "string" || !sessionId) {
        return sendJson(res, 400, { error: "A checkout session is required." });
    }

    try {
        const session = await retrieveCheckoutSession(sessionId);

        if (session.payment_status !== "paid") {
            return sendJson(res, 403, { error: "Payment has not been completed." });
        }

        if (session.metadata?.access_granted !== "true") {
            return sendJson(res, 202, {
                pending: true,
                message: "Payment is confirmed; access is still being prepared."
            });
        }

        let productIds;
        try {
            productIds = JSON.parse(session.metadata.product_ids || "[]");
        } catch {
            return sendJson(res, 403, { error: "The purchase is invalid." });
        }

        if (
            !Array.isArray(productIds) ||
            productIds.length === 0 ||
            productIds.some((id) => !getProductById(id))
        ) {
            return sendJson(res, 403, { error: "The purchase is invalid." });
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

        return sendJson(res, 200, { token, expiresAt, files });
    } catch (error) {
        console.error("Purchase access check failed.", error);
        return sendJson(res, 500, {
            error: "Purchase access could not be verified."
        });
    }
};
