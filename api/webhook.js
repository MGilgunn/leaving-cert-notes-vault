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

async function recordPaidOrder(session, eventId, dependencies = {}) {
    const retrieveSession = dependencies.retrieveSession || retrieveCheckoutSession;
    const updateSession = dependencies.updateSession || updateCheckoutSession;
    const sendOwner = dependencies.sendOwner || sendOwnerNotification;
    const sendCustomer = dependencies.sendCustomer || sendCustomerNotification;

    if (session.payment_status !== "paid") return;

    let latestSession = await retrieveSession(session.id);
    let emailFailures = [];
    const recordedAt = latestSession.metadata?.order_recorded_at || new Date().toISOString();

    if (latestSession.metadata?.order_status !== "paid") {
        await updateSession(session.id, {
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
        latestSession = await retrieveSession(session.id);
    }

    if (latestSession.metadata?.owner_email_status !== "sent") {
        let ownerSent = false;
        try {
            await sendOwner(latestSession, eventId);
            ownerSent = true;
        } catch (error) {
            const message = String(error.message || error).slice(0, 500);
            emailFailures.push(`owner: ${message}`);
            try {
                latestSession = await retrieveSession(session.id);
                await updateSession(session.id, {
                    metadata: {
                        ...(latestSession.metadata || {}),
                        owner_email_status: "failed",
                        owner_email_failed_at: new Date().toISOString(),
                        owner_email_error: message
                    }
                }, `webhook_${eventId}_owner_email_failed`);
            } catch (metadataError) {
                console.error("Could not record owner email failure:", metadataError.message);
            }
        }

        if (ownerSent) {
            try {
                latestSession = await retrieveSession(session.id);
                await updateSession(session.id, {
                    metadata: {
                        ...(latestSession.metadata || {}),
                        owner_email_status: "sent",
                        owner_email_sent_at: new Date().toISOString(),
                        owner_email_error: ""
                    }
                }, `webhook_${eventId}_owner_email`);
            } catch (metadataError) {
                emailFailures.push(`owner status update: ${String(metadataError.message || metadataError).slice(0, 500)}`);
            }
        }
    }

    latestSession = await retrieveSession(session.id);
    const customerEmail = latestSession.customer_details?.email;
    if (customerEmail && latestSession.metadata?.customer_email_status !== "sent") {
        let customerSent = false;
        try {
            await sendCustomer(latestSession, eventId);
            customerSent = true;
        } catch (error) {
            const message = String(error.message || error).slice(0, 500);
            emailFailures.push(`customer: ${message}`);
            try {
                latestSession = await retrieveSession(session.id);
                await updateSession(session.id, {
                    metadata: {
                        ...(latestSession.metadata || {}),
                        customer_email_status: "failed",
                        customer_email_failed_at: new Date().toISOString(),
                        customer_email_error: message
                    }
                }, `webhook_${eventId}_customer_email_failed`);
            } catch (metadataError) {
                console.error("Could not record customer email failure:", metadataError.message);
            }
        }

        if (customerSent) {
            try {
            latestSession = await retrieveSession(session.id);
            await updateSession(session.id, {
                metadata: {
                    ...(latestSession.metadata || {}),
                    customer_email_status: "sent",
                    customer_email_sent_at: new Date().toISOString(),
                    customer_email_error: ""
                }
            }, `webhook_${eventId}_customer_email`);
            } catch (metadataError) {
                emailFailures.push(`customer status update: ${String(metadataError.message || metadataError).slice(0, 500)}`);
            }
        }
    } else if (!customerEmail && latestSession.metadata?.customer_email_status !== "missing_customer_email") {
        await updateSession(session.id, {
            metadata: {
                ...(latestSession.metadata || {}),
                customer_email_status: "missing_customer_email"
            }
        }, `webhook_${eventId}_customer_missing`);
    }

    if (emailFailures.length > 0) {
        throw new Error(`Order email processing failed: ${emailFailures.join("; ")}`);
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
module.exports.recordPaidOrder = recordPaidOrder;
