const GEOGRAPHY_PRODUCTS = Object.freeze({
    "geo-physical": Object.freeze({
        id: "geo-physical",
        name: "Physical Geography",
        unitAmount: 2500,
        currency: "eur",
        description: "Complete Physical Geography essay collection",
        accessFile: "geo-physical.html",
        deliveryChargeCents: null
    }),
    "geo-human": Object.freeze({
        id: "geo-human",
        name: "Human Geography",
        unitAmount: 2500,
        currency: "eur",
        description: "Complete Human Geography essay collection",
        accessFile: "geo-human.html",
        deliveryChargeCents: null
    }),
    "geo-regional": Object.freeze({
        id: "geo-regional",
        name: "Regional Geography",
        unitAmount: 2500,
        currency: "eur",
        description: "Complete Regional Geography essay collection",
        accessFile: "geo-regional.html",
        deliveryChargeCents: null
    }),
    "geo-geoecology": Object.freeze({
        id: "geo-geoecology",
        name: "Geoecology",
        unitAmount: 1500,
        currency: "eur",
        description: "Complete Geoecology essay collection",
        accessFile: "geo-geoecology.html",
        deliveryChargeCents: null
    })
});

// Bundle prices are intentionally absent until separately confirmed.
const GEOGRAPHY_BUNDLES = Object.freeze({});

function getProductById(productId) {
    return GEOGRAPHY_PRODUCTS[productId] || null;
}

function getProductByAccessFile(fileName) {
    return Object.values(GEOGRAPHY_PRODUCTS).find(
        (product) => product.accessFile === fileName
    ) || null;
}

module.exports = {
    GEOGRAPHY_PRODUCTS,
    GEOGRAPHY_BUNDLES,
    getProductById,
    getProductByAccessFile
};
