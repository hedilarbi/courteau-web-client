import { buildAdvantagesSummary } from "../advantages/advantagesListingPolicy";
import {
  extractDailyScheduledItems,
  normalizeActiveHomeSlides,
  resolveHomeSlideHref,
} from "../home/homeDynamicPolicy";

describe("advantagesListingPolicy", () => {
  test("résume correctement l'état invité sans points ni gains", () => {
    const summary = buildAdvantagesSummary({
      user: null,
      wheels: [{ _id: "w1", canSpin: true }],
      raffles: [{ _id: "r1", status: "active" }],
    });
    expect(summary.isLoggedIn).toBe(false);
    expect(summary.points).toBe(0);
    expect(summary.availableSpinsCount).toBe(0);
    expect(summary.activeRaffles).toHaveLength(1);
    expect(summary.isClubActive).toBe(false);
  });

  test("agrège points, tours, gains, tirages, bundles actifs et club pour un client connecté", () => {
    const summary = buildAdvantagesSummary({
      user: { _id: "u1", fidelity_points: 1250 },
      smartOffer: { _id: "so1" },
      wheels: [{ _id: "w1", canSpin: true, availableBonusSpins: 2 }],
      raffles: [
        { _id: "r1", status: "active" },
        { _id: "r2", status: "drawn" },
      ],
      rewards: [
        { _id: "rw1", status: "active" },
        { _id: "rw2", status: "used" },
      ],
      bundles: [
        { _id: "b1", remainingItems: [{ remaining: 2 }] },
        { _id: "b2", remainingItems: [{ remaining: 0 }] },
      ],
      subscription: { status: "active" },
    });

    expect(summary.isLoggedIn).toBe(true);
    expect(summary.points).toBe(1250);
    expect(summary.availableSpinsCount).toBe(3);
    expect(summary.activeRewards).toHaveLength(1);
    expect(summary.activeRaffles).toHaveLength(1);
    expect(summary.activeBundles).toHaveLength(1);
    expect(summary.isClubActive).toBe(true);
    expect(summary.totalHighlightsCount).toBe(4);
  });
});

describe("homeDynamicPolicy", () => {
  test("filtre les slides actives triées par ordre et résout les liens", () => {
    const slides = normalizeActiveHomeSlides([
      {
        id: "2",
        image: "https://cdn/2.jpg",
        order: 2,
        enabled: true,
        linkType: "wheel",
      },
      {
        id: "off",
        image: "https://cdn/off.jpg",
        order: 0,
        enabled: false,
        linkType: "menu",
      },
      {
        id: "1",
        image: "https://cdn/1.jpg",
        order: 1,
        enabled: true,
        linkType: "bundles",
      },
    ]);
    expect(slides.map((s) => s.id)).toEqual(["1", "2"]);
    expect(resolveHomeSlideHref(slides[0])).toBe("/bundles");
    expect(resolveHomeSlideHref({ linkType: "none" })).toBeNull();
  });

  test("filtre uniquement les articles actifs programmés pour le jour courant", () => {
    // 2026-12-14 est un lundi (weekday 1)
    const monday = new Date("2026-12-14T16:00:00.000Z");
    const items = extractDailyScheduledItems(
      [
        { _id: "mon", isActive: true, availableDays: [1, 3] },
        { _id: "tue", isActive: true, availableDays: [2] },
        { _id: "always", isActive: true, availableDays: [] },
        { _id: "disabled", isActive: false, availableDays: [1] },
      ],
      monday,
    );
    expect(items.map((i) => i._id)).toEqual(["mon"]);
  });
});
