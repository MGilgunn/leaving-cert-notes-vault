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

test("Geoecology has exactly two titled essays and remains Coming Soon", () => {
    const script = fs.readFileSync("script.js", "utf8");
    const html = fs.readFileSync("products/geoecology.html", "utf8");

    assert.match(script, /id:\s*"geo-geoecology"/);
    assert.match(script, /price:\s*15/);
    assert.match(script, /status:\s*"COMING SOON"/);
    assert.match(script, /detailUrl:\s*"products\/geoecology\.html"/);
    assert.match(html, /<h3>The Tropical Rainforest Biome<\/h3>/);
    assert.match(html, /<h3>Human Impact on the Tropical Rainforest<\/h3>/);
    assert.equal((html.match(/<div class="regional-essay-grid">[\s\S]*?<\/div>/)[0].match(/<article>/g) || []).length, 2);
    assert.doesNotMatch(html, /<ol[\s>]/);
});

test("Geoecology preview uses the exact two essay titles", () => {
    const script = fs.readFileSync("script.js", "utf8");

    assert.match(script, /product\.id === "geo-geoecology"/);
    assert.match(script, /<p>The Tropical Rainforest Biome<\/p>/);
    assert.match(script, /<p>Human Impact on the Tropical Rainforest<\/p>/);
});

test("Geoecology modal includes detailed descriptions and sales section", () => {
    const html = fs.readFileSync("products/geoecology.html", "utf8");

    assert.match(html, /climate and climatic characteristics/);
    assert.match(html, /soil development and nutrient cycling/);
    assert.match(html, /vegetation structure and adaptation/);
    assert.match(html, /Tropical rainforest climate graphs/);
    assert.match(html, /Soil profiles and nutrient cycling diagrams/);
    assert.match(html, /Vegetation structure and stratification/);
    assert.match(html, /Relationships between climate, soils and vegetation/);
    assert.match(html, /Commercial logging and deforestation/);
    assert.match(html, /Agricultural expansion and cattle ranching/);
    assert.match(html, /Mining and other human exploitation/);
    assert.match(html, /Biodiversity loss, soil degradation, environmental consequences and conservation/);
    assert.match(html, /Deforestation and land-use change diagrams/);
    assert.match(html, /Human impacts on ecosystem graphs/);
    assert.match(html, /Environmental consequence summaries/);
    assert.match(html, /Conservation and sustainable management visual explanations/);
    assert.match(html, /Learn visually\. Understand deeply\. Score better\./);
    assert.match(html, /Multiple diagrams and graphs/);
    assert.match(html, /Easier learning/);
    assert.match(html, /Stronger exam technique/);
    assert.match(html, /Your focused Geoecology revision starts here\./);
});

test("Geoecology modal has responsive hero and sales styles", () => {
    const css = fs.readFileSync("style.css", "utf8");

    assert.match(css, /\.geoecology-preview-hero\s*\{/);
    assert.match(css, /\.geoecology-sales\s*\{/);
    assert.match(css, /\.geoecology-benefits\s*\{/);
    assert.match(css, /@media \(max-width: 680px\)/);
});
