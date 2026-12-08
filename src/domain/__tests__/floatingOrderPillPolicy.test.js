import {
  PICKUP_READY_PILL_TTL_MS,
  isOrderEligibleForFloatingPill,
} from "../order/floatingOrderPillPolicy";

describe("floatingOrderPillPolicy", () => {
  const now = Date.parse("2026-12-07T20:00:00.000Z");

  it("garde une commande pickup Prête moins de 30 min puis la masque", () => {
    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "1",
          type: "pick up",
          status: "Prête",
          readyAt: new Date(now - 29 * 60_000),
        },
        now,
      ),
    ).toBe(true);

    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "2",
          type: "pickup",
          status: "Prête",
          readyAt: new Date(now - PICKUP_READY_PILL_TTL_MS),
        },
        now,
      ),
    ).toBe(false);
  });

  it("garde les commandes pickup en préparation et les livraisons Prêtes", () => {
    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "3",
          type: "pick up",
          status: "En cours",
          createdAt: new Date(now - 70 * 60_000),
        },
        now,
      ),
    ).toBe(true);

    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "4",
          type: "delivery",
          status: "Prête",
          readyAt: new Date(now - 70 * 60_000),
        },
        now,
      ),
    ).toBe(true);
  });

  it("utilise pickupReadyAt puis createdAt en repli et rejette les statuts terminaux", () => {
    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "5",
          type: "pick up",
          status: "Prête",
          pickupReadyAt: new Date(now - 10 * 60_000),
          createdAt: new Date(now - 60 * 60_000),
        },
        now,
      ),
    ).toBe(true);

    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "6",
          type: "pick up",
          status: "Prête",
          createdAt: new Date(now - 45 * 60_000),
        },
        now,
      ),
    ).toBe(false);

    expect(
      isOrderEligibleForFloatingPill(
        {
          _id: "7",
          type: "pick up",
          status: "Terminée",
          readyAt: new Date(now - 5 * 60_000),
        },
        now,
      ),
    ).toBe(false);
  });
});
