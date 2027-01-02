const test = require("node:test");
const assert = require("node:assert/strict");
const {
    buildCustomerEmail,
    buildOwnerEmail,
    sendCustomerNotification,
    getLineItems
} = require("../lib/email");

function createSession(overrides = {}) {
    return {
        id: "cs_live_test123",
        payment_status: "paid",
        amount_total: 2770,
        currency: "eur",
        customer_details: {
            name: "Aisling Murphy",
            email: "aisling@example.com"
        },
        shipping_details: {
            name: "Aisling Murphy",
            address: {
                line1: "1 Main Street",
                city: "Dublin",
                postal_code: "D01 X2P3",
                country: "IE"
            }
        },
        metadata: {
            delivery_charge_cents: "270",
            delivery_charge_quantity: "1"
        },
        line_items: {
            data: [
                {
                    quantity: 1,
                    description: "Physical Geography booklet",
                    amount_total: 2500,
                    currency: "eur"
                },
                {
                    quantity: 1,
                    description: "Republic of Ireland delivery",
                    amount_total: 270,
                    currency: "eur"
                }
            ]
        },
        ...overrides
    };
}

test("customer email includes booklet, delivery and total", () => {
    const email = buildCustomerEmail(createSession());

    assert.equal(email.subject, "Your LC Notes Vault order is confirmed");
    assert.match(email.html, /Physical Geography booklet/);
    assert.match(email.html, /Republic of Ireland delivery/);
    assert.match(email.html, /€2\.70/);
    assert.match(email.html, /€27\.70/);
    assert.match(email.html, /cs_live_test123/);
});

test("owner email includes customer and delivery details", () => {
    const email = buildOwnerEmail(createSession());

    assert.match(email.html, /Aisling Murphy/);
    assert.match(email.html, /aisling@example\.com/);
    assert.match(email.html, /1 Main Street/);
    assert.match(email.html, /Republic of Ireland delivery/);
    assert.match(email.html, /€27\.70/);
});

test("delivery line is not duplicated in item rows", () => {
    const items = getLineItems(createSession());

    assert.equal(items.length, 1);
    assert.equal(items[0].description, "Physical Geography booklet");
});

test("customer notification handles a missing email", async () => {
    const session = createSession({
        customer_details: { name: "Aisling Murphy", email: null }
    });

    assert.equal(await sendCustomerNotification(session, "evt_test"), null);
});

test("customer notification sends to Resend and propagates API errors", async (t) => {
    const originalApiKey = process.env.RESEND_API_KEY;
    const originalFrom = process.env.RESEND_FROM_EMAIL;
    const originalFetch = global.fetch;
    process.env.RESEND_API_KEY = "test-api-key";
    process.env.RESEND_FROM_EMAIL = "orders@leavingcertnotesvault.ie";

    t.after(() => {
        if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = originalApiKey;
        if (originalFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
        else process.env.RESEND_FROM_EMAIL = originalFrom;
        global.fetch = originalFetch;
    });

    global.fetch = async (_url, options) => {
        const body = JSON.parse(options.body);
        assert.equal(body.to[0], "aisling@example.com");
        assert.equal(options.headers["Idempotency-Key"], "customer_evt_test");
        return {
            ok: true,
            json: async () => ({ id: "email_123" })
        };
    };

    assert.equal(
        (await sendCustomerNotification(createSession(), "evt_test")).id,
        "email_123"
    );

    global.fetch = async () => ({
        ok: false,
        json: async () => ({ message: "Resend rejected the sender" })
    });

    await assert.rejects(
        () => sendCustomerNotification(createSession(), "evt_test"),
        /Resend rejected the sender/
    );
});
