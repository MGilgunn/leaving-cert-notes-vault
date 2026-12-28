const { retrievePrice, getSiteUrl, getOrdersApiKey } = require("../lib/stripe");
const { GEOGRAPHY_PRODUCTS } = require("../lib/catalog");
const { sendJson } = require("../lib/http");

module.exports = async function healthHandler(req, res) {
    if (req.method !== "GET") {
        return sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET" });
    }

    const checks = {
        siteUrl: Boolean(process.env.SITE_URL),
        webhookSecret: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        emailApiKey: Boolean(process.env.RESEND_API_KEY),
        emailSender: Boolean(process.env.RESEND_FROM_EMAIL || process.env.FROM_EMAIL),
        ownerEmail: Boolean(
            process.env.OWNER_NOTIFICATION_EMAIL ||
            process.env.OWNER_EMAIL ||
            process.env.ORDER_NOTIFICATION_EMAIL ||
            "michaelgilgunn07@outlook.com"
        ),
        ordersApiKey: false,
        stripePrice: false
    };

    try {
        getSiteUrl();
        getOrdersApiKey();
        checks.ordersApiKey = true;
    } catch {
        checks.ordersApiKey = false;
    }

    let stripePriceStatus = "not_verified";
    try {
        const product = GEOGRAPHY_PRODUCTS["geo-physical"];
        const price = await retrievePrice(product.priceId);
        const productIsActive = typeof price.product === "object" ? price.product.active !== false : true;
        checks.stripePrice = Boolean(
            price.active &&
            price.livemode === true &&
            price.currency === "eur" &&
            price.unit_amount === 2500 &&
            productIsActive
        );
        stripePriceStatus = checks.stripePrice ? "active_live_eur_25" : "price_or_mode_mismatch";
    } catch (error) {
        stripePriceStatus = "stripe_api_check_failed";
        console.error("Launch health Stripe check failed:", error.message);
    }

    const emailReady = checks.emailApiKey && checks.emailSender && checks.ownerEmail;
    const paymentsReady = checks.siteUrl && checks.webhookSecret && checks.stripePrice;
    return sendJson(res, 200, {
        status: paymentsReady ? "payments_configured" : "setup_required",
        paymentsConfigured: paymentsReady,
        orderEmailsConfigured: emailReady,
        checks: {
            stripePrice: stripePriceStatus,
            siteUrl: checks.siteUrl,
            webhookSecret: checks.webhookSecret,
            resendApiKey: checks.emailApiKey,
            resendSender: checks.emailSender,
            ownerEmail: checks.ownerEmail,
            ordersApiKey: checks.ordersApiKey
        },
        note: "This check verifies configuration and the live Stripe price. It does not place a payment or send an email."
    });
};
