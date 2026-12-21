import { isOrderEligibleForFloatingPill } from "../order/floatingOrderPillPolicy";

describe("floatingOrderPillPolicy", () => {
  const now = Date.parse("2026-12-07T20:00:00.000Z");

  it("réserve la puce de suivi à la livraison : jamais pour une commande à emporter", () => {
    const order = (overrides) => ({
      _id: "o",
      createdAt: new Date(now - 5 * 60_000),
      ...overrides,
    });

    for (const type of [
      "pick up",
      "pickup",
      "Pick Up",
      "ramassage",
      "emporter",
    ]) {
      for (const status of ["En attente", "En cours", "Prête"]) {
        expect(isOrderEligibleForFloatingPill(order({ type, status }))).toBe(
          false,
        );
      }
    }
    for (const status of ["En attente", "En cours", "Prête", "En livraison"]) {
      expect(
        isOrderEligibleForFloatingPill(order({ type: "delivery", status })),
      ).toBe(true);
    }
    expect(
      isOrderEligibleForFloatingPill(
        order({ type: "delivery", status: "Terminée" }),
      ),
    ).toBe(false);
    expect(isOrderEligibleForFloatingPill(null)).toBe(false);
  });
});
