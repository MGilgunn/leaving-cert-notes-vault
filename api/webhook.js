const {
    retrieveCheckoutSession,
    updateCheckoutSession,
    verifyWebhookEvent
} = require("../lib/stripe");
const {
    sendOwnerNotification,
    sendCustomerNotification
} = require("../lib/email");

async function recordPaidOrder(session, eventId) {
    if (session.payment_status !== "paid") {
        return;
    }

    const currentSession = await retrieveCheckoutSession(session.id);
    const orderAlreadyRecorded =
        currentSession.metadata?.order_status === "paid" &&
        currentSession.metadata?.order_event_id === eventId;
    const ownerEmailSent =
        currentSession.metadata?.owner_email_status === "sent";
    const customerEmailHandled =
        currentSession.metadata?.customer_email_status === "sent" ||
        currentSession.metadata?.customer_email_status === "missing_customer_email";

    if (orderAlreadyRecorded && ownerEmailSent && customerEmailHandled) {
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

    let latestSession = await retrieveCheckoutSession(session.id);

    if (latestSession.metadata?.owner_email_status !== "sent") {
        await sendOwnerNotification(latestSession, eventId);
        const notificationTime = new Date().toISOString();
        latestSession = await retrieveCheckoutSession(session.id);

        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                owner_email_status: "sent",
                owner_email_sent_at: notificationTime
            }
        }, `webhook_${eventId}_owner_email`);
    }

    latestSession = await retrieveCheckoutSession(session.id);
    const customerEmail = latestSession.customer_details?.email;
    if (
        customerEmail &&
        latestSession.metadata?.customer_email_status !== "sent"
    ) {
        await sendCustomerNotification(latestSession, eventId);
        const notificationTime = new Date().toISOString();
        latestSession = await retrieveCheckoutSession(session.id);

        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                customer_email_status: "sent",
                customer_email_sent_at: notificationTime
            }
        }, `webhook_${eventId}_customer_email`);
    } else if (
        !customerEmail &&
        latestSession.metadata?.customer_email_status !== "missing_customer_email"
    ) {
        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                customer_email_status: "missing_customer_email"
            }
        }, `webhook_${eventId}_customer_missing`);
    }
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
