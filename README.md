
# Eichkamp Groceries (MVP)

A tiny neighborhood web app for grocery ordering limited to Eichkamp (delivery to ZIP 14055) or pickup.

## Quick start

1. Ensure you have **Node 18+** installed.
2. Extract this zip, then in the project folder run:

```bash
npm install
npm run start
```

3. Open http://localhost:3000 in your browser.

### Admin view (orders list)
Optionally set an admin token before starting:

```bash
export ADMIN_TOKEN=secret123
npm run start
```

Then request:

```bash
curl -H "x-admin-token: secret123" http://localhost:3000/api/admin/orders
```

## Customization

- Edit `products.json` to change items and prices.
- Delivery area is restricted in `server.js` via `allowedZips` (default: `["14055"]`).
- Orders stored at `data/orders.json`.

## Notes

- Payment is set to "cash" or "bank transfer" for simplicity. Integrate Stripe later.
- This is a simple MVP without user accounts.
- Make sure to add a privacy policy & imprint to comply with German law (GDPR & Telemediengesetz/TTDSG).
