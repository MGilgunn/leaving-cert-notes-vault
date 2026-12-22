const {
    retrieveCheckoutSession,
    updateCheckoutSession,
    verifyWebhookEvent
} = require("../lib/stripe");

async function grantAccess(session, eventId) {
    if (session.payment_status !== "paid") {
        return;
    }

    const currentSession = await retrieveCheckoutSession(session.id);
    if (
        currentSession.metadata?.access_granted === "true" &&
        currentSession.metadata?.access_granted_event_id === eventId
    ) {
        return;
    }

    const grantedAt =
        currentSession.metadata?.access_granted_at ||
        new Date().toISOString();

    await updateCheckoutSession(session.id, {
        metadata: {
            ...(currentSession.metadata || {}),
            access_granted: "true",
            access_granted_at: grantedAt,
            access_granted_event_id: eventId
        }
    }, `webhook_${eventId}`);
}

module.exports = {
    async fetch(request) {
        if (request.method !== "POST") {
            return Response.json(
                { error: "Method not allowed." },
                {
                    status: 405,
                    headers: { Allow: "POST" }
                }
            );
        }

        try {
            const signature = request.headers.get("stripe-signature");
            const rawBody = Buffer.from(await request.text(), "utf8");
            const event = verifyWebhookEvent(rawBody, signature);

            if (
                event.type === "checkout.session.completed" ||
                event.type === "checkout.session.async_payment_succeeded"
            ) {
                await grantAccess(event.data.object, event.id);
            }

            return Response.json({ received: true }, { status: 200 });
        } catch (error) {
            console.error("Stripe webhook verification failed.", error);
            return Response.json(
                { error: "Webhook verification failed." },
                { status: 400 }
            );
        }
    }
};
