import { test, expect } from "@playwright/test";
import { login, newUser, register } from "./helpers";

test("protected pages redirect signed-out visitors to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("register, sign in, reach the app and keep the theme across reloads", async ({ page, request }) => {
  const user = newUser("auth");
  await register(request, user);
  await login(page, user);

  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Discover" }).first()).toBeVisible();

  await page.getByRole("button", { name: /switch to dark theme/i }).first().click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("duplicate registration is rejected", async ({ request }) => {
  const user = newUser("dup");
  await register(request, user);
  const again = await request.post("/api/auth/register", { data: user });
  expect(again.status()).toBe(409);
});
