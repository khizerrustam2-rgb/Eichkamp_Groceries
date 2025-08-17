
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const PRODUCTS_FILE = path.join(__dirname, "products.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, "[]", "utf8");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Simple CORS for local development
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  next();
});

// Health check
app.get("/api/health", (req, res) => res.json({ ok: true }));

// List products
app.get("/api/products", (req, res) => {
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
    res.json(products);
  } catch (e) {
    res.status(500).json({ error: "Failed to read products." });
  }
});

// Create order
app.post("/api/orders", (req, res) => {
  const { name, email, phone, street, zip, notes, cart, payment, deliveryOption } = req.body || {};

  // Basic validations
  if (!name || !street || !zip || !Array.isArray(cart) || cart.length === 0) {
    return res.status(400).json({ error: "Missing required fields or empty cart." });
  }

  // Delivery zone restriction (Eichkamp guess: 14055). Allow pickup regardless.
  const allowedZips = ["14055"];
  if (deliveryOption === "delivery" && !allowedZips.includes(String(zip).trim())) {
    return res.status(403).json({ error: "Delivery is currently limited to 14055 (Eichkamp). You can choose pickup." });
  }

  // Sanitize cart items
  const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  const productMap = new Map(products.map(p => [p.id, p]));
  let total = 0;
  const items = [];
  for (const item of cart) {
    const p = productMap.get(item.id);
    const qty = Math.max(1, Math.min(99, parseInt(item.qty || 1, 10)));
    if (p && qty > 0) {
      const line = { id: p.id, name: p.name, price: p.price, qty };
      total += p.price * qty;
      items.push(line);
    }
  }
  if (items.length === 0) return res.status(400).json({ error: "Your cart is invalid." });

  const order = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    customer: { name, email: email || "", phone: phone || "", street, zip: String(zip), notes: notes || "" },
    items,
    payment: payment || "cash",
    deliveryOption: deliveryOption || "delivery",
    total: Math.round(total * 100) / 100,
    status: "new"
  };

  const orders = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  orders.push(order);
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
  res.json({ ok: true, order });
});

// Simple admin endpoint to list orders (protect with env var token)
app.get("/api/admin/orders", (req, res) => {
  const token = req.headers["x-admin-token"];
  const expected = process.env.ADMIN_TOKEN || "";
  if (!expected || token !== expected) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const orders = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  res.json(orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.listen(PORT, () => {
  console.log(`Eichkamp Groceries running on http://localhost:${PORT}`);
});
