const GEOGRAPHY_PRODUCTS = Object.freeze({
    "geo-physical": Object.freeze({
        id: "geo-physical",
        name: "Physical Geography – Leaving Cert Higher Level",
        priceId: "price_1UqyXeKEAvAlmSfWAbjaAwEm",
        currency: "eur",
        description: "Physical printed Geography revision booklet delivered by post",
        fulfillment: "physical",
        deliveryChargeCents: null
    })
});

// Bundle prices are intentionally absent until separately confirmed.
const GEOGRAPHY_BUNDLES = Object.freeze({});

function getProductById(productId) {
    return GEOGRAPHY_PRODUCTS[productId] || null;
}

module.exports = {
    GEOGRAPHY_PRODUCTS,
    GEOGRAPHY_BUNDLES,
    getProductById
};
