import { adminState, handleAdmin, type AdminTestState } from "./admin-api.ts";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import type {
  Cart,
  Address,
  OwnReview,
  SupportMessage,
} from "../../src/lib/api/contracts.ts";
import { isRecord } from "../../src/lib/api/validate.ts";
import {
  product,
  category,
  customer,
  area,
  address,
  review,
  ownReview,
  ticket,
  message,
  token,
  pagination,
  emptyCart,
  quote,
} from "./api-data.ts";
type State = AdminTestState & {
  cart: Cart;
  logged: boolean;
  csrf: number;
  wishlist: number[];
  addresses: Address[];
  reviews: OwnReview[];
  messages: SupportMessage[];
  ticketCreated: boolean;
  requests: { path: string; method: string; keys: string[] }[];
};
const sessions = new Map<string, State>();
function stateFor(id: string) {
  let state = sessions.get(id);
  if (!state) {
    state = {
      ...adminState(),
      cart: emptyCart(),
      logged: false,
      csrf: 1,
      wishlist: [],
      addresses: [],
      reviews: [{ ...ownReview }],
      messages: [{ ...message }],
      ticketCreated: false,
      requests: [],
    };
    sessions.set(id, state);
  }
  return state;
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost"),
    path = url.pathname,
    method = req.method ?? "GET";
  const cookie =
      req.headers.cookie?.match(/(?:^|;\s*)test-session=([^;]+)/)?.[1] ??
      randomUUID(),
    state = stateFor(cookie);
  const chunks: Buffer[] = [];
  for await (const chunk of req)
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  let body: Record<string, unknown> = {};
  try {
    if (req.headers["content-type"]?.startsWith("multipart/form-data")) {
      const request = new Request("http://localhost/upload", {
        method: "POST",
        headers: { "Content-Type": req.headers["content-type"] },
        body: new Uint8Array(Buffer.concat(chunks)),
      });
      const form = await request.formData();
      for (const [key, value] of form) body[key] = value;
    } else {
      const value: unknown = JSON.parse(
        Buffer.concat(chunks).toString() || "{}",
      );
      if (isRecord(value)) body = value;
    }
  } catch {}
  const send = (value: unknown, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(value === undefined ? "" : JSON.stringify(value));
  };
  const fail = (status: number, message: string) =>
    send({ success: false, error: { code: "TEST_ERROR", message } }, status);
  if (path === "/health") return send({ ok: true });
  if (path === "/__test/state") return send(state);
  state.requests.push({ path, method, keys: Object.keys(body) });
  if (path === "/api/v1/auth/csrf-token")
    return send({ data: { csrfToken: `${cookie}-${state.csrf}` } });
  if (
    method !== "GET" &&
    req.headers["x-csrf-token"] !== `${cookie}-${state.csrf}`
  )
    return fail(403, "Invalid CSRF token");
  if (
    handleAdmin(path, method, url.searchParams, body, state, send, () => {
      res.writeHead(200, {
        "Content-Type": "image/webp",
        "Cache-Control": "no-store",
      });
      res.end(readFileSync("public/images/mug.webp"));
    })
  )
    return;
  if (path === "/api/v1/auth/customer-options")
    return send({ data: { mobileEnabled: false, securityEnabled: false, emailRecoveryEnabled: false } });
  if (path === "/api/v1/auth/login" || path === "/api/v1/auth/signup") {
    state.logged = true;
    state.csrf++;
    return send(
      { data: { user: customer, cartMergeAdjustments: [] } },
      path.endsWith("signup") ? 201 : 200,
    );
  }
  if (path === "/api/v1/auth/session") {
    state.logged = false;
    state.csrf++;
    state.cart = emptyCart();
    return send(undefined, 204);
  }
  if (path.startsWith("/api/v1/account/") && !state.logged)
    return fail(401, "Sign in required");
  if (path === "/api/v1/account/profile")
    return send({
      data: { user: { ...customer, ...(method === "PATCH" ? body : {}) } },
    });
  if (path === "/api/v1/categories")
    return send({ data: [category], metadata: pagination(1) });
  if (path === `/api/v1/categories/${category.slug}`)
    return send({ data: { category } });
  if (path.startsWith("/api/v1/categories/"))
    return fail(404, "Category not found");
  if (path === "/api/v1/brands")
    return send({ data: [], metadata: pagination(0) });
  if (path === "/api/v1/attributes")
    return send({
      data: [
        {
          id: 1,
          name: "Colour",
          slug: "colour",
          values: [
            { id: 1, attributeId: 1, value: "Sand", sortOrder: 0 },
            { id: 2, attributeId: 1, value: "Chalk", sortOrder: 1 },
          ],
        },
      ],
      metadata: pagination(1),
    });
  if (path === "/api/v1/collections")
    return send({
      data: [
        {
          id: 1,
          name: "The everyday edit",
          slug: "the-everyday-edit",
          description: "Useful daily pieces",
          isActive: true,
          startsAt: null,
          endsAt: null,
        },
      ],
      metadata: pagination(1),
    });
  if (path === "/api/v1/collections/the-everyday-edit")
    return send({
      data: {
        collection: {
          id: 1,
          name: "The everyday edit",
          slug: "the-everyday-edit",
          description: "Useful daily pieces",
          isActive: true,
          startsAt: null,
          endsAt: null,
        },
        products: [product],
      },
    });
  if (path.startsWith("/api/v1/collections/"))
    return fail(404, "Collection not found");
  if (path === "/api/v1/products" || path.startsWith("/api/v1/discovery/")) {
    if (path.endsWith("popular-searches"))
      return send({ data: { searches: [{ term: "mug", count: 5 }] } });
    const q = String(body.q ?? url.searchParams.get("q") ?? "").toLowerCase(),
      matches = !q || product.name.toLowerCase().includes(q);
    const products = matches ? [product] : [];
    return send({
      data: products,
      metadata: pagination(
        products.length,
        Number(url.searchParams.get("page") ?? 1),
      ),
    });
  }
  if (path === `/api/v1/products/${product.slug}`)
    return send({ data: { product } });
  if (path === "/api/v1/products/mug-without-photos")
    return send({
      data: {
        product: { ...product, id: 2, slug: "mug-without-photos", images: [] },
      },
    });
  if (
    path.endsWith("/recommendations") ||
    path.endsWith("/frequently-bought-together")
  )
    return send({ data: { products: [] } });
  if (path.endsWith("/reviews/summary"))
    return send({
      data: {
        summary: {
          count: 1,
          averageRating: 5,
          histogram: [{ rating: 5, count: 1 }],
        },
      },
    });
  if (path.endsWith("/reviews") && path.startsWith("/api/v1/products/"))
    return send({ data: [review], metadata: pagination(1) });
  if (/^\/api\/v1\/products\/1\/images\/[12]\/content$/.test(path)) {
    res.writeHead(200, { "Content-Type": "image/webp" });
    res.end(readFileSync("public/images/mug.webp"));
    return;
  }
  if (path.startsWith("/api/v1/products/"))
    return fail(404, "Product not found");
  if (path === "/api/v1/cart") {
    if (method === "DELETE") {
      state.cart = emptyCart();
      return send(undefined, 204);
    }
    return send({ data: { cart: state.cart } });
  }
  if (path.startsWith("/api/v1/cart/items")) {
    if (method === "DELETE") {
      state.cart.items = state.cart.items.filter(
        (i) => i.id !== Number(path.split("/").pop()),
      );
    } else {
      const current =
        method === "PATCH"
          ? state.cart.items.find((i) => i.id === Number(path.split("/").pop()))
          : state.cart.items.find(
              (i) => i.variantId === Number(body.variantId),
            );
      const variant = product.variants.find(
        (v) => v.id === (current?.variantId ?? Number(body.variantId)),
      );
      if (!variant) return fail(404, "Variant unavailable");
      const quantity =
        Number(body.quantity) +
        (method === "POST" ? (current?.quantity ?? 0) : 0);
      if (
        !Number.isInteger(quantity) ||
        quantity < variant.minPurchaseQty ||
        quantity >
          Math.min(
            variant.availableQty,
            variant.maxPurchaseQty ?? variant.availableQty,
          )
      )
        return fail(409, "Quantity unavailable");
      const line = {
        id: variant.id,
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        variantId: variant.id,
        sku: variant.sku,
        quantity,
        minQuantity: variant.minPurchaseQty,
        maxQuantity: variant.maxPurchaseQty,
        availableQuantity: variant.availableQty,
        unitPrice: variant.currentPrice,
        lineTotal: String(BigInt(variant.currentPrice) * BigInt(quantity)),
        issue: null,
      };
      if (current)
        state.cart.items = state.cart.items.map((i) =>
          i.id === current.id ? line : i,
        );
      else state.cart.items.push(line);
    }
    state.cart.itemCount = state.cart.items.reduce((n, i) => n + i.quantity, 0);
    state.cart.subtotal = String(
      state.cart.items.reduce((n, i) => n + BigInt(i.lineTotal), 0n),
    );
    state.cart.canCheckout = state.cart.items.length > 0;
    return method === "DELETE"
      ? send(undefined, 204)
      : send({ data: { cart: state.cart } }, method === "POST" ? 201 : 200);
  }
  if (
    path === "/api/v1/wishlist/resolve" ||
    path === "/api/v1/recently-viewed/resolve"
  )
    return send({
      data: {
        products:
          Array.isArray(body.productIds) && body.productIds.includes(1)
            ? [product]
            : [],
      },
    });
  if (path.startsWith("/api/v1/wishlist")) {
    if (!state.logged) return fail(401, "Sign in required");
    if (path.endsWith("/merge") && Array.isArray(body.productIds))
      state.wishlist = [
        ...new Set([
          ...state.wishlist,
          ...body.productIds.filter((v): v is number => typeof v === "number"),
        ]),
      ];
    if (method === "POST" && path.endsWith("/items"))
      state.wishlist = [
        ...new Set([...state.wishlist, Number(body.productId)]),
      ];
    if (method === "DELETE") {
      state.wishlist =
        path === "/api/v1/wishlist"
          ? []
          : state.wishlist.filter((v) => v !== Number(path.split("/").pop()));
      return send(undefined, 204);
    }
    return send({
      data: { products: state.wishlist.includes(1) ? [product] : [] },
    });
  }
  if (path.startsWith("/api/v1/account/addresses")) {
    const id = Number(path.split("/").pop());
    if (method === "POST") {
      state.addresses.push({
        ...address,
        id: state.addresses.length + 1,
        label: String(body.label),
        recipientName: String(body.recipientName),
        phone: String(body.phone),
        addressLine: String(body.addressLine),
        isDefault: !!body.isDefault,
      });
      return send({ data: { address: state.addresses.at(-1) } }, 201);
    }
    if (method === "PATCH") {
      state.addresses = state.addresses.map((a) =>
        a.id === id ? { ...a, ...body } : a,
      );
      return send({
        data: { address: state.addresses.find((a) => a.id === id) },
      });
    }
    if (method === "DELETE") {
      state.addresses = state.addresses.filter((a) => a.id !== id);
      return send(undefined, 204);
    }
    return send({ data: { addresses: state.addresses } });
  }
  const division = { ...area, id: 21, name: "Dhaka", code: "BD-DIV-3", kind: "division" };
  const district = { ...area, id: 22, parentId: 21, name: "Dhaka", code: "BD-DIST-1", kind: "district" };
  const otherDistrict = { ...district, id: 23, name: "Gazipur", code: "BD-DIST-2" };
  const city = { ...area, id: 24, parentId: 22, name: "Dhaka South City Corporation", code: "BD-CITY-DSCC", kind: "upazila" };
  const thana = { ...area, parentId: 24, name: "Dhanmondi", code: "BD-DSCC-DHANMONDI" };
  if (path === "/api/v1/delivery/areas") {
    const parent = url.searchParams.get("parentId");
    const areas = parent === "21" ? [district, otherDistrict]
      : parent === "22" ? [city]
      : parent === "24" ? [thana]
      : parent ? [] : [area, division];
    return send({ data: areas, metadata: pagination(areas.length) });
  }
  if (path === "/api/v1/delivery/options")
    return send({
      data: {
        zone: {
          id: 1,
          name: "Dhaka",
          fee: "6000",
          freeDeliveryThreshold: null,
          minDays: 2,
          maxDays: 4,
          codAvailable: true,
          isActive: true,
        },
        areaPath: [division, district, city, thana],
      },
    });
  if (path === "/api/v1/checkout/delivery-rates")
    return send({ data: { zones: [{ id: 1, name: "Dhaka City", fee: "6000", freeDeliveryThreshold: null,
      minDays: 2, maxDays: 4, codAvailable: true, isActive: true }] } });
  if (path === "/api/v1/checkout/payment-methods")
    return send({ data: { methods: [{ id: 1, code: "cod", name: "Cash on delivery", kind: "cod" }] } });
  if (path === "/api/v1/checkout/quote")
    return send({ data: { quote: quote(state.cart) } });
  if (path === "/api/v1/account/reviews")
    return send({ data: state.reviews, metadata: pagination(1) });
  if (path.startsWith("/api/v1/account/reviews/")) {
    state.reviews = state.reviews.map((r) => ({
      ...r,
      rating: Number(body.rating),
      body: String(body.body),
      status: "pending",
    }));
    return send({ data: { review: state.reviews[0] } });
  }
  if (path.startsWith("/api/v1/reviews/"))
    return send({ data: { report: { id: 1, status: "pending" } } }, 201);
  if (path === "/api/v1/support/tickets" && method === "POST") {
    state.ticketCreated = true;
    return send(
      { data: { ticket, accessCredential: state.logged ? null : token } },
      201,
    );
  }
  if (path === "/api/v1/account/support/tickets")
    return send({
      data: state.ticketCreated ? [ticket] : [],
      metadata: pagination(state.ticketCreated ? 1 : 0),
    });
  if (path.startsWith("/api/v1/support/tickets/")) {
    if (!state.logged && req.headers["x-ticket-token"] !== token)
      return fail(403, "Ticket credential required");
    if (path.endsWith("/messages")) {
      if (method === "POST") {
        const reply = {
          ...message,
          id: state.messages.length + 1,
          body: String(body.body),
        };
        state.messages.push(reply);
        return send({ data: { message: reply } }, 201);
      }
      return send({
        data: state.messages,
        metadata: pagination(state.messages.length),
      });
    }
    return send({ data: { ticket } });
  }
  return fail(404, "Endpoint not provided by test server");
});
server.listen(3009, "127.0.0.1", () =>
  process.stdout.write("Contract test API listening on 3009\n"),
);
