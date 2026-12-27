import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
async function staffLogin(page: Page, email = "staff@example.com") {
  await page.goto("/admin/login");
  await page.getByLabel("Staff email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("staff-password");
  await page
    .getByRole("button", { name: "Sign in to admin", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Store administration" }),
  ).toBeVisible();
}
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: "test-session",
      value: randomUUID(),
      url: "http://127.0.0.1:3011",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
});
for (const email of ["empty@example.com", "owner@example.com"]) {
  test(`staff can save their own name (${email})`, async ({ page }) => {
    await staffLogin(page, email);
    await page.getByLabel("Your name", { exact: true }).fill("Samira Rahman");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(page.getByText("Your name was saved.")).toBeVisible();
    await expect(
      page.locator("header").getByText("Samira Rahman"),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Your name", { exact: true })).toHaveValue(
      "Samira Rahman",
    );
  });
}

test("staff sign in protects deep links and admin logout preserves customer session", async ({
  page,
}) => {
  const privateCalls: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/admin/products"))
      privateCalls.push(request.url());
  });
  await page.goto("/admin/products");
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(privateCalls).toEqual([]);
  await page
    .getByLabel("Staff email", { exact: true })
    .fill("customer@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in to admin" }).click();
  await expect(page.getByRole("alert")).toHaveText("Invalid staff credentials");
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("customer@example.com");
  await page.getByLabel("Password", { exact: true }).fill("private-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await staffLogin(page);
  await page.getByRole("button", { name: "Sign out of admin" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/account");
  await expect(page.getByLabel("Full name", { exact: true })).toBeVisible();
});
test("staff access is scoped to returned permissions and MFA does not unlock admin", async ({
  page,
}) => {
  await staffLogin(page, "inventory@example.com");
  await expect(
    page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: "Products", exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin/products");
  await expect(
    page.getByRole("heading", { name: "Access unavailable" }),
  ).toBeVisible();
  await page.goto("/admin/inventory");
  await page.getByLabel("Variant reference", { exact: true }).fill("11");
  await page
    .getByLabel("Quantity change (+ to add, − to remove)", { exact: true })
    .fill("1");
  await page
    .getByLabel("Reason for adjustment", { exact: true })
    .fill("Stock received");
  await page
    .getByRole("button", { name: "Record adjustment", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Adjustment recorded" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out of admin" }).click();
  await page.getByLabel("Staff email", { exact: true }).fill("mfa@example.com");
  await page.getByLabel("Password", { exact: true }).fill("staff-password");
  await page.getByRole("button", { name: "Sign in to admin" }).click();
  await expect(page.getByRole("status")).toContainText("MFA is not supported");
  await expect(
    page.getByRole("navigation", { name: "Admin navigation" }),
  ).toHaveCount(0);
});
test("create a draft, edit publication, upload media and adjust its first variant", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  await staffLogin(page);
  await page.goto("/admin/products/new");
  await page
    .getByLabel("Product name", { exact: true })
    .fill("Reviewable test mug");
  await page
    .getByLabel("Product URL slug", { exact: true })
    .fill("reviewable-test-mug");
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("1");
  await page.getByLabel("SKU", { exact: true }).fill("REVIEW-MUG");
  await page.getByLabel("Regular price (৳)", { exact: true }).fill("123.45");
  await page
    .getByRole("button", { name: "Create draft product", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/products\/2$/);
  await expect(page.getByText("Status: draft", { exact: true })).toBeVisible();
  await page
    .getByRole("combobox", { name: "Publication status", exact: true })
    .selectOption("published");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(
    page.getByText("Status: published", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "mug.webp",
    mimeType: "image/webp",
    buffer: readFileSync("public/images/mug.webp"),
  });
  await page
    .getByLabel("Image description", { exact: true })
    .fill("Reviewable mug");
  await page.getByRole("button", { name: "Upload image", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "Reviewable mug", exact: true }),
  ).toHaveAttribute("src", /\/api\/v1\/admin\/products\/2\/images\//);
  await page.getByRole("link", { name: "Adjust stock for REVIEW-MUG" }).click();
  await page
    .getByLabel("Quantity change (+ to add, − to remove)", { exact: true })
    .fill("5");
  await page
    .getByLabel("Reason for adjustment", { exact: true })
    .fill("Initial stock received");
  await page
    .getByRole("button", { name: "Record adjustment", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Adjustment recorded" }),
  ).toBeVisible();
  await expect(
    page.getByText("Physical: 5 · Reserved: 0 · Available: 5", { exact: true }),
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});
test("uncertain stock writes retain the same idempotency key through refresh", async ({
  page,
}) => {
  await staffLogin(page);
  await page.goto("/admin/inventory?product=1&variant=11");
  const payloads: string[] = [];
  let drop = true;
  await page.route("**/api/v1/admin/inventory/adjustments", async (route) => {
    payloads.push(route.request().postData() ?? "");
    if (drop) {
      drop = false;
      await route.fetch();
      await route.abort("failed");
    } else await route.continue();
  });
  await page
    .getByLabel("Quantity change (+ to add, − to remove)", { exact: true })
    .fill("3");
  await page
    .getByLabel("Reason for adjustment", { exact: true })
    .fill("Incoming stock");
  await page
    .getByRole("button", { name: "Record adjustment", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Pending adjustment" }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("Cannot reach");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Pending adjustment" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Retry same adjustment" }).click();
  await expect(
    page.getByRole("heading", { name: "Adjustment recorded" }),
  ).toBeVisible();
  expect(payloads).toHaveLength(2);
  expect(payloads[0]).toBe(payloads[1]);
  await expect(
    page.getByText("Physical: 11 · Reserved: 0 · Available: 11", {
      exact: true,
    }),
  ).toBeVisible();
});
test("category, brand and attribute management support editing and confirmation", async ({
  page,
}) => {
  await staffLogin(page);
  await page.goto("/admin/categories");
  await page
    .getByLabel("Category name", { exact: true })
    .fill("Desk accessories");
  await page
    .getByLabel("Category URL slug", { exact: true })
    .fill("desk-accessories");
  await page
    .getByRole("button", { name: "Save category", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Desk accessories", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete Desk accessories", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Delete Desk accessories" });
  await expect(dialog).toBeVisible();
  await page
    .getByRole("button", {
      name: "Confirm delete desk accessories",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Desk accessories", exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin/brands");
  await page.getByLabel("Brand name", { exact: true }).fill("Test brand");
  await page.getByLabel("Brand URL slug", { exact: true }).fill("test-brand");
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Test brand", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Edit Test brand", exact: true })
    .click();
  await page.getByLabel("Active", { exact: true }).uncheck();
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(
    page.getByText("test-brand · Inactive", { exact: true }),
  ).toBeVisible();
  await page.goto("/admin/attributes");
  const create = page.locator("form").filter({
    has: page.getByRole("heading", { name: "Create attribute", exact: true }),
  });
  await create.getByLabel("Attribute name", { exact: true }).fill("Size");
  await create.getByLabel("Attribute slug", { exact: true }).fill("size");
  await create
    .getByRole("button", { name: "Save attribute", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Edit Size", exact: true }),
  ).toBeVisible();
  await page.getByLabel("New Size value", { exact: true }).fill("Small");
  const valueForm = page
    .getByLabel("New Size value", { exact: true })
    .locator("..")
    .locator("..");
  await valueForm
    .getByRole("button", { name: "Add value", exact: true })
    .click();
  await expect(page.getByLabel("Rename Small", { exact: true })).toBeVisible();
});
test("expired staff session removes protected data and returns to login", async ({
  page,
}) => {
  await staffLogin(page);
  await page.goto("/admin/products");
  await expect(
    page.getByRole("link", { name: "Everyday stoneware mug", exact: true }),
  ).toBeVisible();
  await page.route("**/api/v1/admin/account/profile", (route) =>
    route.fulfill({
      status: 401,
      json: {
        success: false,
        error: { code: "SESSION_EXPIRED", message: "Staff session expired" },
      },
    }),
  );
  await page.getByRole("button", { name: "Refresh access" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(
    page.getByRole("navigation", { name: "Admin navigation" }),
  ).toHaveCount(0);
});

test("staff access management is read-only for delegates and unavailable without permission", async ({
  page,
}) => {
  await staffLogin(page, "catalog@example.com");
  await page.goto("/admin/staff");
  await expect(
    page.getByRole("heading", { name: "Access unavailable" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out of admin" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await staffLogin(page, "access-reader@example.com");
  await page.goto("/admin/staff");
  await expect(
    page.getByText("Read-only access.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Test Owner", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create staff", exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin/roles");
  await expect(
    page.getByRole("heading", { name: "Permission catalog" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Edit Catalog team", exact: true }),
  ).toHaveCount(0);
});

test("super admin creates staff, assigns roles and changes account status", async ({
  page,
}) => {
  await staffLogin(page, "owner@example.com");
  await page.goto("/admin/staff");
  await page.getByLabel("Full name", { exact: true }).fill("New teammate");
  await page
    .getByLabel("Staff email", { exact: true })
    .fill("teammate@example.com");
  await page
    .getByLabel("Initial password", { exact: true })
    .fill("new-private-password");
  await page.getByRole("button", { name: "Create staff", exact: true }).click();
  const account = page.locator("article").filter({
    has: page.getByRole("heading", { name: "New teammate", exact: true }),
  });
  await expect(account).toContainText("Roles: None");
  await account
    .getByRole("button", { name: "Edit New teammate", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "Catalog team", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Save staff roles", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Save staff roles" }),
  ).toContainText("Catalog team");
  await page
    .getByRole("button", { name: "Confirm save staff roles", exact: true })
    .click();
  await expect(account).toContainText("Roles: Catalog team");
  await account
    .getByRole("button", { name: "Suspend New teammate", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm suspend new teammate", exact: true })
    .click();
  await expect(account.getByText("Suspended", { exact: true })).toBeVisible();
  await account
    .getByRole("button", { name: "Activate New teammate", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm activate new teammate", exact: true })
    .click();
  await expect(account.getByText("Active", { exact: true })).toBeVisible();
  const ownerCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Test Owner", exact: true }),
  });
  await expect(
    ownerCard.getByRole("button", { name: "Delete Test Owner", exact: true }),
  ).toBeDisabled();
  await ownerCard
    .getByRole("button", {
      name: "Remove super admin from Test Owner",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Confirm remove super admin from test owner",
      exact: true,
    })
    .click();
  await expect(page.getByRole("alert")).toHaveText(
    "Keep at least one active superadmin",
  );
  await expect(ownerCard).toContainText("Super admin");
});

test("custom roles replace permissions and system roles stay read-only", async ({
  page,
}) => {
  await staffLogin(page, "owner@example.com");
  await page.goto("/admin/roles");
  await expect(
    page.getByRole("button", { name: "Edit Owner", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Delete Owner", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Role name", { exact: true }).fill("Stock team");
  await page.getByLabel("Role slug", { exact: true }).fill("stock-team");
  await page.getByRole("button", { name: "Save role", exact: true }).click();
  const role = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Stock team", exact: true }),
  });
  await expect(role).toContainText("Permissions: None");
  await role
    .getByRole("button", { name: "Edit Stock team", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "inventory.adjust", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Save role permissions", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm save role permissions", exact: true })
    .click();
  await expect(role).toContainText("Permissions: inventory.adjust");
  await role
    .getByRole("button", { name: "Delete Stock team", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm delete stock team", exact: true })
    .click();
  await expect(role).toHaveCount(0);
});

test("admin login reuses its validated response and staff options load only when editing", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/admin/")) requests.push(request.url());
  });
  const profile = page.waitForResponse((response) =>
    response.url().includes("/api/v1/admin/account/profile"),
  );
  await page.goto("/admin/login");
  await profile;
  await page
    .getByLabel("Staff email", { exact: true })
    .fill("owner@example.com");
  await page.getByLabel("Password", { exact: true }).fill("staff-password");
  await page
    .getByRole("button", { name: "Sign in to admin", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Store administration" }),
  ).toBeVisible();
  expect(
    requests.filter((url) => url.includes("/account/profile")),
  ).toHaveLength(1);
  await page
    .getByRole("navigation", { name: "Admin navigation" })
    .getByRole("link", { name: "Staff", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Test Staff", exact: true }),
  ).toBeVisible();
  expect(
    requests.filter((url) => /\/admin\/(roles|permissions)/.test(url)),
  ).toEqual([]);
  await page
    .getByRole("button", { name: "Edit Test Staff", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Catalog team", exact: true }),
  ).toBeVisible();
  expect(requests.filter((url) => url.includes("/admin/roles"))).toHaveLength(
    1,
  );
  expect(requests.filter((url) => url.includes("/admin/permissions"))).toEqual(
    [],
  );
  requests.length = 0;
  await page
    .getByRole("navigation", { name: "Admin navigation" })
    .getByRole("link", { name: "Roles and permissions", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Permission catalog", exact: true }),
  ).toBeVisible();
  expect(requests.filter((url) => url.includes("/admin/roles"))).toHaveLength(
    1,
  );
  expect(
    requests.filter((url) => url.includes("/admin/permissions")),
  ).toHaveLength(1);
});
