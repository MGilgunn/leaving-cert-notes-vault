const crypto = require("crypto");

function getStripeSecret() {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
        throw new Error("STRIPE_SECRET_KEY is not configured.");
    }

    const isProduction =
        process.env.VERCEL_ENV === "production" ||
        process.env.NODE_ENV === "production";

    if (isProduction && !secretKey.startsWith("sk_live_")) {
        throw new Error(
            "Production requires a live-mode STRIPE_SECRET_KEY."
        );
    }

    if (
        !secretKey.startsWith("sk_live_") &&
        !secretKey.startsWith("sk_test_")
    ) {
        throw new Error("STRIPE_SECRET_KEY is not a valid Stripe secret key.");
    }
    return secretKey;
}

function flattenParams(value, prefix = "", output = []) {
    if (value === null || value === undefined) {
        return output;
    }

    if (Array.isArray(value)) {
        value.forEach((entry, index) => {
            flattenParams(entry, `${prefix}[${index}]`, output);
        });
        return output;
    }

    if (typeof value === "object") {
        Object.entries(value).forEach(([key, entry]) => {
            const nextPrefix = prefix ? `${prefix}[${key}]` : key;
            flattenParams(entry, nextPrefix, output);
        });
        return output;
    }

    output.push([prefix, String(value)]);
    return output;
}

async function stripeRequest(method, path, params = {}, idempotencyKey) {
    const encodedParams = new URLSearchParams(flattenParams(params)).toString();
    const body = method === "GET" ? undefined : encodedParams;
    const query = method === "GET" && encodedParams ? `?${encodedParams}` : "";
    const url = `https://api.stripe.com/v1/${path}${query}`;
    const headers = {
        Authorization: `Bearer ${getStripeSecret()}`,
        "Content-Type": "application/x-www-form-urlencoded"
    };
    if (idempotencyKey) {
        headers["Idempotency-Key"] = idempotencyKey;
    }

    const response = await fetch(url, {
        method,
        headers,
        body
    });

    const result = await response.json();
    if (!response.ok) {
        const message = result.error?.message || "Stripe request failed.";
        throw new Error(message);
    }
    return result;
}

async function createCheckoutSession(params) {
    return stripeRequest("POST", "checkout/sessions", params);
}

async function retrieveCheckoutSession(sessionId) {
    return stripeRequest(
        "GET",
        `checkout/sessions/${encodeURIComponent(sessionId)}`,
        { expand: ["line_items"] }
    );
}

async function retrievePrice(priceId) {
    return stripeRequest("GET", `prices/${encodeURIComponent(priceId)}`, {
        expand: ["product"]
    });
}

async function listCheckoutSessions() {
    const sessions = [];
    let startingAfter;

    do {
        const params = {
            limit: 100,
            status: "complete",
            expand: ["data.line_items"]
        };
        if (startingAfter) {
            params.starting_after = startingAfter;
        }

        const page = await stripeRequest("GET", "checkout/sessions", params);
        sessions.push(...(page.data || []));
        startingAfter = page.has_more
            ? page.data?.[page.data.length - 1]?.id
            : undefined;
    } while (startingAfter);

    return { data: sessions, has_more: false };
}

async function updateCheckoutSession(sessionId, params, idempotencyKey) {
    return stripeRequest(
        "POST",
        `checkout/sessions/${encodeURIComponent(sessionId)}`,
        params,
        idempotencyKey
    );
}

function verifyWebhookEvent(rawBody, signatureHeader) {
    if (typeof signatureHeader !== "string" || !signatureHeader) {
        throw new Error("Stripe webhook signature is missing.");
    }
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
        throw new Error("STRIPE_WEBHOOK_SECRET is not configured.");
    }

    const parts = signatureHeader.split(",");
    const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
    const signatures = parts
        .filter((part) => part.startsWith("v1="))
        .map((part) => part.slice(3));

    if (!timestamp || signatures.length === 0) {
        throw new Error("Stripe webhook signature is incomplete.");
    }

    const age = Math.floor(Date.now() / 1000) - Number(timestamp);
    if (!Number.isFinite(age) || age < 0 || age > 300) {
        throw new Error("Stripe webhook timestamp is outside the allowed window.");
    }

    const payload = `${timestamp}.${rawBody.toString("utf8")}`;
    const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

    const valid = signatures.some((signature) => {
        const supplied = Buffer.from(signature, "hex");
        const calculated = Buffer.from(expected, "hex");
        return (
            supplied.length === calculated.length &&
            crypto.timingSafeEqual(supplied, calculated)
        );
    });

    if (!valid) {
        throw new Error("Stripe webhook signature is invalid.");
    }

    return JSON.parse(rawBody.toString("utf8"));
}

function getSiteUrl() {
    const siteUrl = process.env.SITE_URL;
    if (!siteUrl) {
        throw new Error("SITE_URL is not configured.");
    }
    return siteUrl.replace(/\/$/, "");
}

function getOrdersApiKey() {
    const key = process.env.ORDERS_API_KEY;
    if (!key || key.length < 32) {
        throw new Error("ORDERS_API_KEY must contain at least 32 characters.");
    }
    return key;
}

module.exports = {
    createCheckoutSession,
    retrieveCheckoutSession,
    retrievePrice,
    listCheckoutSessions,
    updateCheckoutSession,
    verifyWebhookEvent,
    getSiteUrl,
    getOrdersApiKey
};
