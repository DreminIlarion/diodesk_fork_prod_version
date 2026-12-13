import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 930 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:3003");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const ready = () => p.waitForSelector("article[aria-busy=false]");
  await ready();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "node_modules/desk.png" });
  await click("Фильтры");
  await p.locator(".option").first().click();
  await click("Готово");
  await p.waitForSelector(".reset");
  await p.locator(".reset").click();
  await p.locator("input").fill("геозоны");
  await p.waitForTimeout(420);
  assert.equal(await p.locator(".row:not(.labels)").count(), 1);
  await click("Очистить");
  await click("Канбан");
  await p.waitForSelector(".board");
  await click("Аналитика");
  await p.waitForSelector(".chart");
  await click("Новая задача");
  await p.locator("form input").first().fill("Тест прототипа");
  await click("Создать");
  await p.getByText("Тест прототипа", { exact: true }).waitFor();
  await click("Изменить");
  await p.locator("select").nth(1).selectOption("4");
  await click("Сохранить");
  await p.waitForSelector(".detail .s4");
  await p.keyboard.press("Control+k");
  await p.locator("dialog input").fill("Дублируются");
  await p.waitForTimeout(250);
  await p.keyboard.press("Enter");
  await p.getByRole("heading", { name: /Дублируются/ }).waitFor();
  await click("Светлая тема");
  await click("Тёмная тема");
  for (const width of [390, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    for (const path of width === 390
      ? [
          "tasks",
          "tasks/board",
          "tasks/stats",
          "home",
          "project/0",
          "new/task/0/",
          "item/0",
          "projects",
        ]
      : ["tasks"]) {
      await p.goto("http://localhost:3003/#" + path);
      await p.waitForTimeout(540);
      await ready();
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      console.log(path, width, overflow);
      if (width === 390 && path === "tasks")
        await p.screenshot({ path: "node_modules/mobile.png" });
      if (overflow > 1) errors.push([width, path, overflow]);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
