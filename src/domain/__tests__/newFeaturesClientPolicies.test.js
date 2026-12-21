import {
  computeBundlePricingTTC,
  countRemainingBundleItems,
  findMatchingBundleCredit,
  findMatchingBundleCredits,
  summarizeUserBundle,
} from "../bundles/bundleClientPolicy";
import {
  computeWheelSliceArcs,
  computeWheelStopRotation,
  formatCooldownCountdown,
  formatRaffleRuleLabel,
  resolvePrizeRarity,
} from "../gamification/gamificationClientPolicy";
import {
  buildGlobalOfferBasketItem,
  computeGlobalOfferProgress,
  evaluateGlobalOffersClientSide,
  getGlobalOfferGiftChoices,
  isGiftLineValidForOffer,
} from "../globalOffers/globalOfferClientPolicy";
import {
  formatOfferShortLabel,
  formatRewardExpiryLabel,
  getOfferSourceType,
  resolveSelectedOffer,
} from "../gamification/gamificationRewardPolicy";

describe("web client new features domain policies", () => {
  test("bundleClientPolicy calcule TTC et associe les crédits bundle", () => {
    expect(computeBundlePricingTTC(20)).toEqual({
      subtotalHT: 20,
      tps: 1,
      tvq: 2,
      totalTTC: 23,
    });

    const userBundles = [
      {
        _id: "ub-1",
        status: "active",
        bundleSnapshot: { name: "Carnet Poutine" },
        credits: [
          {
            _id: "c-1",
            item: "item-poutine",
            size: "Moyen",
            remainingQuantity: 2,
          },
        ],
      },
    ];
    expect(countRemainingBundleItems(userBundles)).toBe(2);

    const match = findMatchingBundleCredit({
      userBundles,
      basketItem: { id: "item-poutine", size: "moyen" },
      usedCreditsMap: { "ub-1:c-1": 1 },
    });
    expect(match?.userBundleId).toBe("ub-1");

    const exhaustedMatch = findMatchingBundleCredit({
      userBundles,
      basketItem: { id: "item-poutine", size: "moyen" },
      usedCreditsMap: { "ub-1:c-1": 2 },
    });
    expect(exhaustedMatch).toBeNull();

    const multiMatches = findMatchingBundleCredits({
      userBundles: [
        ...userBundles,
        {
          _id: "ub-2",
          status: "active",
          expiresAt: "2099-01-01T00:00:00.000Z",
          bundleSnapshot: { name: "Pack Découverte" },
          credits: [
            {
              _id: "c-2",
              item: "item-poutine",
              size: "Moyen",
              remainingQuantity: 1,
            },
          ],
        },
        {
          _id: "ub-expired",
          status: "active",
          expiresAt: "2020-01-01T00:00:00.000Z",
          bundleSnapshot: { name: "Pack Expiré" },
          credits: [
            {
              _id: "c-exp",
              item: "item-poutine",
              size: "Moyen",
              remainingQuantity: 1,
            },
          ],
        },
      ],
      basketItem: { id: "item-poutine", size: "Moyen" },
    });
    expect(multiMatches.map((m) => m.userBundleId)).toEqual(["ub-1", "ub-2"]);

    const nowMs = new Date("2026-12-11T12:00:00Z").getTime();
    expect(
      summarizeUserBundle(
        {
          status: "active",
          expiresAt: "2026-12-01T00:00:00Z",
          credits: [{ remainingQuantity: 1, totalQuantity: 2 }],
          usageHistory: [{ orderCode: "AA112233", itemName: "Poutine" }],
        },
        nowMs,
      ),
    ).toMatchObject({
      effectiveStatus: "expired",
      totalCredits: 2,
      remainingCredits: 1,
      usedCredits: 1,
    });
    expect(
      summarizeUserBundle(
        {
          status: "active",
          credits: [{ remainingQuantity: 0, totalQuantity: 2 }],
        },
        nowMs,
      ).effectiveStatus,
    ).toBe("exhausted");
  });

  test("gamificationClientPolicy formate le cooldown et calcule l'angle de roue", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(formatCooldownCountdown("2026-12-09T11:50:00Z", now)).toBe(
      "Disponible maintenant",
    );
    expect(formatCooldownCountdown("2026-12-10T15:00:00Z", now)).toBe(
      "Disponible dans 1 j 3 h",
    );

    const stopAngle = computeWheelStopRotation({
      sliceIndex: 0,
      totalSlices: 4,
      currentDeg: 0,
    });
    expect(stopAngle % 360).toBe(315);

    expect(
      formatRaffleRuleLabel({ type: "cumulative_spend", targetSpend: 50 }),
    ).toContain("50.00");

    const slices = [
      { label: "Jackpot 1%", probabilityPercent: 1, weight: 10 },
      { label: "Bonus 39%", probabilityPercent: 39, weight: 390 },
      { label: "Classique 60%", probabilityPercent: 60, weight: 600 },
    ];
    const arcs = computeWheelSliceArcs(slices);
    expect(arcs.reduce((s, a) => s + a.sweepAngle, 0)).toBeCloseTo(360, 4);
    expect(arcs[0].sweepAngle).toBeCloseTo(120, 4);
    expect(arcs[1].sweepAngle).toBeCloseTo(120, 4);
    expect(arcs[2].sweepAngle).toBeCloseTo(120, 4);
    expect(resolvePrizeRarity(1).key).toBe("jackpot");

    const stopProp = computeWheelStopRotation({
      sliceIndex: 0,
      slices,
      currentDeg: 0,
    });
    expect((stopProp + arcs[0].midAngle) % 360).toBeCloseTo(0, 4);
  });

  test("gamificationRewardPolicy résout la sélection d'offre et formate la validité", () => {
    const offers = [
      { _id: "so-1", notificationTitle: "-20%" },
      { _id: "wh-1", gamificationSource: "wheel", notificationTitle: "-10%" },
    ];
    expect(
      resolveSelectedOffer({
        offers,
        preferredOfferId: "wh-1",
        fallbackOffer: offers[0],
      })._id,
    ).toBe("wh-1");
    expect(getOfferSourceType(offers[1])).toBe("wheel");
    expect(getOfferSourceType({ gamificationSource: "raffle" })).toBe("raffle");
    expect(
      formatOfferShortLabel({ offerType: "bonus_basket", discountValue: 5 }),
    ).toBe("-5.00 $");
    expect(
      formatRewardExpiryLabel({
        status: "active",
        validUntil: "2026-12-14T12:00:00Z",
        now: new Date("2026-12-12T12:00:00Z"),
      }),
    ).toEqual({ unit: "days", value: 2 });
  });

  test("globalOfferClientPolicy détecte la perte de seuil après rabais et gère les choix multiples", () => {
    const offers = [
      {
        _id: "go-30",
        name: "Frites ou Poutine dès 30 $",
        isActive: true,
        minOrderSubtotal: 30,
        freeItem: {
          _id: "item-frites",
          name: "Frites",
          prices: [{ size: "Moyen", price: 5 }],
        },
        freeItemSize: "Moyen",
        freeItems: [
          {
            item: {
              _id: "item-frites",
              name: "Frites",
              prices: [{ size: "Moyen", price: 5 }],
            },
            size: "Moyen",
          },
          {
            item: {
              _id: "item-poutine",
              name: "Poutine",
              prices: [{ size: "Petite", price: 9 }],
            },
            size: "Petite",
          },
        ],
      },
    ];

    const res = evaluateGlobalOffersClientSide({
      offers,
      subtotalBeforeDiscountsHT: 34,
      subtotalAfterDiscountsHT: 27.2,
    });
    expect(res.appliedOffer).toBeNull();
    expect(res.calculationBreakdown.lostDueToDiscount).toBe(true);
    expect(res.calculationBreakdown.remainingToUnlockHT).toBe(2.8);
    expect(computeGlobalOfferProgress(res)).toMatchObject({
      showProgress: true,
      currentHT: 27.2,
      targetHT: 30,
      remainingHT: 2.8,
      progressPercent: 91,
    });

    const unlockedRes = evaluateGlobalOffersClientSide({
      offers,
      subtotalBeforeDiscountsHT: 34,
      subtotalAfterDiscountsHT: 32,
    });
    expect(computeGlobalOfferProgress(unlockedRes)).toMatchObject({
      showProgress: false,
      progressPercent: 100,
    });

    const choices = getGlobalOfferGiftChoices(offers[0]);
    expect(choices).toHaveLength(2);
    const gift2 = buildGlobalOfferBasketItem(offers[0], choices[1]);
    expect(gift2.id).toBe("item-poutine");
    expect(gift2.price).toBe(0);
    expect(gift2.basePrice).toBe(9);
    expect(gift2.isGlobalOfferFreeItem).toBe(true);
    expect(gift2.globalOfferId).toBe("go-30");
    expect(isGiftLineValidForOffer(gift2, offers[0])).toBe(true);
    expect(
      isGiftLineValidForOffer(
        { id: "other", globalOfferId: "go-30" },
        offers[0],
      ),
    ).toBe(false);
  });
});
