const {
    retrieveCheckoutSession,
    updateCheckoutSession,
    verifyWebhookEvent
} = require("../lib/stripe");
const {
    sendOwnerNotification,
    sendCustomerNotification
} = require("../lib/email");
const { sendJson, readRawBody } = require("../lib/http");

async function recordPaidOrder(session, eventId) {
    if (session.payment_status !== "paid") return;

    let latestSession = await retrieveCheckoutSession(session.id);
    const recordedAt = latestSession.metadata?.order_recorded_at || new Date().toISOString();

    if (latestSession.metadata?.order_status !== "paid") {
        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                order_status: "paid",
                order_recorded_at: recordedAt,
                order_event_id: eventId,
                fulfillment_type: "physical",
                delivery_charge_cents: latestSession.metadata?.delivery_charge_cents || "270",
                delivery_charge_quantity: "1",
                delivery_country: latestSession.metadata?.delivery_country || "IE"
            }
        }, `webhook_${eventId}_record`);
        latestSession = await retrieveCheckoutSession(session.id);
    }

    if (latestSession.metadata?.owner_email_status !== "sent") {
        await sendOwnerNotification(latestSession, eventId);
        latestSession = await retrieveCheckoutSession(session.id);
        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                owner_email_status: "sent",
                owner_email_sent_at: new Date().toISOString()
            }
        }, `webhook_${eventId}_owner_email`);
    }

    latestSession = await retrieveCheckoutSession(session.id);
    const customerEmail = latestSession.customer_details?.email;
    if (customerEmail && latestSession.metadata?.customer_email_status !== "sent") {
        await sendCustomerNotification(latestSession, eventId);
        latestSession = await retrieveCheckoutSession(session.id);
        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                customer_email_status: "sent",
                customer_email_sent_at: new Date().toISOString()
            }
        }, `webhook_${eventId}_customer_email`);
    } else if (!customerEmail && latestSession.metadata?.customer_email_status !== "missing_customer_email") {
        await updateCheckoutSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                customer_email_status: "missing_customer_email"
            }
        }, `webhook_${eventId}_customer_missing`);
    }
}

async function webhookHandler(req, res) {
    if (req.method !== "POST") {
        return sendJson(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
    }

    try {
        const signature = req.headers["stripe-signature"];
        if (typeof signature !== "string") {
            return sendJson(res, 400, { error: "Missing Stripe signature." });
        }
        const rawBody = await readRawBody(req);
        const event = verifyWebhookEvent(rawBody, signature);
        if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
            await recordPaidOrder(event.data.object, event.id);
        }
        return sendJson(res, 200, { received: true });
    } catch (error) {
        console.error("Stripe webhook processing failed:", error.message);
        return sendJson(res, error.statusCode || 400, {
            error: "Webhook processing failed."
        });
    }
}

module.exports = webhookHandler;
module.exports.config = { api: { bodyParser: false } };
