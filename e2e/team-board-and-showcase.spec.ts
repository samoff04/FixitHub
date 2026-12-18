import { test, expect } from "@playwright/test";
import { login, newUser, register } from "./helpers";

test("leader runs a task through the board and publishes to the showcase", async ({ page, request }) => {
  const leader = newUser("lead");
  await register(request, leader);
  await login(page, leader);

  const created = await page.request.post("/api/teams", {
    data: { name: `E2E team ${Date.now()}`, description: "Created by the end-to-end suite", maxMembers: 4 },
  });
  expect(created.status()).toBe(201);
  const { team } = await created.json();

  await page.goto(`/teams/${team.id}?tab=board`);
  await page.getByLabel("Task title").fill("Write the README");
  await page.getByRole("button", { name: "Add" }).click();

  const todo = page.getByRole("region", { name: "To do" });
  await expect(todo.getByText("Write the README")).toBeVisible();

  await todo.getByRole("button", { name: "Move forward" }).click();
  await expect(page.getByRole("region", { name: "In progress" }).getByText("Write the README")).toBeVisible();

  await page.goto(`/teams/${team.id}?tab=showcase`);
  await page.getByRole("button", { name: "Publish project" }).click();
  await page.getByLabel("Project name").fill("Board demo");
  await page.getByLabel("What did you build?").fill("A small project published by the automated test suite.");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Board demo")).toBeVisible();

  await page.goto("/showcase");
  await expect(page.getByRole("heading", { name: "Board demo" })).toBeVisible();
});

test("outsiders can't read a team's board or upvote their own project", async ({ browser, request }) => {
  const owner = newUser("own");
  const outsider = newUser("out");
  await register(request, owner);
  await register(request, outsider);

  const ownerCtx = await browser.newContext();
  const ownerPage = await ownerCtx.newPage();
  await login(ownerPage, owner);
  const { team } = await (await ownerPage.request.post("/api/teams", { data: { name: `E2E private ${Date.now()}`, description: "Access control check" } })).json();

  const outsiderCtx = await browser.newContext();
  const outsiderPage = await outsiderCtx.newPage();
  await login(outsiderPage, outsider);
  const board = await outsiderPage.request.get(`/api/teams/${team.id}/tasks`);
  expect(board.status()).toBe(403);
  const add = await outsiderPage.request.post(`/api/teams/${team.id}/tasks`, { data: { title: "Sneaky" } });
  expect(add.status()).toBe(403);

  await ownerPage.request.put(`/api/teams/${team.id}/project`, {
    data: { title: "Owned project", summary: "Twenty characters minimum, here it is." },
  });
  const { project } = await (await ownerPage.request.get(`/api/teams/${team.id}/project`)).json();
  const self = await ownerPage.request.post(`/api/projects/${project.id}/upvote`);
  expect(self.status()).toBe(409);
  const other = await outsiderPage.request.post(`/api/projects/${project.id}/upvote`);
  expect(other.ok()).toBeTruthy();

  await ownerCtx.close();
  await outsiderCtx.close();
});
