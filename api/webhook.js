const {
    updateCheckoutSession,
    verifyWebhookEvent
} = require("../lib/stripe");

function getRawBody(req) {
    if (Buffer.isBuffer(req.rawBody)) {
        return req.rawBody;
    }
    if (typeof req.rawBody === "string") {
        return req.rawBody;
    }
    if (Buffer.isBuffer(req.body)) {
        return req.body;
    }
    if (typeof req.body === "string") {
        return req.body;
    }
    throw new Error("The raw webhook body is unavailable.");
}

async function grantAccess(session) {
    if (session.payment_status !== "paid") {
        return;
    }

    await updateCheckoutSession(session.id, {
        metadata: {
            ...(session.metadata || {}),
            access_granted: "true",
            access_granted_at: new Date().toISOString()
        }
    });
}

module.exports = async function stripeWebhook(req, res) {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ error: "Method not allowed." });
    }

    try {
        const signature = req.headers["stripe-signature"];
        const rawBody = getRawBody(req);
        const event = verifyWebhookEvent(rawBody, signature);

        if (
            event.type === "checkout.session.completed" ||
            event.type === "checkout.session.async_payment_succeeded"
        ) {
            await grantAccess(event.data.object);
        }

        return res.status(200).json({ received: true });
    } catch (error) {
        console.error("Stripe webhook verification failed.", error);
        return res.status(400).json({ error: "Webhook verification failed." });
    }
};
