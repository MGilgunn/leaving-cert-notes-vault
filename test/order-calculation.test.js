const test = require("node:test");
const assert = require("node:assert/strict");
const { buildCheckoutLineItems } = require("../lib/order-calculation");

const getProductById = (id) => id === "geo-physical"
    ? { priceId: "price_test_physical", unitAmountCents: 2500 }
    : null;

test("one booklet includes a single 270-cent delivery line", () => {
    const result = buildCheckoutLineItems(
        new Map([["geo-physical", 1]]),
        getProductById
    );

    assert.equal(result.bookletAmountCents, 2500);
    assert.equal(result.deliveryChargeCents, 270);
    assert.equal(result.orderTotalCents, 2770);
    assert.equal(result.lineItems.length, 2);
    assert.deepEqual(result.lineItems[1].price_data, {
        currency: "eur",
        unit_amount: 270,
        product_data: { name: "Republic of Ireland delivery" }
    });
    assert.equal(result.lineItems[1].quantity, 1);
});

test("delivery is charged once for multiple booklets", () => {
    const result = buildCheckoutLineItems(
        new Map([["geo-physical", 5]]),
        getProductById
    );

    assert.equal(result.bookletAmountCents, 12500);
    assert.equal(result.orderTotalCents, 12770);
    assert.equal(result.lineItems.length, 2);
    assert.equal(result.lineItems[0].quantity, 5);
    assert.equal(result.lineItems[1].quantity, 1);
});

test("ten booklets produce a 25270-cent order total", () => {
    const result = buildCheckoutLineItems(
        new Map([["geo-physical", 10]]),
        getProductById
    );

    assert.equal(result.bookletAmountCents, 25000);
    assert.equal(result.orderTotalCents, 25270);
    assert.equal(result.lineItems[1].quantity, 1);
});
