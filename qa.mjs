import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(5000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 150));
});
const base = "http://127.0.0.1:5173",
  goto = async (path) => {
    await p.goto(base + path);
    await p.waitForSelector("main,form");
    await p.evaluate(() => document.fonts.ready);
  },
  btn = (name) => p.getByRole("button", { name, exact: true }).first().click(),
  size = (width) =>
    p.setViewportSize({ width, height: width < 700 ? 844 : 900 }),
  count = async (n) => {
    await p.waitForFunction(
      (n) => document.querySelectorAll("article").length === n,
      n,
    );
  },
  check = (v, m) => {
    if (!v) throw Error(m);
  };
fs.mkdirSync("qa", { recursive: true });
const shot = async (name) => {
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "qa/" + name + ".png" });
};
try {
  if (!process.argv.includes("--admin")) {
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await goto("/");
    await shot("desktop");
    await p.waitForFunction(
      () => document.querySelector(".controls").innerText.includes("02"),
      null,
      { timeout: 12000 },
    );
    await btn("Previous slide");
    await btn("Next slide");
    await btn("Pause");
    await p.waitForTimeout(1300);
    check(
      await p
        .locator(".controls")
        .innerText()
        .then((t) => t.includes("02")),
      "slider",
    );
    await size(390);
    await p.reload();
    await shot("mobile");
    await btn("Open menu");
    await p.locator(".menu a").nth(1).click();
    await count(104);
    await shot("gallery-mobile");
    await size(1440);
    await p.evaluate(async () => {
      for (const img of document.querySelectorAll("article img")) {
        img.loading = "eager";
        await img.decode();
      }
    });
    await shot("gallery");
    for (const b of await p.locator(".cats button").all()) {
      await b.click();
      check((await p.locator("article").count()) > 0, "category");
    }
    await btn("All Works");
    await btn("Filters");
    for (const b of await p.locator("fieldset button").all()) {
      await b.click();
      check(
        await b.evaluate((el) => el.classList.contains("active")),
        "filter " + (await b.textContent()),
      );
      await b.click();
    }
    await btn("Minimalist");
    await btn("Almond");
    await btn("Nude");
    await btn("Clear all");
    await btn("Close");
    for (let l of ["Grid", "Editorial", "Masonry"]) await btn(l);
    for (let i = 0; i < 4; i++)
      await p.locator(".bar select").selectOption({ index: i });
    await p.locator("article a").nth(1).click();
    await shot("viewer");
    await btn("Next photo");
    await btn("Zoom");
    await p.keyboard.press("Escape");
    await count(104);
    await p.locator("article a").nth(2).click();
    await p.goBack();
    await count(104);
    await goto("/work/piya-cherry-french");
    await btn("Close viewer");
    await goto("/collections");
    await shot("collections");
    await p.locator(".directory a").first().click();
    await count(22);
    console.log("public passed");
    for (let path of [
      "/",
      "/gallery",
      "/collections",
      "/admin/login",
      "/admin",
      "/admin/upload",
      "/admin/portfolio",
    ]) {
      await goto(path);
      if (path === "/admin/login") await btn("Open local demo");
      if (path === "/admin") {
        await shot("admin");
        await size(390);
        await shot("admin-mobile");
      }
      if (path === "/admin/upload") await shot("upload");
      for (let w of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
        await size(w);
        await p.waitForTimeout(80);
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          console.log("overflow", path, w);
      }
      await size(1440);
    }
    console.log("responsive passed");
  } else {
    await goto("/admin/login");
    await btn("Open local demo");
  }
  for (const type of ["categories", "collections"]) {
    await goto("/admin/" + type);
    await btn(type === "categories" ? "New category" : "New collection");
    await p.getByLabel("Name", { exact: true }).fill("Test");
    await btn("Save");
    await p
      .locator(".item")
      .filter({ hasText: "Test" })
      .getByText("Delete")
      .click();
    await p.locator("dialog").getByText("Delete", { exact: true }).click();
  }
  for (let i of [1, 2]) {
    await goto("/admin/upload");
    await p
      .getByLabel("Photographs", { exact: true })
      .setInputFiles(["public/originals/original-01.webp", "public/originals/original-02.webp"].slice(0, i));
    await p.getByLabel("Work title").fill("QA " + i);
    await p.waitForFunction(
      (i) => document.querySelectorAll(".library img").length === i,
      i,
      { timeout: 25000 },
    );
    await btn("Publish Now");
    await p.waitForURL("**/portfolio");
    await p.reload();
    await p.getByText("QA " + i, { exact: true }).waitFor();
  }
  await p.locator(".item").first().getByText("Edit").click();
  await p.getByLabel("Work title").fill("Updated");
  await btn("Hide");
  await p.waitForURL("**/portfolio");
  await goto("/gallery");
  await count(105);
  await goto("/admin/portfolio");
  await btn("Delete work");
  await p.locator("dialog").getByText("Delete", { exact: true }).click();
  await goto("/admin/appearance");
  check(
    (await p.getByText("Remove demo content").count()) === 0,
    "Imported photos must not be treated as samples",
  );
  await goto("/gallery");
  await count(105);
  await p.reload();
  await count(105);
  check(
    await p
      .locator("article img")
      .first()
      .evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth > 0;
      }),
    "upload persistence",
  );
  console.log("admin passed");
} catch (e) {
  console.log(String(e).slice(0, 600));
  await shot("failure");
  process.exitCode = 1;
} finally {
  console.log(errors.slice(0, 5));
  await browser.close();
  let files = fs.readdirSync("qa").filter((x) => x.endsWith(".png"));
  await sharp({
    create: {
      width: 1050,
      height: Math.ceil(files.length / 3) * 225,
      channels: 3,
      background: "#333",
    },
  })
    .composite(
      await Promise.all(
        files.map(async (f, i) => ({
          input: await sharp("qa/" + f)
            .resize(348, 223, { fit: "contain" })
            .png()
            .toBuffer(),
          left: (i % 3) * 350,
          top: Math.floor(i / 3) * 225,
        })),
      ),
    )
    .jpeg()
    .toFile("proof.jpg");
}
