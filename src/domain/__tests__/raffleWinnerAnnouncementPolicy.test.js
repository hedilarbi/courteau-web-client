import {
  buildRaffleWinnerPrizeAnnouncement,
  buildRaffleWinnerSeenKey,
  findRecentWonRaffles,
  formatRafflePrizeSummary,
  pickFirstUnseenWonRaffle,
  resolveRaffleWinnerTarget,
} from "../gamification/raffleWinnerAnnouncementPolicy";

describe("raffleWinnerAnnouncementPolicy (web)", () => {
  const now = new Date("2026-12-13T12:00:00.000Z");

  test("filters drawn won raffles inside the 30-day window and sorts newest first", () => {
    const raffles = [
      {
        _id: "old",
        status: "drawn",
        isWinner: true,
        drawnAt: "2026-10-01T12:00:00.000Z",
      },
      {
        _id: "loser",
        status: "drawn",
        isWinner: false,
        drawnAt: "2026-12-12T12:00:00.000Z",
      },
      {
        _id: "active",
        status: "active",
        isWinner: true,
        drawnAt: "2026-12-12T12:00:00.000Z",
      },
      {
        _id: "older_win",
        status: "drawn",
        isWinner: true,
        drawnAt: "2026-12-01T12:00:00.000Z",
      },
      {
        _id: "newest_win",
        status: "drawn",
        isWinner: true,
        drawnAt: "2026-12-12T18:00:00.000Z",
      },
    ];

    const won = findRecentWonRaffles(raffles, { now });
    expect(won.map((r) => r._id)).toEqual(["newest_win", "older_win"]);
  });

  test("builds deterministic seen keys and picks only the first unseen won raffle", () => {
    expect(buildRaffleWinnerSeenKey(null, "r1")).toBeNull();
    expect(buildRaffleWinnerSeenKey("u1", null)).toBeNull();
    expect(buildRaffleWinnerSeenKey("u1", "r1")).toBe(
      "courteau_raffle_winner_seen_u1_r1",
    );

    const won = [{ _id: "r1" }, { _id: "r2" }];
    expect(pickFirstUnseenWonRaffle(won, [])?._id).toBe("r1");
    expect(pickFirstUnseenWonRaffle(won, new Set(["r1"]))?._id).toBe("r2");
    expect(pickFirstUnseenWonRaffle(won, ["r1", "r2"])).toBeNull();
    expect(
      pickFirstUnseenWonRaffle(
        [{ _id: "r1", winnerCelebrationSeen: true }, { _id: "r2" }],
        [],
      )?._id,
    ).toBe("r2");
    expect(
      pickFirstUnseenWonRaffle(
        [{ _id: "r1", winnerCelebrationSeen: true }],
        [],
      ),
    ).toBeNull();
  });

  test("formats prize summary from custom title or prize type fallbacks", () => {
    expect(
      formatRafflePrizeSummary({
        title: "  Poutine Royale Gratuite  ",
        type: "free_item",
      }),
    ).toBe("Poutine Royale Gratuite");
    expect(
      formatRafflePrizeSummary({
        type: "bundle",
        bundle: { name: "Carnet 5 Poutines" },
      }),
    ).toBe("Carnet 5 Poutines");
    expect(
      formatRafflePrizeSummary({ type: "discount_percent", discountValue: 25 }),
    ).toBe("-25 % de rabais");
    expect(
      formatRafflePrizeSummary({ type: "loyalty_points", bonusPoints: 500 }),
    ).toBe("+500 pts fidélité");
  });

  test("resolves destination routes according to prize type", () => {
    expect(resolveRaffleWinnerTarget("bundle")).toEqual({
      kind: "bundle",
      webHref: "/profil/mes-bundles",
      mobileRoute: "BundleWallet",
      mobileParams: undefined,
    });
    expect(resolveRaffleWinnerTarget("loyalty_points").webHref).toBe("/profil");
    expect(resolveRaffleWinnerTarget("custom_physical").webHref).toBe(
      "/gamification?tab=raffles",
    );
    expect(resolveRaffleWinnerTarget("free_item").webHref).toBe(
      "/gamification?tab=history",
    );
  });

  test("builds structured prize announcement without repeating identical title", () => {
    expect(
      buildRaffleWinnerPrizeAnnouncement({
        prize: {
          title: "Lot Vedette",
          type: "free_item",
          freeItem: { name: "Poutine Carnivore" },
          freeItemSize: "Grande",
        },
      }),
    ).toEqual({
      headline: "Poutine Carnivore (Grande) offert",
      subtitle: "Lot Vedette",
      description: "",
      imageUri: "",
    });
    expect(
      buildRaffleWinnerPrizeAnnouncement({
        prize: { type: "loyalty_points", bonusPoints: 500 },
      }),
    ).toEqual({
      headline: "+500 points fidélité",
      subtitle: "",
      description: "",
      imageUri: "",
    });
  });
});
