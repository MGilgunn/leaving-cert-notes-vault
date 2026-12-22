const fs = require("fs");
const path = require("path");
const { verifyAccessToken } = require("../lib/stripe");
const { getProductByAccessFile } = require("../lib/catalog");

module.exports = async function deliverEssay(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Method not allowed." });
    }

    const authorization = req.headers.authorization || "";
    const bearerToken = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : "";
    const token = bearerToken || req.query?.token;
    const fileName = req.query?.file;

    let payload;
    try {
        payload = verifyAccessToken(token);
    } catch {
        return res.status(401).json({ error: "Access token is invalid or expired." });
    }

    const product = getProductByAccessFile(fileName);
    if (!product || !payload.productIds.includes(product.id)) {
        return res.status(403).json({ error: "This essay is not included in the purchase." });
    }

    const protectedRoot = path.join(process.cwd(), "protected", "essays");
    const filePath = path.join(protectedRoot, fileName);
    if (!filePath.startsWith(protectedRoot + path.sep)) {
        return res.status(403).json({ error: "Invalid essay path." });
    }

    try {
        const html = fs.readFileSync(filePath, "utf8");
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader(
            "Content-Security-Policy",
            "default-src 'none'; style-src 'unsafe-inline'; img-src data:"
        );
        return res.status(200).send(html);
    } catch (error) {
        console.error("Protected essay file read failed.", error);
        return res.status(500).json({ error: "The purchased essay could not be loaded." });
    }
};
