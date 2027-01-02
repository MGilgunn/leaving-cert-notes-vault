function buildCheckoutLineItems(quantities, getProductById) {
    const lineItems = [];
    let bookletAmountCents = 0;

    for (const [productId, quantity] of quantities.entries()) {
        const product = getProductById(productId);
        if (!product) {
            throw new Error("This product is not available for checkout.");
        }
        lineItems.push({ quantity, price: product.priceId });
        bookletAmountCents += product.unitAmountCents * quantity;
    }

    const deliveryChargeCents = 270;
    lineItems.push({
        quantity: 1,
        price_data: {
            currency: "eur",
            unit_amount: deliveryChargeCents,
            product_data: {
                name: "Republic of Ireland delivery"
            }
        }
    });

    return {
        lineItems,
        bookletAmountCents,
        deliveryChargeCents,
        orderTotalCents: bookletAmountCents + deliveryChargeCents
    };
}

module.exports = { buildCheckoutLineItems };
