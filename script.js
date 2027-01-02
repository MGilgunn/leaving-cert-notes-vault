const products = [
    {
        id: "geo-physical",
        subject: "Geography",
        type: "individual",
        title: "Physical Geography",
        price: 25,
        image: "images/geography-preview.svg",
        description: "Complete revision notes for the Physical Geography topic.",
        topics: [],
        status: "READY",
        detailUrl: "products/physical-geography.html"
    },
    {
        id: "geo-human",
        subject: "Geography",
        type: "individual",
        title: "Human Geography",
        price: 25,
        image: "images/geography-preview.svg",
        description: "Complete revision notes for the Human Geography topic.",
        status: "COMING SOON",
        comingSoon: true,
        topics: ["Population", "Settlement", "Urban change", "Migration"]
    },
    {
        id: "geo-regional",
        subject: "Geography",
        type: "individual",
        title: "Regional Geography",
        price: 25,
        image: "images/geography-preview.svg",
        description: "Complete revision notes for Regional Geography.",
        status: "READY",
        comingSoon: true,
        topics: ["Irish regions", "European regions", "Continental and subcontinental regions", "Regional development"],
        detailUrl: "products/regional-geography.html"
    },
    {
        id: "geo-geoecology",
        subject: "Geography",
        type: "individual",
        title: "Geoecology",
        price: 15,
        image: "images/geography-preview.svg",
        description: "A focused, lower-cost Geoecology revision pack.",
        status: "COMING SOON",
        comingSoon: true,
        topics: ["Tropical rainforest biome", "Human impact on the tropical rainforest"],
        detailUrl: "products/geoecology.html"
    },
    {
        id: "geo-package-physical-human",
        subject: "Geography",
        type: "bundle",
        title: "Physical + Human Geography",
        price: null,
        status: "COMING SOON",
        comingSoon: true,
        pricingPending: true,
        image: "images/geography-preview.svg",
        description: "A two-pack combination for Physical and Human Geography.",
        topics: ["Complete Physical Geography notes", "Complete Human Geography notes"]
    },
    {
        id: "geo-package-physical-regional",
        subject: "Geography",
        type: "bundle",
        title: "Physical + Regional Geography",
        price: null,
        status: "COMING SOON",
        comingSoon: true,
        pricingPending: true,
        image: "images/geography-preview.svg",
        description: "A two-pack combination for Physical and Regional Geography.",
        topics: ["Complete Physical Geography notes", "Complete Regional Geography notes"]
    },
    {
        id: "geo-package-human-regional",
        subject: "Geography",
        type: "bundle",
        title: "Human + Regional Geography",
        price: null,
        status: "COMING SOON",
        comingSoon: true,
        pricingPending: true,
        image: "images/geography-preview.svg",
        description: "A two-pack combination for Human and Regional Geography.",
        topics: ["Complete Human Geography notes", "Complete Regional Geography notes"]
    },
    {
        id: "geo-package-essay-ecology",
        subject: "Geography",
        type: "bundle",
        title: "Geography Essay and Ecology Pack",
        price: null,
        status: "COMING SOON",
        comingSoon: true,
        pricingPending: true,
        image: "images/geography-preview.svg",
        description: "Distinct essay preparation resources alongside complete Geoecology notes.",
        topics: ["Complete Geoecology notes", "Geoecology essay plans", "Regional Geography essay preparation", "Relevant case studies and examples"]
    },
    {
        id: "geo-package-complete",
        subject: "Geography",
        type: "bundle",
        title: "Complete Geography Collection",
        price: null,
        status: "COMING SOON",
        comingSoon: true,
        pricingPending: true,
        featured: true,
        image: "images/geography-preview.svg",
        description: "The complete proposed Geography collection in one package.",
        topics: ["Physical Geography", "Human Geography", "Regional Geography", "Geoecology"]
    },
    {
        id: "business-core",
        subject: "Business",
        title: "Business Core Topics Pack",
        price: null,
        image: "images/business-preview.svg",
        status: "COMING SOON",
        comingSoon: true
    },
    {
        id: "business-exam",
        subject: "Business",
        title: "Business Exam Technique Pack",
        price: null,
        image: "images/business-preview.svg",
        description: "Exam technique guidance with the complete All Abbreviations page.",
        topics: ["All Abbreviations page"],
        status: "COMING SOON",
        comingSoon: true
    },
    {
        id: "accounting-core",
        subject: "Accounting",
        title: "Accounting Fundamentals Pack",
        price: null,
        image: "images/accounting-preview.svg",
        status: "COMING SOON",
        comingSoon: true
    },
    {
        id: "accounting-practice",
        subject: "Accounting",
        title: "Accounting Practice & Solutions",
        price: null,
        image: "images/accounting-preview.svg",
        status: "COMING SOON",
        comingSoon: true
    }
];

let cart = [];

try {
    const savedCart = JSON.parse(localStorage.getItem("lc-notes-vault-cart") || "[]");
    cart = Array.isArray(savedCart)
        ? savedCart.filter((item) =>
            item &&
            products.some((product) =>
                product.id === item.id && Number.isFinite(product.price) && !product.comingSoon
            ) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        )
        : [];
} catch (error) {
    console.warn("The saved basket could not be read.", error);
    cart = [];
}

const productGrid = document.getElementById("productGrid");
const geographyIndividuals = document.getElementById("geographyIndividuals");
const geographyBundles = document.getElementById("geographyBundles");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: "EUR"
    }).format(value);
}

function renderProducts(subject = "All") {
    const visibleProducts = subject === "All"
        ? products.filter((product) => product.subject !== "Geography")
        : products.filter((product) => product.subject === subject && product.subject !== "Geography");

    if (!visibleProducts.length) {
        productGrid.innerHTML = '<p class="empty-products">No notes are available for this subject yet.</p>';
        return;
    }

    productGrid.innerHTML = visibleProducts.map((product) => `
        <article class="product-card">
            <div class="product-preview">
                <img src="${product.image}" alt="Blurred preview of ${product.title}">
                <span class="preview-label">${product.status || "PREVIEW"}</span>
            </div>
            <div class="product-info">
                <span class="product-subject">${product.subject}</span>
                <h3>${product.title}</h3>
                ${product.description ? `<p class="product-description">${product.description}</p>` : ""}
                ${product.topics ? `<ul class="topic-list">${product.topics.map((topic) => `<li>${topic}</li>`).join("")}</ul>` : ""}
                <div class="product-meta">
                    ${product.comingSoon
                        ? `<span class="price">Coming soon</span><button class="add-button" type="button" disabled>Coming soon</button>`
                        : `<span class="price">${formatCurrency(product.price)}</span><button class="add-button" type="button" data-add="${product.id}">Add to basket</button>`}
                </div>
            </div>
        </article>
    `).join("");

    productGrid.querySelectorAll("[data-add]").forEach((button) => {
        button.addEventListener("click", () => addToCart(button.dataset.add));
    });
}

function renderGeographyProducts() {
    const geographyProducts = products.filter((product) => product.subject === "Geography");
    const individuals = geographyProducts.filter((product) => product.type === "individual");
    const bundles = geographyProducts.filter((product) => product.type === "bundle");

    geographyIndividuals.innerHTML = individuals.map(createGeographyCard).join("");
    geographyBundles.innerHTML = bundles.map(createGeographyCard).join("");

    document.querySelectorAll("[data-geography-add]").forEach((button) => {
        button.addEventListener("click", () => addToCart(button.dataset.geographyAdd));
    });
    document.querySelectorAll("[data-product-info]").forEach((button) => {
        button.addEventListener("click", () => openProductInfo(button.dataset.productInfo));
    });
}

function createGeographyCard(product) {
    const featured = product.featured ? '<span class="featured-label">FEATURED PACKAGE</span>' : "";
    const savings = product.saving
        ? `<p class="savings">Individual value ${formatCurrency(product.individualValue)} · Save ${formatCurrency(product.saving)}</p>`
        : "";
    const topics = product.topics.length
        ? `<ul class="topic-list">${product.topics.map((topic) => `<li>${topic}</li>`).join("")}</ul>`
        : "";
    const status = product.status || "IN DEVELOPMENT";
    const priceLabel = Number.isFinite(product.price)
        ? formatCurrency(product.price)
        : "Coming soon";
    const addButton = Number.isFinite(product.price) && !product.comingSoon
        ? `<button class="add-button" type="button" data-geography-add="${product.id}">
               Add to basket
           </button>`
        : `<button class="add-button" type="button" disabled>Coming soon</button>`;
    const infoButton = product.detailUrl
        ? `<button class="preview-link" type="button" data-product-info="${product.detailUrl}">
               View ${product.title} product information →
           </button>`
        : "";
    const previewImage = product.id === "geo-physical"
        ? `<div class="revision-sheet-preview" aria-label="Preview of Physical Geography revision booklet topics">
               <div class="revision-sheet-header">
                   <span>LC NOTES VAULT</span>
                   <strong>PHYSICAL GEOGRAPHY</strong>
                   <small>Revision sheet preview</small>
               </div>
               <div class="revision-sheet-list">
                   <div><span>01</span><p>Theory of plate tectonics</p></div>
                   <div><span>02</span><p>Plate boundaries and volcanic activity</p></div>
                   <div><span>03</span><p>Earthquakes and volcanic prediction</p></div>
                   <div><span>04</span><p>Folding and faulting</p></div>
                   <div><span>05</span><p>Rocks and distinctive landscapes</p></div>
                   <div><span>06</span><p>Weathering and karst landscapes</p></div>
                   <div><span>07</span><p>Geothermal energy in Iceland</p></div>
                   <div><span>08</span><p>Coastal erosion and deposition</p></div>
               </div>
           </div>`
        : product.id === "geo-regional"
        ? `<div class="revision-sheet-preview" aria-label="Preview of Regional Geography revision booklet topics">
               <div class="revision-sheet-header">
                   <span>LC NOTES VAULT</span>
                   <strong>REGIONAL GEOGRAPHY</strong>
                   <small>Revision sheet preview</small>
               </div>
               <div class="revision-sheet-list">
                   <div><span>01</span><p>Physical and human characteristics of an Irish region</p></div>
                   <div><span>02</span><p>Population, settlement and urban development</p></div>
                   <div><span>03</span><p>Economic activity and Irish regional disparities</p></div>
                   <div><span>04</span><p>European region: population and economic change</p></div>
                   <div><span>05</span><p>EU regional development and core–periphery contrasts</p></div>
                   <div><span>06</span><p>Population and industry in a continental region</p></div>
                   <div><span>07</span><p>Transport and urban development in a wider world region</p></div>
                   <div><span>08</span><p>Comparative regional development</p></div>
               </div>
           </div>`
        : product.id === "geo-geoecology"
        ? `<div class="revision-sheet-preview" aria-label="Preview of Geoecology revision booklet topics">
               <div class="revision-sheet-header">
                   <span>LC NOTES VAULT</span>
                   <strong>GEOECOLOGY</strong>
                   <small>Revision sheet preview</small>
               </div>
               <div class="revision-sheet-list">
                   <div><span>01</span><p>The Tropical Rainforest Biome</p></div>
                   <div><span>02</span><p>Human Impact on the Tropical Rainforest</p></div>
               </div>
           </div>`
        : `<img src="${product.image}" alt="Preview of ${product.title}">`;

    return `
        <article class="product-card geography-card ${product.featured ? "featured-card" : ""}">
            <div class="product-preview">
                ${previewImage}
                ${featured}
                <span class="preview-label">${status}</span>
            </div>
            <div class="product-info">
                <span class="product-subject">${product.type === "bundle" ? "Geography package" : "Individual topic pack"}</span>
                <h3>${product.title}</h3>
                <p class="product-description">${product.description}</p>
                ${topics}
                ${infoButton}
                ${savings}
                <div class="product-meta">
                    <span class="price">${priceLabel}</span>
                    ${addButton}
                </div>
            </div>
        </article>
    `;
}

function filterProducts(subject) {
    renderProducts(subject);

    document.querySelectorAll(".filter").forEach((button) => {
        button.classList.toggle("active", button.textContent.trim() === subject);
    });

    document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
}

function saveCart() {
    localStorage.setItem("lc-notes-vault-cart", JSON.stringify(cart));
}

function addToCart(productId) {
    const product = products.find((entry) => entry.id === productId);
    if (!product || product.comingSoon || !Number.isFinite(product.price)) {
        return;
    }

    const existingItem = cart.find((item) => item.id === productId);
    if (existingItem) {
        if (existingItem.quantity >= 10) {
            alert("You can order a maximum of 10 copies at a time.");
            return;
        }
        existingItem.quantity += 1;
    } else {
        cart.push({ id: productId, quantity: 1 });
    }

    saveCart();
    renderCart();
    openCart();
}

function changeQuantity(productId, amount) {
    const item = cart.find((entry) => entry.id === productId);
    if (!item) return;

    if (amount > 0 && item.quantity >= 10) {
        alert("You can order a maximum of 10 copies at a time.");
        return;
    }
    item.quantity += amount;
    if (item.quantity <= 0) {
        cart = cart.filter((entry) => entry.id !== productId);
    }

    saveCart();
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter((item) => item.id !== productId);
    saveCart();
    renderCart();
}

function renderCart() {
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const total = cart.reduce((sum, item) => {
        const product = products.find((entry) => entry.id === item.id);
        return sum + (product ? product.price * item.quantity : 0);
    }, 0);

    cartCount.textContent = itemCount;
    cartTotal.textContent = formatCurrency(total);

    if (!cart.length) {
        cartItems.innerHTML = '<p class="empty-cart">Your basket is currently empty.</p>';
        return;
    }

    cartItems.innerHTML = cart.map((item) => {
        const product = products.find((entry) => entry.id === item.id);
        if (!product) return "";

        return `
            <article class="cart-item">
                <img src="${product.image}" alt="">
                <div>
                    <h3>${product.title}</h3>
                    <p>${formatCurrency(product.price)} each</p>
                    <div class="cart-item-actions">
                        <button class="quantity-button" type="button" data-decrease="${product.id}" aria-label="Decrease quantity">−</button>
                        <span>${item.quantity}</span>
                        <button class="quantity-button" type="button" data-increase="${product.id}" aria-label="Increase quantity">+</button>
                        <button class="remove-button" type="button" data-remove="${product.id}">Remove</button>
                    </div>
                </div>
                <span class="cart-item-price">${formatCurrency(product.price * item.quantity)}</span>
            </article>
        `;
    }).join("");

    cartItems.querySelectorAll("[data-decrease]").forEach((button) => {
        button.addEventListener("click", () => changeQuantity(button.dataset.decrease, -1));
    });
    cartItems.querySelectorAll("[data-increase]").forEach((button) => {
        button.addEventListener("click", () => changeQuantity(button.dataset.increase, 1));
    });
    cartItems.querySelectorAll("[data-remove]").forEach((button) => {
        button.addEventListener("click", () => removeFromCart(button.dataset.remove));
    });
}

function openCart() {
    cartDrawer.classList.add("open");
    cartOverlay.classList.add("visible");
    document.body.classList.add("cart-open");
}

function closeCart() {
    cartDrawer.classList.remove("open");
    cartOverlay.classList.remove("visible");
    document.body.classList.remove("cart-open");
}

async function openProductInfo(productUrl) {
    const dialog = document.getElementById("productInfoDialog");
    const content = document.getElementById("productInfoContent");
    content.innerHTML = "<p>Loading product information…</p>";
    dialog.showModal();

    try {
        const response = await fetch(productUrl);
        if (!response.ok) {
            throw new Error("Product information could not be loaded.");
        }
        const html = await response.text();
        const parsed = new DOMParser().parseFromString(html, "text/html");
        const main = parsed.querySelector("main");
        content.innerHTML = main ? main.innerHTML : "<p>Product information is unavailable.</p>";
    } catch (error) {
        content.innerHTML = `<p>${error.message}</p>`;
    }
}

function toggleCart() {
    if (cartDrawer.classList.contains("open")) {
        closeCart();
    } else {
        openCart();
    }
}

function toggleMenu() {
    document.getElementById("navLinks").classList.toggle("open");
}

async function checkout() {
    if (!cart.length) {
        alert("Your basket is empty.");
        return;
    }

    const supportedItems = cart.filter((item) => item.id === "geo-physical");
    if (!supportedItems.length || supportedItems.length !== cart.length) {
        alert("Only the Physical Geography printed booklet is available to order at the moment. Please refresh your basket.");
        return;
    }

    const checkoutButton = document.querySelector(".checkout-button");
    checkoutButton.disabled = true;
    checkoutButton.textContent = "Starting checkout…";

    try {
        const response = await fetch("/api/create-checkout-session", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ items: supportedItems })
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Checkout could not be started.");
        }
        window.location.assign(result.url);
    } catch (error) {
        alert(error.message);
    } finally {
        checkoutButton.disabled = false;
        checkoutButton.textContent = "Continue to checkout →";
    }
}

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeCart();
        document.getElementById("navLinks").classList.remove("open");
    }
});

const requestedAdd = new URLSearchParams(window.location.search).get("add");
if (requestedAdd && products.some((product) => product.id === requestedAdd && !product.comingSoon && Number.isFinite(product.price))) {
    addToCart(requestedAdd);
    window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash}`);
}

renderProducts();
renderGeographyProducts();
renderCart();
