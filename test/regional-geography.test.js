const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("Regional Geography card is Ready with an €25 price and information link", () => {
    const script = fs.readFileSync("script.js", "utf8");

    assert.match(script, /id:\s*"geo-regional"/);
    assert.match(script, /title:\s*"Regional Geography"/);
    assert.match(script, /price:\s*25/);
    assert.match(script, /status:\s*"READY"/);
    assert.match(script, /detailUrl:\s*"products\/regional-geography\.html"/);
});

test("Regional Geography modal contains organised essay titles", () => {
    const html = fs.readFileSync("products/regional-geography.html", "utf8");

    assert.match(html, /12 selected Regional Geography essays/);
    assert.match(html, /Irish Regional Case Studies/);
    assert.match(html, /European Regions/);
    assert.match(html, /Continental and Wider World Regions/);
    assert.match(html, /<ol start="9">/);
    assert.match(html, /<h1>Leaving Cert Regional Geography<\/h1>/);
});

test("Regional prediction does not publish invented examination records", () => {
    const html = fs.readFileSync("products/regional-geography.html", "utf8");

    assert.match(html, /2009–2026 EXAMINATION ANALYSIS/);
    assert.match(html, /Prediction model not published/);
    assert.match(html, /complete 2009–2026 SEC Regional Geography/);
});

test("Regional product uses the shared in-page modal behavior", () => {
    const script = fs.readFileSync("script.js", "utf8");
    const html = fs.readFileSync("index.html", "utf8");

    assert.match(script, /View \$\{product\.title\} product information/);
    assert.match(script, /openProductInfo\(button\.dataset\.productInfo\)/);
    assert.match(html, /id="productInfoDialog"/);
});

test("Regional Geography layout includes desktop and mobile styles", () => {
    const css = fs.readFileSync("style.css", "utf8");

    assert.match(css, /\.regional-essay-grid\s*\{/);
    assert.match(css, /grid-template-columns:\s*repeat\(2,\s*1fr\)/);
    assert.match(css, /@media \(max-width: 680px\)/);
    assert.match(css, /\.regional-essay-grid\s*\{\s*grid-template-columns:\s*1fr;/);
});
