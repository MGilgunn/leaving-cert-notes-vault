function sendJson(res, statusCode, payload, headers = {}) {
    res.statusCode = statusCode;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    for (const [name, value] of Object.entries(headers)) {
        res.setHeader(name, value);
    }
    res.end(JSON.stringify(payload));
}

async function readJsonBody(req, maxBytes = 32 * 1024) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes) {
            const error = new Error("Request body is too large.");
            error.statusCode = 413;
            throw error;
        }
        chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks).toString("utf8");
    try {
        return raw ? JSON.parse(raw) : {};
    } catch {
        const error = new Error("Request body must be valid JSON.");
        error.statusCode = 400;
        throw error;
    }
}

async function readRawBody(req, maxBytes = 1024 * 1024) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes) {
            const error = new Error("Request body is too large.");
            error.statusCode = 413;
            throw error;
        }
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

module.exports = { sendJson, readJsonBody, readRawBody };
