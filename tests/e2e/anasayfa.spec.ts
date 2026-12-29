import { expect, type Page, test } from "@playwright/test";

const YAVAS = !!process.env.CI;
const kare = (p: Page) => p.locator("canvas").getAttribute("data-kare").then(Number);
const sahne = (p: Page) => expect.poll(() => p.locator("canvas").getAttribute("data-kare"), { timeout: YAVAS ? 120_000 : 40_000 }).not.toBeNull();

// LED videosu ekran kartsız makinede sahneyi sürekli çizdirip sayfayı yavaşlatır; burada afiş yeter.
test.beforeEach(({ page }) => page.route("**/led/*.mp4", (r) => r.fulfill({ status: 204 })));

for (const [ad, width, height] of [["telefon", 375, 812], ["masaustu", 1440, 900]] as const) {
  test(`${ad}: ana sayfa turu hatasız kayar, taşma yok, çizim bütçesi tutar`, async ({ page }, bilgi) => {
    const hatalar: string[] = [];
    page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
    page.on("pageerror", (e) => hatalar.push(e.message));
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Koltuğundan sahayı gör.");
    await sahne(page);
    for (let i = 0; i < 6; i++) {
      await page.evaluate((n) => document.getElementById(`durak-${n}`)!.scrollIntoView({ behavior: "instant" }), i);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: bilgi.outputPath(`${ad}-${i}.png`) });
      expect(Number(await page.locator("canvas").getAttribute("data-cizim"))).toBeLessThanOrEqual(100);
      expect(Number(await page.locator("canvas").getAttribute("data-ucgen"))).toBeLessThanOrEqual(350_000);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(hatalar).toEqual([]);
  });
}

test("ana sayfada tekerlek sayfayı kaydırır, sayfa durunca çizim de durur", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await sahne(page);
  await page.mouse.move(900, 450);
  await page.mouse.wheel(0, 1200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(YAVAS ? 15_000 : 3000);
  const once = await kare(page);
  await page.waitForTimeout(3000);
  expect(await kare(page)).toBe(once);
});

test("ana sayfadan seçilen koltuk açılır, geri dönünce tur yeniden kurulur", async ({ page }) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/");
  // Sahne kurulmuşken geçilir: tur kamerası sayfa sökülürken de çalışır.
  await sahne(page);
  await page.locator("polygon[data-blok=kuzey-ust-c]").click();
  await page.getByLabel("Sıra", { exact: true }).selectOption("5");
  await page.getByRole("button", { name: "Sonraki koltuk" }).click();
  const koltuk = await page.getByLabel("Koltuk", { exact: true }).inputValue();
  await page.getByRole("link", { name: "Bu koltuğa otur" }).click();
  await expect(page).toHaveURL(new RegExp(`/stadyum/kuzey-ust-c\\?sira=5&koltuk=${koltuk}$`));
  await expect(page.locator("[data-plaka] dd")).toHaveText(["C", "5", koltuk], { timeout: YAVAS ? 120_000 : 40_000 });
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Koltuğundan sahayı gör.");
  await sahne(page);
  await expect(page.locator("canvas")).toHaveCount(1);
  expect(hatalar).toEqual([]);
});

test("WebGL yoksa ana sayfa yine okunur ve plan çalışır", async ({ page }) => {
  await page.addInitScript(() => {
    const asil = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tur: string, ...a: unknown[]) {
      return tur.startsWith("webgl") ? null : (asil as (...x: unknown[]) => unknown).call(this, tur, ...a);
    } as typeof asil;
  });
  await page.goto("/");
  await expect(page.getByText("Tarayıcın 3B görüntüyü açamıyor")).toHaveCount(0);
  await page.locator("polygon[data-blok=maraton-ust-c]").click();
  await expect(page.getByRole("link", { name: "Bu koltuğa otur" })).toHaveAttribute("href", /maraton-ust-c/);
});

test("gece ve gündüz ışığı değişir", async ({ page }) => {
  await page.goto("/stadyum");
  await expect(page.getByText("Stadyum kuruluyor…")).toBeHidden({ timeout: YAVAS ? 120_000 : 40_000 });
  await page.getByRole("button", { name: "Gündüz ışığına geç" }).click();
  await expect(page.getByRole("button", { name: "Gece ışığına geç" })).toBeVisible();
});
