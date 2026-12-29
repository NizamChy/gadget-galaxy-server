import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test, type TestContext } from "node:test";
import { createApp } from "../src/app";
import { fakeCollection } from "./fakeCollection";

const people = {
  admin: { uid: "a", email: "Boss@example.test", emailVerified: true },
  impostor: { uid: "i", email: "boss@example.test", emailVerified: false },
  alice: { uid: "u1", email: "alice@example.test", emailVerified: true },
  bob: { uid: "u2", email: "bob@example.test", emailVerified: false },
};
type Person = keyof typeof people;

const phone = {
  name: "Pixel 8",
  image: "https://example.test/pixel.png",
  brand: "Google",
  type: "Phone",
  price: 999,
  rating: 4,
  description: "A phone",
};

async function start(t: TestContext) {
  const db = {
    products: fakeCollection(),
    cart: fakeCollection(),
    users: fakeCollection(),
    limits: fakeCollection(),
  };
  const app = createApp({
    ...db,
    ping: async () => 1,
    adminEmails: ["boss@example.test"],
    verifyToken: async (token) => {
      const user = people[token as Person];
      if (!user) throw new Error("bad token");
      return user;
    },
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const call = async (method: string, path: string, as?: string, body?: unknown) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(as && { authorization: `Bearer ${as}` }),
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : text,
    };
  };
  const addPhone = async (extra = {}) =>
    String((await db.products.insertOne({ ...phone, ...extra })).insertedId);
  return { db, call, addPhone, base };
}

test("anyone can read products, and old text values come out clean", async (t) => {
  const { call, addPhone } = await start(t);
  const id = await addPhone({ name: " Realme 6", price: " 225", rating: "5" });
  const { status, body } = await call("GET", "/product");
  assert.equal(status, 200);
  assert.deepEqual(body, [{ ...phone, _id: id, name: "Realme 6", price: 225, rating: 5 }]);
  assert.equal((await call("GET", `/product/${id}`)).body.price, 225);
});

test("products are filtered by brand, whatever the capitals", async (t) => {
  const { call, addPhone } = await start(t);
  await addPhone();
  await addPhone({ brand: "Apple" });
  assert.equal((await call("GET", "/products?brand=apple")).body.length, 1);
  assert.equal((await call("GET", "/products?brand=.*")).body.length, 0);
});

test("a bad or unknown product id is a clear error", async (t) => {
  const { call } = await start(t);
  assert.equal((await call("GET", "/product/nope")).status, 400);
  assert.equal((await call("GET", "/product/653507b10b38dacbb5184022")).status, 404);
});

test("only a verified admin can change products", async (t) => {
  const { db, call, addPhone } = await start(t);
  const id = await addPhone();
  for (const [who, expected] of [
    [undefined, 401],
    ["forged", 401],
    ["alice", 403],
    ["impostor", 403],
  ] as const) {
    assert.equal((await call("POST", "/product", who, phone)).status, expected);
    assert.equal((await call("PUT", `/product/${id}`, who, { ...phone, price: 1 })).status, expected);
    assert.equal((await call("DELETE", `/product/${id}`, who)).status, expected);
  }
  assert.equal(db.products.docs.length, 1);
  assert.equal(db.products.docs[0].price, 999);
});

test("an admin adds, edits and deletes a product", async (t) => {
  const { db, call } = await start(t);
  const created = await call("POST", "/product", "admin", { ...phone, price: "10.5", extra: "ignored" });
  assert.equal(created.status, 201);
  assert.equal(created.body.price, 10.5);
  assert.equal("extra" in db.products.docs[0], false);

  const path = `/product/${created.body._id}`;
  assert.equal((await call("PUT", path, "admin", { ...phone, name: "Pixel 9" })).body.name, "Pixel 9");
  assert.equal((await call("DELETE", path, "admin")).status, 204);
  assert.equal((await call("DELETE", path, "admin")).status, 404);
  assert.equal((await call("PUT", path, "admin", phone)).status, 404);
  assert.equal(db.products.docs.length, 0);
});

test("invalid products are refused", async (t) => {
  const { db, call } = await start(t);
  for (const bad of [
    { name: " " },
    { price: "abc" },
    { price: "" },
    { price: -1 },
    { rating: 6 },
    { image: "javascript:alert(1)" },
    { image: { $gt: "" } },
  ]) {
    assert.equal(
      (await call("POST", "/product", "admin", { ...phone, ...bad })).status,
      400,
      JSON.stringify(bad),
    );
  }
  assert.equal(db.products.docs.length, 0);
});

test("each person has their own cart", async (t) => {
  const { db, call, addPhone } = await start(t);
  const id = await addPhone();
  // An item from when everyone shared one cart.
  await db.cart.insertOne({ _id: id, name: "Pixel 8" });

  assert.equal((await call("GET", "/mycart")).status, 401);
  await call("PUT", `/mycart/${id}`, "alice", { quantity: 1 });
  const { body } = await call("PUT", `/mycart/${id}`, "alice", { quantity: 3 });
  assert.equal(body.length, 1);
  assert.equal(body[0].quantity, 3);
  assert.equal(body[0].product.name, "Pixel 8");
  assert.deepEqual((await call("GET", "/mycart", "bob")).body, []);

  await call("DELETE", `/mycart/${id}`, "bob");
  assert.equal((await call("GET", "/mycart", "alice")).body.length, 1);
  assert.deepEqual((await call("DELETE", `/mycart/${id}`, "alice")).body, []);
});

test("a cart refuses bad amounts and unknown products", async (t) => {
  const { call, addPhone } = await start(t);
  const id = await addPhone();
  for (const quantity of [0, 11, 1.5, "2", null]) {
    assert.equal((await call("PUT", `/mycart/${id}`, "alice", { quantity })).status, 400);
  }
  assert.equal((await call("PUT", "/mycart/653507b10b38dacbb5184022", "alice", { quantity: 1 })).status, 404);
});

test("a deleted product leaves every cart", async (t) => {
  const { db, call, addPhone } = await start(t);
  const id = await addPhone();
  await call("PUT", `/mycart/${id}`, "alice", { quantity: 1 });
  await call("DELETE", `/product/${id}`, "admin");
  assert.deepEqual((await call("GET", "/mycart", "alice")).body, []);
  assert.equal(db.cart.docs.length, 0);
});

test("signing in records the account once and tells who is an admin", async (t) => {
  const { db, call } = await start(t);
  await call("GET", "/me", "alice");
  assert.deepEqual((await call("GET", "/me", "alice")).body, { email: "alice@example.test", isAdmin: false });
  assert.equal(db.users.docs.length, 1);
  assert.equal((await call("GET", "/me", "admin")).body.isAdmin, true);
  assert.equal((await call("GET", "/me", "impostor")).body.isAdmin, false);
});

test("only an admin sees the user list, without uids", async (t) => {
  const { call } = await start(t);
  await call("GET", "/me", "alice");
  assert.equal((await call("GET", "/users")).status, 401);
  assert.equal((await call("GET", "/users", "alice")).status, 403);
  const { body } = await call("GET", "/users", "admin");
  assert.deepEqual(Object.keys(body[0]).sort(), ["_id", "createdAt", "email"]);
});

test("too many writes are slowed down", async (t) => {
  const { call, addPhone } = await start(t);
  const id = await addPhone();
  const statuses = await Promise.all(
    Array.from({ length: 125 }, () => call("PUT", `/mycart/${id}`, "alice", { quantity: 1 })),
  );
  assert.ok(statuses.some(({ status }) => status === 429));
});

test("only the site's own pages may call from a browser", async (t) => {
  const { base } = await start(t);
  const allowed = async (origin: string) =>
    (await fetch(`${base}/product`, { headers: { origin } })).headers.get("access-control-allow-origin");
  assert.equal(await allowed("https://brand-shop-10-b5fbc.web.app"), "https://brand-shop-10-b5fbc.web.app");
  assert.equal(await allowed("https://evil.test"), null);
});
