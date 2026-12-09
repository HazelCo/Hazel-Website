/* ==========================================================================
   GLOBAL VARIABLES & CONFIGURATION
   ========================================================================== */
const MAX_TOPPINGS = 4;
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let currentCategory = 'all';
let modalProduct = { name: "", price: 0 };
let custom = { mode: 'single', bases: [], toppings: [] };

/* ==========================================================================
   INITIALIZATION (RUNS ON PAGE LOAD)
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
    // 1. Render cart items if the element exists on the page
    if (document.getElementById('cartItems')) {
        renderCart();
    }
    
    // 2. Synchronize visual heart icon states for favorite items
    document.querySelectorAll('.card').forEach(card => {
        let h3 = card.querySelector('h3');
        let btn = card.querySelector('.fav-btn');
        if (h3 && btn && favorites.includes(h3.innerText)) {
            btn.classList.add('active');
            btn.innerText = '♥';
        }
    });

    // 3. Auto-open cart if redirected from the custom builder page
    const params = new URLSearchParams(window.location.search);
    if (params.get("openCart") === "true") {
        setTimeout(() => {
            let cartEl = document.getElementById('cart');
            if (cartEl) cartEl.classList.add('active');
        }, 200);
    }
});

/* ==========================================================================
   CORE CART LOGIC
   ========================================================================== */
function toggleCart() {
    let cartEl = document.getElementById('cart');
    if (cartEl) cartEl.classList.toggle('active');
}

function outsideClick(e) {
    if (e.target.id === 'cart') {
        document.getElementById('cart').classList.remove('active');
    }
}

function addToCart(n, p) {
    let item = cart.find(i => i.n === n);
    if (item) {
        item.qty++;
    } else {
        cart.push({ n, p, qty: 1 });
    }
    saveCart();
    renderCart();
}

function changeQty(n, d) {
    let item = cart.find(i => i.n === n);
    if (item) {
        item.qty += d;
        if (item.qty <= 0) {
            cart = cart.filter(i => i.n !== n);
        }
        saveCart();
        renderCart();
    }
}

function renderCart() {
    let c = document.getElementById('cartItems');
    if (!c) return; // Exit if page doesn't have a cart container
    
    c.innerHTML = '';
    let total = 0, count = 0;
    
    cart.forEach(i => {
        total += i.p * i.qty;
        count += i.qty;
        c.innerHTML += `
            <div class='cart-item'>
                <span>${i.n} x${i.qty}</span>
                <div class='qty-controls'>
                    <button onclick="changeQty('${i.n}', 1)">+</button>
                    <button onclick="changeQty('${i.n}', -1)">-</button>
                </div>
            </div>`;
    });
    
    let totalEl = document.getElementById('total');
    let countEl = document.getElementById('cartCount');
    
    if (totalEl) totalEl.innerText = total.toFixed(2);
    if (countEl) countEl.innerText = count;
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function openClear() {
    let clearModal = document.getElementById('clearModal');
    if (clearModal) clearModal.classList.add('active');
}

function closeClear(e) {
    if (!e || e.target.id === 'clearModal' || typeof e === 'string') {
        let clearModal = document.getElementById('clearModal');
        if (clearModal) clearModal.classList.remove('active');
    }
}

function confirmClear() {
    cart = [];
    localStorage.removeItem('cart');
    renderCart();
    closeClear('force');
    
    let countEl = document.getElementById('cartCount');
    if (countEl) countEl.innerText = 0;
}

/* ==========================================================================
   FAVORITES SYSTEM
   ========================================================================== */
function toggleFavorite(name, btn) {
    let index = favorites.indexOf(name);
    if (index > -1) {
        favorites.splice(index, 1);
        btn.classList.remove('active');
        btn.innerText = '♡';
    } else {
        favorites.push(name);
        btn.classList.add('active');
        btn.innerText = '♥';
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
    
    // Dynamically refresh items if user is currently looking at Favorites tab
    if (currentCategory === 'favorites') {
        filterProducts();
    }
}

/* ==========================================================================
   CHECKOUT & PAYMENT VALIDATION
   ========================================================================== */
function openPayment() {
    let modal = document.getElementById('modal');
    if (modal) modal.classList.add('active');
}

function closePayment(e) {
    if (e.target.id === 'modal') {
        if (modal) modal.classList.remove('active');
    }
}

function validateCard() {
    let card = document.getElementById('card').value.replace(/\s/g, '');
    let exp = document.getElementById('exp').value;
    let cvc = document.getElementById('cvc').value;
    return /^[0-9]{13,19}$/.test(card) && /^[0-9]{3,4}$/.test(cvc) && /^(0[1-9]|1[0-2])\/\d{2}$/.test(exp);
}

function pay() {
    if (!validateCard()) {
        alert('Invalid payment details');
        return;
    }
    let days = Math.floor(Math.random() * 3) + 2;
    let deliveryEl = document.getElementById('delivery');
    if (deliveryEl) deliveryEl.innerText = `Order confirmed 🎉 Delivery: ${days} days`;
    
    localStorage.removeItem('cart');
    cart = [];
    renderCart();
}

/* ==========================================================================
   SHOP CONTROLS & SEARCH FILTERS
   ========================================================================== */
function setCategory(cat) {
    currentCategory = cat;
    document.querySelectorAll('.categories button').forEach(btn => {
        btn.classList.remove('active');
    });
    if (window.event && window.event.target) {
        window.event.target.classList.add('active');
    }
    filterProducts();
}

function filterProducts() {
    let searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    
    let search = searchInput.value.toLowerCase();
    let cards = document.querySelectorAll('.card');
    let visibleCount = 0;
    
    cards.forEach(card => {
        let h3 = card.querySelector('h3');
        if (!h3) return;
        
        let name = h3.innerText.toLowerCase();
        let category = card.getAttribute('data-category');
        let isFavorite = favorites.includes(h3.innerText);
        let matchSearch = name.includes(search);
        let matchCategory = currentCategory === 'all' || 
                            (category && category.split(' ').includes(currentCategory)) || 
                            (currentCategory === 'favorites' && isFavorite);
        
        if (matchSearch && matchCategory) {
            card.style.display = 'flex';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });
    
    const noResults = document.getElementById('noResults');
    if (noResults) {
        noResults.style.display = (visibleCount === 0) ? 'block' : 'none';
    }
}

/* ==========================================================================
   PRODUCT DETAIL MODAL
   ========================================================================== */
function openProduct(name, desc) {
    let pName = document.getElementById('pName');
    let pDesc = document.getElementById('pDesc');
    let productModal = document.getElementById('productModal');
    
    if (pName) pName.innerText = name;
    if (pDesc) pDesc.innerText = desc;
    
    if (window.event && window.event.currentTarget) {
        let card = window.event.currentTarget;
        let priceText = card.querySelector('.price').innerText.replace('$', '');
        modalProduct = { name: name, price: parseFloat(priceText) };
    }
    
    if (productModal) productModal.classList.add('active');
}

function buyNow() {
    addToCart(modalProduct.name, modalProduct.price);
    closeProduct('force');
    let cartEl = document.getElementById('cart');
    if (cartEl) cartEl.classList.add('active');
}

function closeProduct(e) {
    if (!e || e.target.id === 'productModal' || typeof e === 'string') {
        let productModal = document.getElementById('productModal');
        if (productModal) productModal.classList.remove('active');
    }
}

/* ==========================================================================
   CUSTOM CHOCOLATE BUILDER LOGIC
   ========================================================================== */
function setBaseMode(btn, mode) {
    if (custom.mode === mode) {
        custom.mode = 'single';
        custom.bases = [];
        btn.classList.remove('active');
    } else {
        custom.mode = mode;
        custom.bases = [];
        document.querySelectorAll('#baseOptions button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }
    document.querySelectorAll('#baseOptions button.base').forEach(b => b.classList.remove('active'));
    updateCustomBuilder();
}

function selectBase(btn, name, price) {
    if (custom.mode === 'single') {
        custom.bases = [{ name, price }];
        document.querySelectorAll('#baseOptions button.base').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    } else {
        let index = custom.bases.findIndex(b => b.name === name);
        if (index > -1) {
            custom.bases.splice(index, 1);
            btn.classList.remove('active');
        } else {
            custom.bases.push({ name, price });
            btn.classList.add('active');
        }
    }
    updateCustomBuilder();
}

function toggleTopping(btn, name, price) {
    let index = custom.toppings.findIndex(t => t.name === name);
    if (index > -1) {
        custom.toppings.splice(index, 1);
        btn.classList.remove('active');
    } else {
        if (custom.toppings.length >= MAX_TOPPINGS) {
            showWarning("Maximum 4 toppings allowed");
            return;
        }
        custom.toppings.push({ name, price });
        btn.classList.add('active');
    }
    updateCustomBuilder();
}

function showWarning(msg) {
    const el = document.getElementById('toppingWarning');
    if (!el) return;
    el.innerText = msg;
    setTimeout(() => { el.innerText = ""; }, 2000);
}

function updateCustomBuilder() {
    let total = 0;
    let text = "";
    let warning = "";

    if (custom.mode === 'marble') {
        if (custom.bases.length >= 2) {
            custom.bases.forEach(b => total += b.price);
            total = total / custom.bases.length;
            text = "Marble: " + custom.bases.map(b => b.name).join(" + ");
        } else {
            warning = "Pick at least 2 bases for Marble";
        }
    } else {
        if (custom.bases.length === 1) {
            total += custom.bases[0].price;
            text = custom.bases[0].name;
        } else {
            warning = "Select a base";
        }
    }

    custom.toppings.forEach(t => {
        total += t.price;
        text += (text ? " + " : "") + t.name;
    });

    if (custom.toppings.length > MAX_TOPPINGS) {
        warning = "Too many toppings (max " + MAX_TOPPINGS + ")";
    }

    const priceEl = document.getElementById('price');
    const summaryTextEl = document.getElementById('summaryText');
    const warningEl = document.getElementById('toppingWarning');
    const addBtn = document.getElementById('addBtn');

    if (priceEl) priceEl.innerText = total.toFixed(2);
    if (summaryTextEl) summaryTextEl.innerText = text || "No selection yet";
    if (warningEl) warningEl.innerText = warning;

    if (addBtn) {
        let invalid = false;
        if (custom.mode === 'single' && custom.bases.length !== 1) invalid = true;
        if (custom.mode === 'marble' && custom.bases.length < 2) invalid = true;
        if (custom.toppings.length > MAX_TOPPINGS) invalid = true;

        if (invalid) {
            addBtn.style.opacity = "0.5";
            addBtn.style.pointerEvents = "none";
        } else {
            addBtn.style.opacity = "1";
            addBtn.style.pointerEvents = "auto";
        }
    }
}

function addCustom() {
    let nameInput = document.getElementById('customName');
    let finalName = (nameInput && nameInput.value.trim()) || "Custom Bar";
    let baseNames = custom.bases.map(b => b.name).join(" + ");
    let toppingNames = custom.toppings.map(t => t.name).join(", ");

    if (custom.mode === 'single' && custom.bases.length !== 1) return;
    if (custom.mode === 'marble' && custom.bases.length < 2) return;
    if (custom.toppings.length > MAX_TOPPINGS) return;

    let fullName = finalName + " (";
    if (custom.mode === 'marble') {
        fullName += "Marble: " + baseNames;
    } else {
        fullName += baseNames;
    }
    if (toppingNames) {
        fullName += " + " + toppingNames;
    }
    fullName += ")";

    let price = 0;
    if (custom.mode === 'marble') {
        if (custom.bases.length > 0) {
            custom.bases.forEach(b => price += b.price);
            price = price / custom.bases.length;
        }
    } else {
        if (custom.bases.length === 1) {
            price += custom.bases[0].price;
        }
    }
    custom.toppings.forEach(t => price += t.price);

    addToCart(fullName, parseFloat(price.toFixed(2)));

    if (nameInput) nameInput.value = "";
    custom = { mode: 'single', bases: [], toppings: [] };
    document.querySelectorAll('.base, .toppings button').forEach(b => b.classList.remove('active'));
    updateCustomBuilder();

    // Redirect back to shop layout and instruct it to open the slider
    window.location.href = "HazelShop.html?openCart=true";
}
