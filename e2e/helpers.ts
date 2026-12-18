import { randomBytes } from "crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

export type TestUser = { name: string; username: string; email: string; password: string };

/** Throwaway account with random credentials, generated per run. Nothing here is a real or fixed login. */
export function newUser(label: string): TestUser {
  const id = randomBytes(4).toString("hex");
  return {
    name: `E2E ${label} ${id}`,
    username: `e2e_${label}_${id}`.slice(0, 24),
    email: `e2e-${label}-${id}@example.test`,
    password: randomBytes(12).toString("base64url"),
  };
}

export async function register(request: APIRequestContext, user: TestUser) {
  const res = await request.post("/api/auth/register", { data: user });
  expect(res.status(), await res.text()).toBe(201);
}

export async function login(page: Page, user: TestUser) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|profile)/);
}
