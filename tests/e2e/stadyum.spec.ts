import { brotliCompressSync, constants } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";

const tuval = (p: Page) => p.locator("canvas");
const olcum = (p: Page, ad: string) => tuval(p).getAttribute(`data-${ad}`).then(Number);

/** GPU'suz makinede tek kare saniyeler sürebilir; beklemeler ona göre uzar, sınırlar değişmez. */
const YAVAS = !!process.env.CI;

// Loca şeridindeki video sahneyi sürekli çizdirir. Kare sayan testler videosuz, afişle çalışır.
test.beforeEach(({ page }) => page.route("**/led/*.mp4", (r) => r.fulfill({ status: 204 })));

async function hazir(p: Page) {
  await expect(p.getByText("Stadyum kuruluyor…")).toBeHidden({ timeout: YAVAS ? 120_000 : 40_000 });
}
/** Kamera geçişi ve LED yüklemesi bitene, yani yeni kare gelmeyene kadar bekler. */
async function durulsun(p: Page) {
  await p.waitForLoadState("networkidle");
  let onceki = -1;
  let ayni = 0;
  // LED 8 saniyede bir kare çizdirir; bekleme penceresi ondan kısa kalmalı.
  await expect.poll(async () => {
    const k = await olcum(p, "kare");
    ayni = k === onceki ? ayni + 1 : 0;
    onceki = k;
    return ayni;
  }, { intervals: [YAVAS ? 2500 : 1200], timeout: YAVAS ? 120_000 : 40_000 }).toBeGreaterThanOrEqual(YAVAS ? 2 : 1);
}

for (const [ad, width, height] of [["telefon", 375, 812], ["tablet", 768, 1024], ["masaustu", 1440, 900]] as const) {
  test(`${ad}: stadyum ilk açılışta görünür, siyah ekran yok, yatay taşma yok`, async ({ page }, bilgi) => {
    const hatalar: string[] = [];
    page.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
    page.on("pageerror", (e) => hatalar.push(e.message));
    await page.setViewportSize({ width, height });
    await page.goto("/stadyum");
    await hazir(page);
    await durulsun(page);
    await page.screenshot({ path: bilgi.outputPath(`${ad}-genel.png`) });

    const kutu = (await tuval(page).boundingBox())!;
    const orta = await page.screenshot({ clip: { x: kutu.x + kutu.width * 0.3, y: kutu.y + kutu.height * 0.3, width: kutu.width * 0.4, height: kutu.height * 0.4 } });
    const renkler = await page.evaluate(async (b64) => {
      const r = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const t = Object.assign(document.createElement("canvas"), { width: r.width, height: r.height });
      const c = t.getContext("2d")!;
      c.drawImage(r, 0, 0);
      const v = c.getImageData(0, 0, r.width, r.height).data;
      let yesil = 0, siyah = 0;
      for (let i = 0; i < v.length; i += 4) {
        if (v[i + 1] > v[i] * 1.15 && v[i + 1] > v[i + 2] * 1.15) yesil++;
        if (v[i] + v[i + 1] + v[i + 2] < 24) siyah++;
      }
      return { yesil: yesil / (v.length / 4), siyah: siyah / (v.length / 4) };
    }, orta.toString("base64"));
    // Opak çatı ve saha kenarı panoları genel görünümde çimin bir kısmını örter.
    expect(renkler.yesil).toBeGreaterThan(0.1);
    expect(renkler.siyah).toBeLessThan(0.1);

    // Blok seçiliyken de çizim bütçesi tutmalı.
    await page.getByLabel("Kat").selectOption("alt", { force: true });
    await durulsun(page);
    expect(await olcum(page, "cizim")).toBeLessThanOrEqual(100);

    await page.getByRole("button", { name: "Bu koltuktan gör" }).click();
    await expect(page.getByRole("button", { name: /^Stadyum.* dön$/ })).toBeVisible();
    await page.waitForTimeout(1500);
    await durulsun(page);
    await page.screenshot({ path: bilgi.outputPath(`${ad}-koltuk.png`) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await olcum(page, "cizim")).toBeLessThanOrEqual(100);
    expect(await olcum(page, "ucgen")).toBeLessThanOrEqual(350_000);
    expect(hatalar).toEqual([]);
  });
}

test("ilk yük ve JavaScript bütçesi tutuyor", async ({ page }) => {
  const istekler: Promise<{ tur: string; boy: number }>[] = [];
  // Yerel sunucu gzip, Vercel Brotli kullanır. Metin dosyaları orta seviye Brotli ile ölçülür.
  page.on("requestfinished", (r) => istekler.push((async () => {
    const tur = r.resourceType();
    if (!["script", "document", "stylesheet"].includes(tur)) return { tur, boy: (await r.sizes()).responseBodySize };
    const govde = await (await r.response())!.body();
    return { tur, boy: brotliCompressSync(govde, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length };
  })()));
  // LED ve pano görselleri stadyum göründükten sonra istenir; hepsi sayılmalı.
  const gorseller = Promise.all(["/led/", "/pano/stat-adi", "/pano/reklam-portalgrup", "/cati/", "/cevre/", "/models/cevre"].map((y) => page.waitForResponse((r) => r.url().includes(y))));
  await page.goto("/stadyum");
  await hazir(page);
  await gorseller;
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  const hepsi = await Promise.all(istekler);
  const kb = (l: typeof hepsi) => Math.round(l.reduce((t, x) => t + x.boy, 0) / 1024);
  const js = kb(hepsi.filter((x) => x.tur === "script"));
  const toplam = kb(hepsi);
  console.log(`JavaScript ${js} KB, toplam ${toplam} KB`);
  expect(js).toBeLessThanOrEqual(350);
  expect(toplam).toBeLessThanOrEqual(2560);
  expect(hepsi.filter((x) => x.tur === "font").length).toBeLessThanOrEqual(2);
});

test("bağlantı aynı koltuğu açar, geri tuşu önceki görünüme döner", async ({ page }) => {
  await page.goto("/stadyum/maraton-alt-e?sira=12&koltuk=7");
  await hazir(page);
  await expect(page.getByLabel("Sıra", { exact: true })).toHaveValue("12");
  await expect(page.getByLabel("Koltuk", { exact: true })).toHaveValue("7");
  await expect(page).toHaveTitle(/Maraton Alt E, sıra 12, koltuk 7/);
  await page.getByRole("button", { name: "Sonraki koltuk" }).click();
  await expect(page).toHaveURL(/koltuk=8/);
  await page.getByRole("button", { name: /^Stadyum.* dön$/ }).click();
  await expect(page).toHaveURL(/maraton-alt-e$/);
  await page.goBack();
  await expect(page).toHaveURL(/sira=12&koltuk=8/);
  await expect(page.getByRole("button", { name: /^Stadyum.* dön$/ })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Koltuk", { exact: true })).toHaveValue("8");
});

test("hatalı bağlantı anlaşılır mesaj gösterir", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/stadyum/maraton-alt-e?sira=99&koltuk=7");
  await expect(page.locator("main [role=alert]")).toBeInViewport();
  await expect(page.locator("main [role=alert]")).toContainText("Sıralar 1-22 arasında");
  await page.goto("/stadyum/maraton-alt-e?sira=1&koltuk=90");
  await expect(page.locator("main [role=alert]")).toContainText("Koltuklar 1-29 arasında");
  const yanit = await page.goto("/stadyum/olmayan-blok");
  expect(yanit!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Bu blok bulunamadı" })).toBeVisible();
});

test("seçim yalnızca klavyeyle yapılır", async ({ page }) => {
  await page.goto("/stadyum");
  await hazir(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ana sayfa" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Bloklar" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Çatı" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "LED" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Dış cephe" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Gündüz ışığına geç" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Tribün")).toBeFocused();
  await page.keyboard.type("Mar");
  await expect(page.getByLabel("Tribün")).toHaveValue("maraton");
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    if (await page.getByRole("button", { name: "Bu koltuktan gör" }).evaluate((e) => e === document.activeElement)) break;
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/stadyum\/maraton-ust-e\?sira=\d+&koltuk=\d+/);
});

test("3B'de tıklanan yer koltuğa götürür, sürüklemek götürmez", async ({ page }) => {
  await page.goto("/stadyum");
  await hazir(page);
  // Gerçek çatı koltukları örter; seçim için kapatılır.
  await page.getByRole("button", { name: "Çatı" }).click();
  await durulsun(page);
  const k = (await tuval(page).boundingBox())!;
  const [x, y] = [k.x + k.width / 2, k.y + k.height * 0.31];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 4 });
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/stadyum$/);
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/\/stadyum\/maraton-(ust|alt)-[c-g]\?sira=/);
});

test("LED kapalıyken hareketsiz sahne hiç çizilmez", async ({ page }) => {
  await page.goto("/stadyum");
  await hazir(page);
  await page.getByRole("button", { name: "LED" }).click();
  await durulsun(page);
  const once = await olcum(page, "kare");
  await page.waitForTimeout(9000);
  expect(await olcum(page, "kare")).toBe(once);
});

test("loca şeridindeki video oynar; LED kapanınca durur", async ({ page }) => {
  await page.unroute("**/led/*.mp4");
  // Küçük sahne ekran kartsız makinede de art arda çizilebilir.
  await page.setViewportSize({ width: 900, height: 520 });
  await page.goto("/stadyum");
  await hazir(page);
  const ilk = await olcum(page, "kare");
  await expect.poll(async () => (await olcum(page, "kare")) - ilk).toBeGreaterThan(10);
  await page.getByRole("button", { name: "LED" }).click();
  await durulsun(page);
});

test("LED açıkken 8 saniyede tek kare çizilir, 'hareketi azalt' açıkken hiç", async ({ page }) => {
  await page.goto("/stadyum");
  await hazir(page);
  await page.waitForLoadState("networkidle");
  await durulsun(page);
  // Süre sayfanın içinde tutulur: yavaş makinede dışarıdan ölçülen pencere uzar, araya fazladan değişim girer.
  const anlar = await tuval(page).evaluate((c: HTMLCanvasElement) => new Promise<number[]>((bitti) => {
    const l: number[] = [];
    let kare = c.dataset.kare;
    const izle = new MutationObserver(() => { if (c.dataset.kare !== kare) { kare = c.dataset.kare; l.push(Math.round(performance.now())); } });
    izle.observe(c, { attributes: true, attributeFilter: ["data-kare"] });
    setTimeout(() => { izle.disconnect(); bitti(l); }, 17_500);
  }));
  expect(anlar.length).toBeGreaterThanOrEqual(2);
  // Art arda iki kare, bir değişimin iki kez çizildiği anlamına gelir.
  for (let i = 1; i < anlar.length; i++) expect(anlar[i] - anlar[i - 1], anlar.join()).toBeGreaterThan(3000);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await hazir(page);
  await page.waitForLoadState("networkidle");
  await durulsun(page);
  const sabit = await olcum(page, "kare");
  await page.waitForTimeout(9000);
  expect(await olcum(page, "kare")).toBe(sabit);
});

test("50 koltuk değişiminden sonra GPU nesneleri artmaz", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Nesne sayısı görüntü boyuna bağlı değildir; küçük sahne ekran kartsız makinede hızlı çizilir.
  await page.setViewportSize({ width: 900, height: 520 });
  await page.goto("/stadyum/fenerium-ust-e?sira=5&koltuk=4");
  await hazir(page);
  // Bir tur: dört tribünde blok değişimi ve 13 koltuk adımı. İlk tur, ilk kez görünen parçaları yükler.
  // Adımlar sayfanın içinde atılır; her biri çizilmeden ötekine geçilmez.
  const tur = async () => {
    const adim = await page.evaluate(async () => {
      const c = document.querySelector("canvas")!;
      const git = async (el: Element) => {
        const [kare, adres] = [c.dataset.kare, location.href];
        el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        for (const son = performance.now() + 20_000; c.dataset.kare === kare; await new Promise((t) => setTimeout(t, 15))) {
          if (performance.now() > son) throw new Error(`çizilmedi: ${location.href}`);
        }
        return Number(location.href !== adres);
      };
      let n = 0;
      for (const b of ["maraton-alt-a", "kuzey-ust-c", "guney-alt-m", "fenerium-ust-e"]) n += await git(document.querySelector(`polygon[data-blok=${b}]`)!);
      for (let i = 0; i < 13; i++) n += await git(document.querySelector(`button[aria-label="${i % 2 ? "Önceki" : "Sonraki"} koltuk"]`)!);
      return n;
    });
    expect(adim).toBe(17);
    await durulsun(page);
    return [await olcum(page, "geometri"), await olcum(page, "doku")];
  };
  const ilk = await tur();
  for (let i = 0; i < 3; i++) expect(await tur()).toEqual(ilk);
});

test("görsel indirme PNG üretir", async ({ page }) => {
  await page.goto("/stadyum/maraton-ust-c?sira=14&koltuk=20");
  await hazir(page);
  await durulsun(page);
  const indirme = page.waitForEvent("download");
  await page.getByRole("button", { name: "Görseli indir" }).click();
  const d = await indirme;
  expect(d.suggestedFilename()).toBe("maraton-ust-c-14-20.png");
  await d.saveAs(test.info().outputPath("kart.png"));
});

test("WebGL yoksa plan ve bilgiler çalışır", async ({ page }) => {
  await page.addInitScript(() => {
    const asil = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tur: string, ...a: unknown[]) {
      return tur.startsWith("webgl") ? null : (asil as (...x: unknown[]) => unknown).call(this, tur, ...a);
    } as typeof asil;
  });
  await page.goto("/stadyum");
  await expect(page.getByText("Tarayıcın 3B görüntüyü açamıyor")).toBeVisible();
  await page.locator("polygon[data-blok=maraton-alt-e]").click();
  await expect(page.getByText(/22 sıra, 704 koltuk/)).toBeVisible();
});

test("çatı kapanınca altındaki koltuk tıklanır, açıkken tıklanmaz", async ({ page }) => {
  await page.goto("/stadyum");
  await hazir(page);
  await durulsun(page);
  const k = (await tuval(page).boundingBox())!;
  const [x, y] = [k.x + k.width * 0.19, k.y + k.height * 0.48];
  const acik = await olcum(page, "cizim");
  await page.mouse.click(x, y);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/stadyum$/);
  await page.getByRole("button", { name: "Çatı" }).click();
  await durulsun(page);
  expect(await olcum(page, "cizim")).toBe(acik - 3);
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/\/stadyum\/kuzey-ust-/);
});

test("loca seçilir: numara menüden değişir, bağlantı aynı locayı açar, kale arkasında loca çıkmaz", async ({ page }) => {
  await page.goto("/stadyum/maraton-alt-e");
  await hazir(page);
  await page.getByLabel("Kat").selectOption("loca2");
  await page.getByLabel("Loca", { exact: true }).selectOption({ label: "115" });
  await page.getByRole("button", { name: "Bu koltuktan gör" }).click();
  await expect(page).toHaveURL(/\/stadyum\/maraton-loca-2\?sira=\d&koltuk=\d+/);
  await expect(page).toHaveTitle(/Maraton Loca 2, no 115/);
  await page.reload();
  await expect(page.getByLabel("Loca", { exact: true })).toHaveValue("15");
  await page.getByLabel("Tribün").selectOption("kuzey");
  await expect(page).toHaveURL(/\/stadyum\/kuzey-alt-/);
  await expect(page.getByLabel("Kat").locator("option")).toHaveCount(2);
});

test("fareyle üzerine gelinen koltuk gösterilir ve tıklanınca aynı koltuk açılır", async ({ page }) => {
  await page.goto("/stadyum/fenerium-ust-e?sira=12&koltuk=16");
  await hazir(page);
  await durulsun(page);
  const k = (await tuval(page).boundingBox())!;
  const [x, y] = [k.x + k.width * 0.4, k.y + k.height * 0.31];
  const ipucu = page.locator("[data-ipucu]");
  await page.mouse.move(x, y);
  await expect(ipucu).toContainText(/Maraton (Üst|Alt) [A-I]/);
  const yazi = (await ipucu.innerText()).match(/(\S+) ([A-I])\s+Sıra (\d+) · Koltuk (\d+)/)!;

  // Boşta duran imleç yeniden çizdirmez.
  await durulsun(page);
  const kare = await olcum(page, "kare");
  await page.waitForTimeout(1500);
  expect((await olcum(page, "kare")) - kare).toBeLessThanOrEqual(1);

  await page.mouse.click(x, y);
  const kat = yazi[1] === "Üst" ? "ust" : "alt";
  await expect(page).toHaveURL(new RegExp(`/maraton-${kat}-${yazi[2].toLowerCase()}\\?sira=${yazi[3]}&koltuk=${yazi[4]}$`));
  // Sahanın üstünde ve imleç sahneden çıkınca bilgi kalmaz.
  await page.mouse.move(k.x - 50, k.y + 300);
  await expect(ipucu).toBeHidden();
});

test("oturunca plaka koltuğu gösterir, bakış konisi sürükleyince döner, genel görünümde kalkar", async ({ page }) => {
  await page.goto("/stadyum/fenerium-alt-e?sira=12&koltuk=26");
  await hazir(page);
  await durulsun(page);
  const plaka = page.locator("[data-plaka]");
  await expect(plaka).toContainText("Fenerium Alt");
  await expect(plaka.locator("dd")).toHaveText(["E", "12", "26"]);
  const aci = async () => Number((await page.locator("#bakis").getAttribute("transform"))!.match(/-?\d+/)![0]);
  // Fenerium planda altta; sahaya bakan koni yukarıyı gösterir.
  expect(Math.abs(await aci())).toBeLessThan(5);
  const k = (await tuval(page).boundingBox())!;
  await page.mouse.move(k.x + 500, k.y + 400);
  await page.mouse.down();
  await page.mouse.move(k.x + 800, k.y + 400, { steps: 6 });
  await page.mouse.up();
  // Sahne sağa çekilince bakış sola döner.
  expect(await aci()).toBeLessThan(-15);
  await page.getByRole("button", { name: "Sonraki koltuk" }).click();
  await expect(plaka.locator("dd")).toHaveText(["E", "12", "27"]);
  await page.getByRole("button", { name: /^Stadyum.* dön$/ }).click();
  await expect(plaka).toBeHidden();
});

test("tribün adları doğru kenarda durur, stadyum dönünce onlar da döner, tıklanınca tribün seçilir", async ({ page }) => {
  await page.goto("/stadyum");
  await hazir(page);
  await durulsun(page);
  const orta = async (t: string) => { const k = (await page.locator(`#ad-${t}`).boundingBox())!; return [k.x + k.width / 2, k.y + k.height / 2]; };
  const [m, f, k, g] = await Promise.all(["maraton", "fenerium", "kuzey", "guney"].map(orta));
  expect(m[1]).toBeLessThan(k[1]);
  expect(f[1]).toBeGreaterThan(k[1]);
  expect(k[0]).toBeLessThan(m[0]);
  expect(g[0]).toBeGreaterThan(m[0]);
  for (const t of ["maraton", "fenerium", "kuzey", "guney"]) await expect(page.locator(`#ad-${t}`)).toHaveCSS("opacity", "1");

  await page.locator("#ad-kuzey").click();
  await expect(page).toHaveURL(/\/stadyum\/kuzey-/);

  const c = (await tuval(page).boundingBox())!;
  await page.mouse.move(c.x + 300, c.y + 450);
  await page.mouse.down();
  await page.mouse.move(c.x + 700, c.y + 450, { steps: 8 });
  await page.mouse.up();
  await durulsun(page);
  const donmus = await orta("maraton");
  expect(Math.abs(donmus[0] - m[0])).toBeGreaterThan(100);
});

test("dış cephe: girişler sokaktan açılır, bağlantı ve geri tuşu çalışır, cepheye tıklamak koltuk seçmez", async ({ page }, bilgi) => {
  await page.goto("/stadyum/maraton-alt-e");
  await hazir(page);
  await page.getByRole("button", { name: "Dış cephe" }).click();
  await expect(page).toHaveURL(/\?nokta=fenerium$/);
  const nav = page.getByRole("navigation", { name: "Dış cephe noktaları" });
  for (const [ad, id] of [["Kulüp girişi", "kulup-girisi"], ["Fener", "fener"], ["Atatürk", "ataturk"], ["Heykeller", "heykeller"], ["Fenerium Maraton", "fenerium-maraton"], ["Güney cephe", "guney-cephe"]]) {
    await nav.getByRole("button", { name: ad, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`nokta=${id}$`));
    await expect(page.locator("[data-nokta]")).toContainText(ad);
    await page.waitForTimeout(2000);
    await durulsun(page);
    await page.screenshot({ path: bilgi.outputPath(`${id}.png`) });
    expect(await olcum(page, "cizim")).toBeLessThanOrEqual(100);
    expect(await olcum(page, "ucgen")).toBeLessThanOrEqual(350_000);
  }
  const k = (await tuval(page).boundingBox())!;
  await page.mouse.click(k.x + k.width / 2, k.y + k.height / 2);
  await expect(page).toHaveURL(/nokta=guney-cephe$/);
  await page.goBack();
  await expect(page.locator("[data-nokta]")).toContainText("Fenerium Maraton");
  await page.reload();
  await expect(page.locator("[data-nokta]")).toContainText("Fenerium Maraton");
  await page.getByRole("button", { name: "Dış cephe" }).click();
  await expect(page.locator("[data-nokta]")).toBeHidden();
  await expect(page).not.toHaveURL(/nokta/);
});

test("1907 bölümü harfle seçilir", async ({ page }) => {
  await page.goto("/stadyum/fenerium-1907");
  await hazir(page);
  await page.getByLabel("Blok", { exact: true }).selectOption({ label: "C" });
  await page.getByRole("button", { name: "Bu koltuktan gör" }).click();
  await expect(page.locator("[data-plaka] dd").first()).toHaveText("C");
  await expect(page).toHaveTitle(/Fenerium 1907 C, sıra \d, koltuk \d+/);
});

test("ekran kartı bağlantısı kopup gelince sahne yeniden çizilir", async ({ page }) => {
  await page.goto("/stadyum/fenerium-ust-e?sira=12&koltuk=16");
  await hazir(page);
  await durulsun(page);
  const once = await olcum(page, "kare");
  await tuval(page).evaluate(async (c: HTMLCanvasElement) => {
    const ek = c.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    ek.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    ek.restoreContext();
  });
  await expect.poll(() => olcum(page, "kare")).not.toBe(once);
  await durulsun(page);
  expect(await olcum(page, "ucgen")).toBeGreaterThan(100_000);
});

test("dik telefonda sıra ve koltuk, menü açılmadan manzara görünürken değişir", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/stadyum/maraton-alt-e?sira=12&koltuk=16");
  await hazir(page);
  await page.getByRole("button", { name: "Sonraki koltuk" }).click();
  await page.getByRole("button", { name: "Arkadaki sıra" }).click();
  await expect(page).toHaveURL(/sira=13&koltuk=17/);
  await expect(page.getByLabel("Tribün")).toBeHidden();
  expect((await tuval(page).boundingBox())!.height).toBeGreaterThan(640 * 0.5);

  // Açık menünün dışına dokunmak yalnızca menüyü kapatır.
  await page.getByRole("button", { name: "Değiştir" }).click();
  await expect(page.getByLabel("Tribün")).toBeVisible();
  await page.mouse.click(180, 20);
  await expect(page.getByLabel("Tribün")).toBeHidden();
  await expect(page).toHaveURL(/maraton-alt-e\?sira=13&koltuk=17/);
});

test("yan çevrilmiş telefonda sahne ekranın çoğunu kaplar, menü ve düğmeler sığar", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 320 });
  await page.goto("/stadyum");
  await hazir(page);
  const kutu = (await tuval(page).boundingBox())!;
  expect(kutu.height).toBe(320);
  expect(kutu.width).toBeGreaterThan(740 * 0.6);
  for (const ad of ["Bu koltuktan gör", "Paylaş", "Görsel", "Sonraki koltuk"]) await expect(page.getByRole("button", { name: ad })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Değiştir" }).click();
  await page.getByLabel("Tribün").selectOption("kuzey");
  await expect(page).toHaveURL(/\/stadyum\/kuzey-/);
});

test("yaklaşınca çatı açılır ve 71 bloğun adı kendi bloğunun üstünde çıkar, uzaklaşınca kalkar", async ({ page }, bilgi) => {
  await page.goto("/stadyum");
  await hazir(page);
  await durulsun(page);
  const adlar = page.locator("[data-blok-adlari]");
  const dugme = page.getByRole("button", { name: "Bloklar" });
  await expect(adlar).toHaveAttribute("data-blok-adlari", "false");
  const k = (await tuval(page).boundingBox())!;
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  const cevir = async (yon: number) => { for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, yon * 300); await page.waitForTimeout(60); } };
  await cevir(-1);
  await expect(adlar).toHaveAttribute("data-blok-adlari", "true");
  await cevir(1);
  await expect(adlar).toHaveAttribute("data-blok-adlari", "false");

  await dugme.click();
  await durulsun(page);
  await expect(dugme).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: bilgi.outputPath("bloklar.png") });
  expect(await olcum(page, "cizim")).toBeLessThanOrEqual(100);
  const gorunen = adlar.locator(".blok-adi:visible");
  await expect(gorunen).toHaveCount(71);
  // Harfin altındaki blok, harfin söylediği bloktur.
  for (const id of ["maraton-ust-a", "kuzey-alt-m", "guney-alt-i", "guney-ust-h", "fenerium-alt-c"]) {
    const h = (await page.locator(`#blok-${id}`).boundingBox())!;
    await page.mouse.click(h.x + h.width / 2, h.y + h.height / 2);
    await expect(page).toHaveURL(new RegExp(`/${id}\\?sira=`));
    await page.goBack();
    await expect(dugme).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(1300);
    await durulsun(page);
  }
  await page.locator("#blok-maraton-loca-1").click();
  await expect(page).toHaveURL(/\/maraton-loca-1$/);
});
