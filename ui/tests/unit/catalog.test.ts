import { test } from "node:test";
import assert from "node:assert/strict";
import {
  catalogParams,
  getCategories,
  getProducts,
  parseCatalogQuery,
} from "../../src/features/catalog/catalog.queries.ts";
import {
  mapProduct,
  money,
} from "../../src/features/catalog/catalog.mapping.ts";
import { category, product, pagination } from "../helpers/api-data.ts";

test("URL parsing rejects invalid inputs and converts decimal taka exactly", () => {
  const query = parseCatalogQuery({
    page: "-2",
    min: "bad",
    max: "-1",
    sort: "random",
    category: "../bad",
    q: ["array"],
    attributeValueIds: ["2", "2", "bad", "9999999999"],
  });
  assert.equal(query.page, 1);
  assert.equal(query.sort, "newest");
  assert.equal(query.category, undefined);
  assert.equal(query.min, undefined);
  assert.equal(query.q, undefined);
  assert.deepEqual(query.attributeValueIds, ["2"]);
  assert.equal(parseCatalogQuery({ min: "100.50" }).min, 10050);
  assert.equal(parseCatalogQuery({ min: "500", max: "100" }).min, undefined);
  assert.equal(parseCatalogQuery({ min: "900719925474099100" }).min, undefined);
});
test("catalog parameters send filtering to the API before server pagination", () => {
  const p = catalogParams({
    q: "mug",
    category: "home-living",
    brand: "example",
    min: 10050,
    max: 20000,
    available: true,
    onSale: true,
    minRating: 4,
    attributeValueIds: ["2", "3"],
    sort: "price-desc",
    page: 2,
  });
  assert.equal(p.get("minPrice"), "10050");
  assert.equal(p.get("sort"), "price_desc");
  assert.equal(p.get("inStock"), "true");
  assert.equal(p.get("page"), "2");
  assert.deepEqual(p.getAll("attributeValueIds[]"), ["2", "3"]);
});
test("mapping retains independent variant prices, options, stock and minimums", () => {
  const mapped = mapProduct(product);
  assert.equal(mapped.id, "1");
  assert.equal(mapped.requiresSelection, true);
  assert.equal(mapped.variants[0].minQuantity, 2);
  assert.equal(mapped.variants[1].price, 69000);
  assert.equal(mapped.variants[2].stock, 0);
  assert.equal(mapped.variants[0].label, "Sand");
  assert.deepEqual(mapped.images, [
    "/api/v1/products/1/images/1/content",
    "/api/v1/products/1/images/2/content",
  ]);
  assert.deepEqual(mapped.imageAlts, ["Sand mug", "Chalk mug"]);
  assert.deepEqual(mapped.imageVariantIds, ["11", "12"]);
  assert.throws(() => money("9007199254740992"));
  assert.throws(() => money("1.25"));
});
test("API pagination uses returned counts and refetches a page beyond the last page", async (t) => {
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string) => {
    requests.push(String(input));
    const page = Number(new URL(input).searchParams.get("page"));
    return Response.json({
      data: page === 1 ? [product] : [],
      metadata: pagination(1, page),
    });
  });
  const result = await getProducts({ page: 99, category: "home-living" });
  assert.equal(requests.length, 2);
  assert.match(requests[1], /page=1/);
  assert.equal(result.total, 1);
  assert.equal(result.products[0].id, "1");
});

test("pagination price inputs preserve exact poisha at the supported upper bound", async () => {
  const { poishaToDecimal } = await import("../../src/lib/format/money.ts");
  const amount = Number.MAX_SAFE_INTEGER;
  assert.equal(parseCatalogQuery({ min: poishaToDecimal(amount) }).min, amount);
});

test("category consumers share a pending request and can retry after failure", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 10_000 });
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async () => {
    attempts++;
    if (attempts === 1) throw new Error("Network unavailable");
    return Response.json({ data: [category], metadata: pagination(1) });
  });
  const header = getCategories();
  const homepage = getCategories();
  assert.equal(header, homepage);
  await assert.rejects(header, /Cannot reach the store/);
  assert.equal(attempts, 1);

  const [first, second] = await Promise.all([getCategories(), getCategories()]);
  assert.equal(first, second);
  assert.equal(first[0].slug, category.slug);
  assert.equal(attempts, 2);
  await getCategories();
  assert.equal(attempts, 2);
  t.mock.timers.tick(5_000);
  await getCategories();
  assert.equal(attempts, 3);
});
