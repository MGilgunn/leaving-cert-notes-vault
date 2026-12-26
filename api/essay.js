const fs = require("fs");
const path = require("path");
const { verifyAccessToken } = require("../lib/stripe");
const { getProductByAccessFile } = require("../lib/catalog");

function jsonResponse(status, payload) {
    return Response.json(payload, { status });
}

module.exports = {
    async fetch(request) {
        if (request.method !== "GET") {
            return jsonResponse(405, { error: "Method not allowed." });
        }

        const url = new URL(request.url);
        const authorization = request.headers.get("authorization") || "";
        const bearerToken = authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : "";
        const token = bearerToken || url.searchParams.get("token");
        const fileName = url.searchParams.get("file");

        let payload;
        try {
            payload = verifyAccessToken(token);
        } catch {
            return jsonResponse(401, {
                error: "Access token is invalid or expired."
            });
        }

        const product = getProductByAccessFile(fileName);
        if (!product || !payload.productIds.includes(product.id)) {
            return jsonResponse(403, {
                error: "This essay is not included in the purchase."
            });
        }

        const protectedRoot = path.join(process.cwd(), "protected", "essays");
        const filePath = path.join(protectedRoot, fileName);
        if (!filePath.startsWith(protectedRoot + path.sep)) {
            return jsonResponse(403, { error: "Invalid essay path." });
        }

        try {
            const html = fs.readFileSync(filePath, "utf8");
            return new Response(html, {
                status: 200,
                headers: {
                    "Cache-Control": "private, no-store",
                    "Content-Type": "text/html; charset=utf-8",
                    "Content-Security-Policy":
                        "default-src 'none'; style-src 'unsafe-inline'; img-src data:"
                }
            });
        } catch (error) {
            console.error("Protected essay file read failed.", error);
            return jsonResponse(500, {
                error: "The purchased essay could not be loaded."
            });
        }
    }
};
