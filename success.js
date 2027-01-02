const statusElement = document.getElementById("paymentStatus");
const summaryElement = document.getElementById("orderSummary");

const sessionId = new URLSearchParams(window.location.search).get("session_id");

async function requestOrderStatus(attempt = 0) {
    if (!sessionId) {
        statusElement.textContent = "The checkout session could not be found.";
        return;
    }

    try {
        const response = await fetch(
            `/api/order-status?session_id=${encodeURIComponent(sessionId)}`
        );

        if (response.status === 202 && attempt < 12) {
            statusElement.textContent = "Payment is confirmed. Preparing your order…";
            window.setTimeout(() => requestOrderStatus(attempt + 1), 2000);
            return;
        }

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Order status could not be verified.");
        }
        if (result.pending) {
            statusElement.textContent =
                "Your order is still being prepared. Please refresh this page shortly.";
            return;
        }

        statusElement.textContent =
            result.customer_email_status === "sent"
                ? "Payment verified. Your order confirmation email has been sent."
                : result.customer_email_status === "failed"
                    ? "Payment verified. Your confirmation email could not be sent; please contact us if it does not arrive."
                    : "Payment verified. Preparing your order confirmation email…";
        summaryElement.innerHTML = `
            <strong>${result.product}</strong>
            <span>Quantity: ${result.quantity}</span>
            <span>Delivery: ${formatCurrency(result.delivery_charge_cents, result.currency)}</span>
            <span>Amount: ${formatCurrency(result.amount_total, result.currency)}</span>
            <span>Fulfilment: Printed booklet delivered by post</span>
        `;
    } catch (error) {
        statusElement.textContent = error.message;
    }
}

function formatCurrency(amount, currency) {
    return new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: currency.toUpperCase()
    }).format(amount / 100);
}

requestOrderStatus();
