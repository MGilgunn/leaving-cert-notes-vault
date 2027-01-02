const test = require("node:test");
const assert = require("node:assert/strict");
const { recordPaidOrder } = require("../api/webhook");

function createPaidSession(overrides = {}) {
    return {
        id: "cs_live_test123",
        payment_status: "paid",
        metadata: {
            order_status: "paid",
            delivery_charge_cents: "270",
            delivery_charge_quantity: "1",
            delivery_country: "IE"
        },
        customer_details: {
            name: "Aisling Murphy",
            email: "aisling@example.com"
        },
        ...overrides
    };
}

test("owner email failure does not prevent customer email", async () => {
    let session = createPaidSession();
    let customerCalls = 0;
    let capturedMetadata = null;
    const dependencies = {
        retrieveSession: async () => session,
        updateSession: async (_id, params) => {
            capturedMetadata = params.metadata;
            session = {
                ...session,
                metadata: { ...session.metadata, ...params.metadata }
            };
            return session;
        },
        sendOwner: async () => {
            throw new Error("Owner inbox unavailable");
        },
        sendCustomer: async () => {
            customerCalls += 1;
        }
    };

    await assert.rejects(
        () => recordPaidOrder(session, "evt_owner_fail", dependencies),
        /owner: Owner inbox unavailable/
    );

    assert.equal(customerCalls, 1);
    assert.equal(session.metadata.owner_email_status, "failed");
    assert.equal(session.metadata.owner_email_error, "Owner inbox unavailable");
    assert.equal(session.metadata.customer_email_status, "sent");
    assert.equal(capturedMetadata.customer_email_status, "sent");
});

test("customer email failure does not prevent successful owner email", async () => {
    let session = createPaidSession();
    const dependencies = {
        retrieveSession: async () => session,
        updateSession: async (_id, params) => {
            session = {
                ...session,
                metadata: { ...session.metadata, ...params.metadata }
            };
            return session;
        },
        sendOwner: async () => {},
        sendCustomer: async () => {
            throw new Error("Customer rejected");
        }
    };

    await assert.rejects(
        () => recordPaidOrder(session, "evt_customer_fail", dependencies),
        /customer: Customer rejected/
    );

    assert.equal(session.metadata.owner_email_status, "sent");
    assert.equal(session.metadata.customer_email_status, "failed");
    assert.equal(session.metadata.customer_email_error, "Customer rejected");
});

test("duplicate paid webhook does not resend completed emails", async () => {
    let session = createPaidSession({
        metadata: {
            order_status: "paid",
            owner_email_status: "sent",
            customer_email_status: "sent"
        }
    });
    let ownerCalls = 0;
    let customerCalls = 0;
    const dependencies = {
        retrieveSession: async () => session,
        updateSession: async () => session,
        sendOwner: async () => {
            ownerCalls += 1;
        },
        sendCustomer: async () => {
            customerCalls += 1;
        }
    };

    await recordPaidOrder(session, "evt_duplicate", dependencies);

    assert.equal(ownerCalls, 0);
    assert.equal(customerCalls, 0);
});
