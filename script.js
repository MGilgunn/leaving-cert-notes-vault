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
        topics: ["European regions", "Irish regions", "Regional development", "Case studies"]
    },
    {
        id: "geo-geoecology",
        subject: "Geography",
        type: "individual",
        title: "Geoecology",
        price: 15,
        image: "images/geography-preview.svg",
        description: "A focused, lower-cost Geoecology revision pack.",
        topics: ["Soils", "Biomes", "Human impact", "Exam examples"]
    },
    {
        id: "geo-package-physical-human",
        subject: "Geography",
        type: "bundle",
        title: "Physical + Human Geography",
        price: null,
        status: "PRICING PENDING",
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
        status: "PRICING PENDING",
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
        status: "PRICING PENDING",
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
        status: "PRICING PENDING",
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
        status: "PRICING PENDING",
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
        price: 16.99,
        image: "images/business-preview.svg"
    },
    {
        id: "business-exam",
        subject: "Business",
        title: "Business Exam Technique Pack",
        price: 16,
        image: "images/business-preview.svg",
        description: "Exam technique guidance with the complete All Abbreviations page.",
        topics: ["All Abbreviations page"]
    },
    {
        id: "accounting-core",
        subject: "Accounting",
        title: "Accounting Fundamentals Pack",
        price: 16.99,
        image: "images/accounting-preview.svg"
    },
    {
        id: "accounting-practice",
        subject: "Accounting",
        title: "Accounting Practice & Solutions",
        price: 18.99,
        image: "images/accounting-preview.svg"
    }
];

let cart = [];

try {
    const savedCart = JSON.parse(localStorage.getItem("lc-notes-vault-cart") || "[]");
    cart = Array.isArray(savedCart)
        ? savedCart.filter((item) =>
            item &&
            products.some((product) =>
                product.id === item.id && Number.isFinite(product.price)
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
                <span class="preview-label">PREVIEW</span>
            </div>
            <div class="product-info">
                <span class="product-subject">${product.subject}</span>
                <h3>${product.title}</h3>
                ${product.description ? `<p class="product-description">${product.description}</p>` : ""}
                ${product.topics ? `<ul class="topic-list">${product.topics.map((topic) => `<li>${topic}</li>`).join("")}</ul>` : ""}
                <div class="product-meta">
                    <span class="price">${formatCurrency(product.price)}</span>
                    <button class="add-button" type="button" data-add="${product.id}">
                        Add to basket
                    </button>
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
}

function createGeographyCard(product) {
    const featured = product.featured ? '<span class="featured-label">FEATURED PACKAGE</span>' : "";
    const savings = product.saving
        ? `<p class="savings">Individual value ${formatCurrency(product.individualValue)} · Save ${formatCurrency(product.saving)}</p>`
        : "";
    const topics = product.topics.length
        ? `<ul class="topic-list">${product.topics.map((topic) => `<li>${topic}</li>`).join("")}</ul>`
        : "";
    const previewLink = product.detailUrl
        ? `<a class="preview-link" href="${product.detailUrl}">View Physical Geography essay information →</a>`
        : "";
    const status = product.status || "IN DEVELOPMENT";
    const priceLabel = Number.isFinite(product.price)
        ? formatCurrency(product.price)
        : "Pricing pending";
    const addButton = Number.isFinite(product.price)
        ? `<button class="add-button" type="button" data-geography-add="${product.id}">
               Add to basket
           </button>`
        : `<button class="add-button" type="button" disabled>Pricing pending</button>`;

    return `
        <article class="product-card geography-card ${product.featured ? "featured-card" : ""}">
            <div class="product-preview">
                <img src="${product.image}" alt="Blurred preview of ${product.title}">
                ${featured}
                <span class="preview-label">${status}</span>
            </div>
            <div class="product-info">
                <span class="product-subject">${product.type === "bundle" ? "Geography package" : "Individual topic pack"}</span>
                <h3>${product.title}</h3>
                <p class="product-description">${product.description}</p>
                ${topics}
                ${previewLink}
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
    const existingItem = cart.find((item) => item.id === productId);

    if (existingItem) {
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

    const supportedIds = new Set([
        "geo-physical",
        "geo-human",
        "geo-regional",
        "geo-geoecology"
    ]);
    const supportedItems = cart.filter((item) => supportedIds.has(item.id));
    const unsupportedItems = cart.filter((item) => !supportedIds.has(item.id));

    if (!supportedItems.length) {
        alert("Only the four individual Geography packages are configured for checkout.");
        return;
    }

    if (
        unsupportedItems.length &&
        !window.confirm(
            "Your basket contains products that are not configured for Stripe checkout. Continue with the supported Geography items only?"
        )
    ) {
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
if (requestedAdd && products.some((product) => product.id === requestedAdd)) {
    addToCart(requestedAdd);
    window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash}`);
}

renderProducts();
renderGeographyProducts();
renderCart();
