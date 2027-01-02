const { createCheckoutSession, getSiteUrl } = require("../lib/stripe");
const { getProductById } = require("../lib/catalog");
const { buildCheckoutLineItems } = require("../lib/order-calculation");
const { sendJson, readJsonBody } = require("../lib/http");

module.exports = async function createCheckoutSessionHandler(req, res) {
    if (req.method !== "POST") {
        return sendJson(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
    }

    try {
        const body = await readJsonBody(req);
        const items = body?.items;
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

        let totalQuantity = 0;
        for (const [productId, quantity] of quantities.entries()) {
            if (quantity > 10) {
                return sendJson(res, 400, { error: "A maximum of 10 copies can be ordered at a time." });
            }
            const product = getProductById(productId);
            if (!product) {
                return sendJson(res, 400, {
                    error: "This product is not available for checkout. Please remove it from your basket."
                });
            }
            totalQuantity += quantity;
        }

        const {
            lineItems,
            bookletAmountCents,
            deliveryChargeCents,
            orderTotalCents
        } = buildCheckoutLineItems(quantities, getProductById);

        const siteUrl = getSiteUrl();
        const session = await createCheckoutSession({
            mode: "payment",
            line_items: lineItems,
            customer_creation: "always",
            billing_address_collection: "required",
            shipping_address_collection: { allowed_countries: ["IE"] },
            allow_promotion_codes: false,
            locale: "en",
            invoice_creation: {
                enabled: true,
                invoice_data: {
                    description: "LC Notes Vault Physical Geography booklet",
                    footer: "Thank you for your purchase."
                }
            },
            payment_intent_data: {
                description: "LC Notes Vault Physical Geography booklet"
            },
            metadata: {
                source: "lc-notes-vault",
                product_ids: JSON.stringify([...quantities.keys()]),
                order_status: "pending",
                fulfillment_type: "physical",
                booklet_quantity: String(totalQuantity),
                booklet_amount_cents: String(bookletAmountCents),
                delivery_charge_cents: String(deliveryChargeCents),
                delivery_charge_quantity: "1",
                order_total_cents: String(orderTotalCents),
                delivery_country: "IE"
            },
            success_url: `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${siteUrl}/cancel.html`
        });

        if (!session.url) {
            throw new Error("Stripe did not return a checkout URL.");
        }
        return sendJson(res, 200, { url: session.url });
    } catch (error) {
        console.error("Checkout session creation failed:", error.message);
        return sendJson(res, error.statusCode || 500, {
            error: error.statusCode === 400 || error.statusCode === 413
                ? error.message
                : "Checkout could not be started. Please try again."
        });
    }
};
