const {
    createCheckoutSession,
    getSiteUrl,
    getStripeAccount
} = require("../lib/stripe");
const { getProductById } = require("../lib/catalog");

function jsonResponse(status, payload, headers = {}) {
    return Response.json(payload, { status, headers });
}

module.exports = {
    async fetch(request) {
        if (request.method !== "POST") {
            return jsonResponse(
                405,
                { error: "Method not allowed." },
                { Allow: "POST" }
            );
        }

        try {
            const body = await request.json();
            const items = body?.items;

            if (!Array.isArray(items) || items.length === 0) {
                return jsonResponse(400, { error: "The basket is empty." });
            }

            const quantities = new Map();
            for (const item of items) {
                if (!item || typeof item.id !== "string") {
                    return jsonResponse(400, {
                        error: "A basket item is invalid."
                    });
                }
                if (
                    !Number.isInteger(item.quantity) ||
                    item.quantity < 1 ||
                    item.quantity > 10
                ) {
                    return jsonResponse(400, {
                        error: "A basket quantity is invalid."
                    });
                }
                quantities.set(
                    item.id,
                    (quantities.get(item.id) || 0) + item.quantity
                );
            }

            const productIds = [];
            const lineItems = [];
            for (const [productId, quantity] of quantities.entries()) {
                const product = getProductById(productId);
                if (!product) {
                    return jsonResponse(400, {
                        error: "This package is not configured for checkout yet."
                    });
                }

                productIds.push(productId);
                lineItems.push({
                    quantity,
                    price: product.priceId
                });
            }

            const siteUrl = getSiteUrl();
            const session = await createCheckoutSession({
                mode: "payment",
                line_items: lineItems,
                customer_creation: "always",
                billing_address_collection: "required",
                shipping_address_collection: {
                    allowed_countries: ["IE"]
                },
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
                    order_status: "pending",
                    fulfillment_type: "physical"
                },
                success_url: `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${siteUrl}/cancel.html`
            });

            return jsonResponse(200, { url: session.url });
        } catch (error) {
            console.error("Checkout session creation failed.", error);
            let accountId = null;
            try {
                accountId = (await getStripeAccount()).id;
            } catch {
                accountId = null;
            }
            return jsonResponse(500, {
                error: "Checkout could not be started. Please try again.",
                detail: error.message,
                stripeAccountId: accountId
            });
        }
    }
};
