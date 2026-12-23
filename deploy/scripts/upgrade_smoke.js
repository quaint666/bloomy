// Run by upgrade_test.sh inside an app container (`node - < this file`, so it may use only what the image has).
// PHASE=new: create an admin, place a cash order, leave a review and a cutoff override, delete another override;
// the last line printed is the state the next phase needs. PHASE=previous: read what the new app wrote, delete it,
// place a second order. Any unexpected answer exits 1.
"use strict";
const BASE = "http://127.0.0.1:3000";
const USER = "upgrade.ci", PASSWORD = "ci-only-password-not-a-secret";
const PRODUCT = 9, SIZE = "m"; // the same seeded product tests/order_flow_test.mjs uses
const day = (n) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
let cookie = "";

async function call(method, path, body, want) {
  // The session cookie is Secure: the app sets it only for a request the proxy says was https.
  const headers = { "X-Forwarded-Proto": "https" };
  if (cookie) headers.Cookie = cookie;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) });
  const set = res.headers.getSetCookie()[0];
  if (set) cookie = set.split(";")[0];
  const text = await res.text();
  console.log(method, path, res.status);
  if (res.status !== want) throw new Error(`expected ${want}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
const must = (cond, what) => { if (!cond) throw new Error(what); };

const placeOrder = () => call("POST", "/api/orders", {
  sender_name: "Upgrade Test", sender_phone: "0912345678", recipient_name: "Upgrade Test", recipient_phone: "0987654321",
  items: [{ productId: PRODUCT, size: SIZE, quantity: 1 }], fulfillment_type: "pickup",
  delivery_date: day(3), delivery_window: "morning", payment_method: "cash", consent: true,
}, 201);
const addCutoff = (n) => call("POST", "/api/admin/cutoffs", { override_date: day(n), deadline_local: `${day(n - 1)}T10:00`, note: "upgrade test" }, 201);
const login = async () => {
  const body = await call("POST", "/api/admin/auth/login", { username: USER, password: PASSWORD }, 200);
  must(body.success && cookie, "sign-in gave no session");
};

async function phaseNew() {
  const { Client } = require("pg");
  const bcrypt = require("bcrypt");
  const db = new Client({ host: process.env.DB_HOST, user: "quaint", database: "bloomy", password: process.env.DB_PASSWORD });
  await db.connect();
  await db.query("INSERT INTO admin_users (username, password, role) VALUES ($1, $2, 'manager')", [USER, await bcrypt.hash(PASSWORD, 12)]);
  await db.end();
  await login();
  const order = await placeOrder();
  const comment = "Upgrade test review, written by the new app.";
  await call("POST", `/api/products/${PRODUCT}/reviews`, { name: "Upgrade Test", stars: 5, comment }, 201);
  const kept = await addCutoff(10);
  const gone = await addCutoff(11);
  await call("DELETE", `/api/admin/cutoffs/${gone.id}`, null, 200);
  console.log(JSON.stringify({ token: order.token, total: order.total_amount, comment, cutoff: kept.id }));
}

async function phasePrevious() {
  const state = JSON.parse(process.env.STATE);
  await login();
  const order = await call("GET", `/api/orders/${state.token}`, null, 200);
  must(order.total_amount === state.total && order.items.length === 1, "the order does not read back as written");
  const { reviews } = await call("GET", "/api/admin/reviews", null, 200);
  const review = reviews.find((r) => r.comment === state.comment);
  must(review, "the new app's review is missing");
  const cutoffs = await call("GET", "/api/admin/cutoffs", null, 200);
  must(cutoffs.some((c) => c.id === state.cutoff), "the new app's cutoff override is missing");
  await call("DELETE", `/api/admin/reviews/${review.id}`, null, 200);
  await call("DELETE", `/api/admin/cutoffs/${state.cutoff}`, null, 200);
  await placeOrder();
  const again = await addCutoff(12);
  await call("DELETE", `/api/admin/cutoffs/${again.id}`, null, 200);
}

(process.env.PHASE === "new" ? phaseNew : phasePrevious)()
  .then(() => process.exit(0))
  .catch((err) => { console.error("FAIL", err.message); process.exit(1); });
