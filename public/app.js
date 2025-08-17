
const productsEl = document.getElementById("products");
const cartEl = document.getElementById("cart");
const totalEl = document.getElementById("cart-total");
const resultEl = document.getElementById("result");
document.getElementById("year").textContent = new Date().getFullYear();

let products = [];
let cart = [];

function renderProducts() {
  productsEl.innerHTML = "";
  products.forEach(p => {
    const div = document.createElement("div");
    div.className = "product";
    div.innerHTML = `
      <div class="name">${p.name}</div>
      <div class="price">€ ${p.price.toFixed(2)} / ${p.unit}</div>
      <div class="actions">
        <input type="number" min="1" max="99" value="1" id="qty-${p.id}" />
        <button data-id="${p.id}">Add</button>
      </div>
    `;
    div.querySelector("button").addEventListener("click", () => {
      const qty = parseInt(document.getElementById(`qty-${p.id}`).value || "1", 10);
      addToCart(p.id, qty);
    });
    productsEl.appendChild(div);
  });
}

function addToCart(id, qty=1) {
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty = Math.min(99, existing.qty + qty);
  else cart.push({ id, qty });
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  renderCart();
}

function renderCart() {
  cartEl.innerHTML = "";
  let total = 0;
  cart.forEach(item => {
    const p = products.find(pp => pp.id === item.id);
    if (!p) return;
    const line = p.price * item.qty;
    total += line;
    const div = document.createElement("div");
    div.className = "cart-line";
    div.innerHTML = `
      <div>${p.name}</div>
      <div>Qty: <input type="number" min="1" max="99" value="${item.qty}" data-id="${item.id}" class="qty" /></div>
      <div>€ ${line.toFixed(2)}</div>
      <button class="remove" data-id="${item.id}">✕</button>
    `;
    div.querySelector(".qty").addEventListener("change", (e) => {
      const q = parseInt(e.target.value || "1", 10);
      item.qty = Math.max(1, Math.min(99, q));
      renderCart();
    });
    div.querySelector(".remove").addEventListener("click", () => removeFromCart(item.id));
    cartEl.appendChild(div);
  });
  totalEl.textContent = `Total: € ${total.toFixed(2)}`;
}

// Fetch products
async function load() {
  const r = await fetch("/api/products");
  products = await r.json();
  renderProducts();
  renderCart();
}

document.getElementById("checkout-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  resultEl.textContent = "";
  const data = Object.fromEntries(new FormData(e.target).entries());
  data.cart = cart;
  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Failed to place order");
    cart = [];
    renderCart();
    e.target.reset();
    resultEl.className = "ok";
    resultEl.textContent = `Order received! ID: ${json.order.id}. We'll contact you soon.`;
  } catch (err) {
    resultEl.className = "error";
    resultEl.textContent = err.message;
  }
});

load();
