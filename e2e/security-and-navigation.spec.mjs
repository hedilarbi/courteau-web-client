import { expect, test } from "@playwright/test";

test.describe("courteau-web-client — sécurité SSR, validation API et navigation", () => {
  test("protège /profil et /completer-profil contre accès anonyme ou JWT alg=none", async ({
    request,
  }) => {
    const anonProfil = await request.get("/profil", { maxRedirects: 0 });
    expect(anonProfil.status()).toBe(307);
    expect(anonProfil.headers()["location"]).toMatch(/\/connexion$/);

    const anonComplete = await request.get("/completer-profil", {
      maxRedirects: 0,
    });
    expect(anonComplete.status()).toBe(307);
    expect(anonComplete.headers()["location"]).toMatch(/\/connexion$/);

    const anonBundles = await request.get("/profil/mes-bundles", {
      maxRedirects: 0,
    });
    expect(anonBundles.status()).toBe(307);
    expect(anonBundles.headers()["location"]).toMatch(/\/connexion$/);

    const algNoneToken = "eyJhbGciOiJub25lIn0.eyJpZCI6IjEifQ.";
    const forgedRes = await request.get("/profil", {
      headers: { cookie: `token=${algNoneToken}` },
      maxRedirects: 0,
    });
    expect(forgedRes.status()).toBe(307);
    expect(forgedRes.headers()["location"]).toMatch(/\/connexion$/);
    expect(forgedRes.headers()["set-cookie"] || "").toContain("token=;");
  });

  test("rejette en 400 les champs inconnus et JSON invalides sur /api/users/desabonnement", async ({
    request,
  }) => {
    const badExtraField = await request.post("/api/users/desabonnement", {
      data: { email: "client@example.com", role: "admin" },
    });
    expect(badExtraField.status()).toBe(400);
    const badExtraJson = await badExtraField.json();
    expect(badExtraJson.code).toBe("VALIDATION_ERROR");

    const invalidJsonRes = await request.post("/api/users/desabonnement", {
      headers: { "content-type": "application/json" },
      data: Buffer.from("{invalid"),
    });
    expect(invalidJsonRes.status()).toBe(400);
    const invalidJsonBody = await invalidJsonRes.json();
    expect(invalidJsonBody.code).toBe("INVALID_JSON");
  });

  test("affiche /termes-conditions et valide le formulaire /connexion côté client sans interaction anti-bot", async ({
    page,
  }) => {
    await page.goto("/termes-conditions");
    await expect(
      page.getByRole("heading", { level: 1, name: /Termes et Conditions/i }),
    ).toBeVisible();

    await page.goto("/avantages");
    await expect(
      page.getByRole("heading", { level: 1, name: /Avantages/i }),
    ).toBeVisible();

    await page.goto("/bundles");
    await expect(
      page.getByRole("heading", { level: 1, name: /Bundles/i }),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/\bHT\b/);

    await page.goto("/gamification");
    await expect(
      page.getByRole("heading", { level: 1, name: /Roues/i }),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Cadeaux & chances/);

    await page.goto("/connexion");
    await expect(
      page.getByRole("heading", { level: 1, name: /Se connecter/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Se connecter/i }).click();
    await expect(
      page.getByText(/Entrez votre numéro de téléphone\./i),
    ).toBeVisible();
  });
});
