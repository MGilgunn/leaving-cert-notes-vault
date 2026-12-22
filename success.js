const statusElement = document.getElementById("paymentStatus");
const filesElement = document.getElementById("accessFiles");
const viewerElement = document.getElementById("essayViewer");
const frameElement = document.getElementById("essayFrame");

const sessionId = new URLSearchParams(window.location.search).get("session_id");

async function requestAccess(attempt = 0) {
    if (!sessionId) {
        statusElement.textContent = "The checkout session could not be found.";
        return;
    }

    try {
        const response = await fetch(
            `/api/access?session_id=${encodeURIComponent(sessionId)}`
        );

        if (response.status === 202 && attempt < 12) {
            statusElement.textContent = "Payment is confirmed. Preparing your access…";
            window.setTimeout(() => requestAccess(attempt + 1), 2000);
            return;
        }

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Access could not be verified.");
        }
        if (result.pending) {
            statusElement.textContent =
                "Access is still being prepared. Please refresh this page shortly.";
            return;
        }

        statusElement.textContent =
            "Payment verified. A Stripe receipt will be sent to your email.";
        filesElement.innerHTML = "";

        result.files.forEach((file) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "access-file-button";
            button.textContent = `Open ${file.name}`;
            button.addEventListener("click", async () => {
                statusElement.textContent = `Opening ${file.name}…`;
                try {
                    const essayResponse = await fetch(
                        `/api/essay?file=${encodeURIComponent(file.file)}`,
                        {
                            headers: {
                                Authorization: `Bearer ${result.token}`
                            }
                        }
                    );
                    if (!essayResponse.ok) {
                        const errorResult = await essayResponse.json();
                        throw new Error(
                            errorResult.error || "The purchased essay could not be opened."
                        );
                    }
                    const html = await essayResponse.text();
                    viewerElement.hidden = false;
                    frameElement.srcdoc = html;
                    statusElement.textContent =
                        "Payment verified. A Stripe receipt will be sent to your email.";
                } catch (error) {
                    statusElement.textContent = error.message;
                }
            });
            filesElement.appendChild(button);
        });
    } catch (error) {
        statusElement.textContent = error.message;
    }
}

requestAccess();
