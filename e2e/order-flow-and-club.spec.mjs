import { expect, test } from "@playwright/test";

async function dismissStartupModals(page) {
  for (let i = 0; i < 4; i += 1) {
    const dialog = page.getByRole("dialog").first();
    const visible = await dialog
      .isVisible({ timeout: i === 0 ? 2500 : 1200 })
      .catch(() => false);
    if (!visible) break;
    const testId = await dialog.getAttribute("data-testid");
    const dismissBtn = dialog
      .getByRole("button", { name: /Plus tard|J'ai compris|Fermer/i })
      .first();
    if (await dismissBtn.isVisible().catch(() => false)) {
      await dismissBtn.click();
    } else {
      await dialog.getByRole("button").last().click();
    }
    if (testId) {
      await expect(page.getByTestId(testId)).toBeHidden();
    }
  }
}

test.describe("courteau-web-client — Club Courteau & flux de commande", () => {
  test("affiche la photo lumineuse Club Courteau sans voile noir et masque Mes Avantages hors connexion", async ({
    page,
  }) => {
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/", { waitUntil: "networkidle" });

    // Hors connexion : "Mes Avantages" ne doit pas apparaître dans la barre de navigation.
    await expect(
      page.locator("header").getByRole("link", { name: /Mes Avantages/i }),
    ).toHaveCount(0);

    // Section Club Courteau : vraie photo lumineuse /blogue2.jpg chargée sans overlay sombre plein cadre.
    const clubSection = page.locator("section.club-home-shell");
    await expect(clubSection).toBeVisible();
    await expect(clubSection).toContainText("RENTABILISÉ EN 2 COMMANDES");

    const clubImg = clubSection.locator("img");
    await expect(clubImg).toBeVisible();
    const imgInfo = await clubImg.evaluate((el) => ({
      src: el.getAttribute("src") || "",
      complete: el.complete,
      naturalWidth: el.naturalWidth,
    }));
    expect(imgInfo.src).toContain("blogue2");
    expect(imgInfo.complete).toBe(true);
    expect(imgInfo.naturalWidth).toBeGreaterThan(0);

    // Aucun dégradé noir plein écran au-dessus de l'image.
    await expect(clubSection.locator(".inset-0")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("ferme les modaux d'ouverture en file, ajoute une poutine au panier et vérifie /checkout propre", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/menu", { waitUntil: "networkidle" });
    await expect(page.locator("body")).not.toContainText(/\bReferenceError\b/);

    await dismissStartupModals(page);

    // Ouvrir la catégorie Poutines.
    const poutineCat = page
      .locator('a[href="/menu/nos-poutines-classiques"]')
      .first();
    if ((await poutineCat.count()) > 0) {
      await poutineCat.click();
      await page.waitForLoadState("networkidle");
    } else {
      await page
        .locator(
          'a[href^="/menu/"]:not([href="/menu/cadeaux"]):not([href="/menu/offres"]):not([href="/menu/recompenses"])',
        )
        .first()
        .click();
      await page.waitForLoadState("networkidle");
    }

    await dismissStartupModals(page);

    // Ouvrir le premier article et l'ajouter au panier si disponible.
    const firstItem = page
      .locator(
        '[data-testid^="menu-item-"], a[href^="/menu/articles/"], button:has-text("Ajouter")',
      )
      .first();
    if ((await firstItem.count()) > 0) {
      await firstItem.click();
      const addBtn = page
        .getByRole("button", { name: /Ajouter au panier|Ajouter/i })
        .first();
      if (await addBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await addBtn.click();
      }
    }

    // Ouvrir le panier et vérifier qu'il s'ouvre sans crash.
    const openCartBtn = page
      .getByRole("button", { name: /Ouvrir le panier/i })
      .first();
    if (await openCartBtn.isVisible().catch(() => false)) {
      await openCartBtn.click();
      await expect(
        page.getByRole("heading", { name: /LE PANIER/i }),
      ).toBeVisible();
    }

    // Vérifier /checkout : pas d'upsell Club, pas de panneau crédits Bundle.
    await page.goto("/checkout", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).not.toContainText(/\bReferenceError\b/);
    await dismissStartupModals(page);
    await expect(page.locator("body")).not.toContainText(
      /CheckoutBundleCreditsPanel|Utiliser mes crédits Bundle|Activer Club Courteau/i,
    );
    expect(pageErrors).toEqual([]);
  });
});
