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

    assert.match(html, /Regional Geography Framework/);
    assert.match(html, /An Irish Region/);
    assert.match(html, /A European Region/);
    assert.match(html, /A Continental or Subcontinental Region/);
    assert.match(html, /Regional Change and Development/);
    assert.match(html, /<ol start="32">/);
    assert.match(html, /<h1>Leaving Cert Regional Geography<\/h1>/);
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
