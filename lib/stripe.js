const crypto = require("crypto");

function getStripeSecret() {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith("sk_test_")) {
        throw new Error("STRIPE_SECRET_KEY must be a Stripe test-mode secret key.");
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
    const body = method === "GET"
        ? undefined
        : new URLSearchParams(flattenParams(params)).toString();
    const url = `https://api.stripe.com/v1/${path}`;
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
    return stripeRequest("GET", `checkout/sessions/${encodeURIComponent(sessionId)}`);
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

function getAccessSecret() {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("ACCESS_TOKEN_SECRET must contain at least 32 characters.");
    }
    return secret;
}

function encode(value) {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signAccessToken(payload) {
    const encodedPayload = encode(payload);
    const signature = crypto
        .createHmac("sha256", getAccessSecret())
        .update(encodedPayload)
        .digest("base64url");
    return `${encodedPayload}.${signature}`;
}

function verifyAccessToken(token) {
    if (typeof token !== "string") {
        throw new Error("Access token is missing.");
    }

    const parts = token.split(".");
    if (parts.length !== 2) {
        throw new Error("Access token is invalid.");
    }

    const [encodedPayload, suppliedSignature] = parts;
    const expectedSignature = crypto
        .createHmac("sha256", getAccessSecret())
        .update(encodedPayload)
        .digest("base64url");

    const suppliedBuffer = Buffer.from(suppliedSignature);
    const expectedBuffer = Buffer.from(expectedSignature);
    if (
        suppliedBuffer.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)
    ) {
        throw new Error("Access token signature is invalid.");
    }

    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
        throw new Error("Access token has expired.");
    }
    if (!Array.isArray(payload.productIds)) {
        throw new Error("Access token product list is invalid.");
    }
    return payload;
}

module.exports = {
    createCheckoutSession,
    retrieveCheckoutSession,
    updateCheckoutSession,
    verifyWebhookEvent,
    getSiteUrl,
    signAccessToken,
    verifyAccessToken
};
