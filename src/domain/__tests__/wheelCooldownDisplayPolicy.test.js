import { formatPeriodicFrequencyLabel } from "../gamification/gamificationClientPolicy";
import { resolveWheelCelebrationTier } from "../gamification/wheelCelebrationPolicy";

describe("wheelCooldownDisplayPolicy", () => {
  test("formate 1 tour / jour, X jours, heures et sur commande", () => {
    expect(formatPeriodicFrequencyLabel({ periodicSpinEnabled: false })).toBe(
      "Tour cadeau après commande",
    );
    expect(formatPeriodicFrequencyLabel({ cooldownHours: 24 })).toBe(
      "1 tour gratuit / jour",
    );
    expect(
      formatPeriodicFrequencyLabel({ cooldownDays: 2, cooldownHours: 48 }),
    ).toBe("1 tour gratuit / 2 jours");
    expect(
      formatPeriodicFrequencyLabel({ cooldownDays: 3, cooldownHours: 72 }),
    ).toBe("1 tour gratuit / 3 jours");
    expect(formatPeriodicFrequencyLabel({ cooldownHours: 12 })).toBe(
      "1 tour toutes les 12 h",
    );
  });

  test("resolveWheelCelebrationTier distingue none, win et jackpot (y compris lot le plus rare ou juste épuisé)", () => {
    const balancedSlices = [
      { label: "Jackpot -30%", prizeType: "discount_percent", weight: 1 },
      { label: "-10%", prizeType: "discount_percent", weight: 49 },
      { label: "-5%", prizeType: "discount_percent", weight: 40 },
      { label: "Pas de chance", prizeType: "none", weight: 10 },
    ];
    expect(
      resolveWheelCelebrationTier({ slices: balancedSlices, sliceIndex: 0 })
        .tier,
    ).toBe("jackpot");
    expect(
      resolveWheelCelebrationTier({ slices: balancedSlices, sliceIndex: 1 })
        .tier,
    ).toBe("win");
    expect(
      resolveWheelCelebrationTier({ slices: balancedSlices, sliceIndex: 3 })
        .tier,
    ).toBe("none");

    // Rarest winning slice even when > 2% (e.g. 10 vs 90) triggers jackpot
    const distinctWeightSlices = [
      { label: "Rare", prizeType: "free_item", weight: 10 },
      { label: "Fréquent", prizeType: "loyalty_points", weight: 90 },
    ];
    expect(
      resolveWheelCelebrationTier({
        slices: distinctWeightSlices,
        sliceIndex: 0,
      }).isJackpot,
    ).toBe(true);
    expect(
      resolveWheelCelebrationTier({
        slices: distinctWeightSlices,
        sliceIndex: 1,
      }).isJackpot,
    ).toBe(false);

    // Exhausted right on this final win still celebrates jackpot
    const exhaustedJustNow = [
      {
        label: "Jackpot cap 1",
        prizeType: "free_delivery",
        weight: 1,
        maxWins: 1,
        winsCount: 1,
      },
      {
        label: "Commun",
        prizeType: "loyalty_points",
        weight: 99,
        winsCount: 5,
      },
    ];
    expect(
      resolveWheelCelebrationTier({ slices: exhaustedJustNow, sliceIndex: 0 })
        .tier,
    ).toBe("jackpot");

    // Equal winning weights -> standard win (no fake jackpot)
    const equalSlices = [
      { label: "Cadeau A", prizeType: "free_item", weight: 50 },
      { label: "Cadeau B", prizeType: "discount_amount", weight: 50 },
    ];
    expect(
      resolveWheelCelebrationTier({ slices: equalSlices, sliceIndex: 0 }).tier,
    ).toBe("win");
  });
});
