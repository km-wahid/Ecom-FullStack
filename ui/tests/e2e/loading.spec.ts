import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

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
async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Staff email", { exact: true })
    .fill("staff@example.com");
  await page.getByLabel("Password", { exact: true }).fill("staff-password");
  await page
    .getByRole("button", { name: "Sign in to admin", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Store administration" }),
  ).toBeVisible();
}

test("staff session and sign-in show loading indicators until their requests settle", async ({
  page,
}) => {
  let releaseProfile = () => {};
  const profileGate = new Promise<void>((resolve) => {
    releaseProfile = resolve;
  });
  await page.route("**/api/v1/admin/account/profile", async (route) => {
    await profileGate;
    await route.continue();
  });
  await page.goto("/admin/products");
  await expect(
    page.getByRole("status").filter({ hasText: "Checking staff access…" }),
  ).toBeVisible();
  await expect(
    page.locator('[aria-label="Checking staff access…"] .skeleton'),
  ).toHaveCount(3);
  releaseProfile();
  await expect(page).toHaveURL(/\/admin\/login$/);
  let releaseLogin = () => {};
  const loginGate = new Promise<void>((resolve) => {
    releaseLogin = resolve;
  });
  await page.route("**/api/v1/admin/auth/login", async (route) => {
    await loginGate;
    await route.continue();
  });
  await page
    .getByLabel("Staff email", { exact: true })
    .fill("staff@example.com");
  await page.getByLabel("Password", { exact: true }).fill("staff-password");
  await page
    .getByRole("button", { name: "Sign in to admin", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Signing in…", exact: true }),
  ).toBeDisabled();
  const progress = page.getByRole("progressbar", {
    name: "Signing in…",
    exact: true,
  });
  await expect(progress).toBeVisible();
  await expect(progress).not.toHaveAttribute("aria-valuenow");
  releaseLogin();
  await expect(
    page.getByRole("heading", { name: "Store administration" }),
  ).toBeVisible();
  await expect(progress).toHaveCount(0);
});

test("product skeletons stop on an error and return while an explicit retry is pending", async ({
  page,
}) => {
  await signIn(page);
  let release = () => {};
  let gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route("**/api/v1/admin/products?*", async (route) => {
    const attempt = ++requests;
    await gate;
    if (attempt === 1)
      await route.fulfill({
        status: 503,
        json: {
          success: false,
          error: { code: "UNAVAILABLE", message: "Unavailable" },
        },
      });
    else await route.continue();
  });
  await page.goto("/admin/products");
  const loading = page
    .getByRole("status")
    .filter({ hasText: "Loading products…" });
  await expect(loading).toBeVisible();
  await expect(
    page.locator('[aria-label="Loading products…"] .skeleton'),
  ).toHaveCount(3);
  release();
  await expect(page.getByRole("alert")).toContainText("could not complete");
  await expect(loading).toHaveCount(0);
  expect(requests).toBe(1);
  gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(loading).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Try again", exact: true }),
  ).toBeDisabled();
  release();
  await expect(
    page.getByRole("link", { name: "Everyday stoneware mug", exact: true }),
  ).toBeVisible();
  await expect(loading).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("reduced-motion loading indicators remain visible without continuous animation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/v1/admin/auth/login", (route) => route.abort());
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/admin/account/profile", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/admin/products");
  const status = page
    .getByRole("status")
    .filter({ hasText: "Checking staff access…" });
  await expect(status).toBeVisible();
  const spinner = status.locator('span[aria-hidden="true"]');
  await expect(spinner).toHaveCSS("animation-name", "none");
  release();
  await expect(page).toHaveURL(/\/admin\/login$/);
});
