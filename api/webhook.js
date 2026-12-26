const {
    retrieveCheckoutSession,
    updateCheckoutSession,
    verifyWebhookEvent
} = require("../lib/stripe");

async function recordPaidOrder(session, eventId) {
    if (session.payment_status !== "paid") {
        return;
    }

    const currentSession = await retrieveCheckoutSession(session.id);
    if (
        currentSession.metadata?.order_status === "paid" &&
        currentSession.metadata?.order_event_id === eventId
    ) {
        return;
    }

    const recordedAt =
        currentSession.metadata?.order_recorded_at ||
        new Date().toISOString();

    await updateCheckoutSession(session.id, {
        metadata: {
            ...(currentSession.metadata || {}),
            order_status: "paid",
            order_recorded_at: recordedAt,
            order_event_id: eventId,
            fulfillment_type: "physical"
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
                await recordPaidOrder(event.data.object, event.id);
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
