const { createCheckoutSession, getSiteUrl } = require("../lib/stripe");
const { getProductById } = require("../lib/catalog");

function sendJson(res, status, payload) {
    res.status(status).json(payload);
}

function parseItems(req) {
    if (Array.isArray(req.body?.items)) {
        return req.body.items;
    }
    if (typeof req.body === "string") {
        const parsed = JSON.parse(req.body);
        return parsed.items;
    }
    return null;
}

module.exports = async function createCheckoutSession(req, res) {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return sendJson(res, 405, { error: "Method not allowed." });
    }

    try {
        const items = parseItems(req);
        if (!Array.isArray(items) || items.length === 0) {
            return sendJson(res, 400, { error: "The basket is empty." });
        }

        const quantities = new Map();
        for (const item of items) {
            if (!item || typeof item.id !== "string") {
                return sendJson(res, 400, { error: "A basket item is invalid." });
            }
            if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) {
                return sendJson(res, 400, { error: "A basket quantity is invalid." });
            }
            quantities.set(item.id, (quantities.get(item.id) || 0) + item.quantity);
        }

        const productIds = [];
        const lineItems = [];
        for (const [productId, quantity] of quantities.entries()) {
            const product = getProductById(productId);
            if (!product) {
                return sendJson(res, 400, {
                    error: "This package is not configured for checkout yet."
                });
            }
            productIds.push(productId);
            lineItems.push({
                quantity,
                price_data: {
                    currency: product.currency,
                    unit_amount: product.unitAmount,
                    product_data: {
                        name: product.name,
                        description: product.description
                    }
                }
            });
        }

        const siteUrl = getSiteUrl();
        const session = await createCheckoutSession({
            mode: "payment",
            line_items: lineItems,
            customer_creation: "always",
            billing_address_collection: "required",
            payment_method_types: ["card"],
            allow_promotion_codes: false,
            locale: "en",
            invoice_creation: {
                enabled: true,
                invoice_data: {
                    description: "LC Notes Vault Geography purchase",
                    footer: "Thank you for your purchase."
                }
            },
            payment_intent_data: {
                description: "LC Notes Vault Geography purchase"
            },
            metadata: {
                source: "lc-notes-vault",
                product_ids: JSON.stringify(productIds),
                access_granted: "false"
            },
            success_url: `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${siteUrl}/cancel.html`
        });

        return sendJson(res, 200, { url: session.url });
    } catch (error) {
        console.error("Checkout session creation failed.", error);
        return sendJson(res, 500, {
            error: "Checkout could not be started. Please try again."
        });
    }
};
