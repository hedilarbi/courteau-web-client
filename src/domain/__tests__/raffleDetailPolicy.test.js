import {
  buildRaffleRules,
  computeRaffleUserProgress,
  filterDisplayableRaffles,
  formatRaffleDateTime,
  resolveRafflePrizeMeta,
} from "../gamification/raffleDetailPolicy";

describe("raffleDetailPolicy (web)", () => {
  test("calcule la progression cumulative_spend partielle puis admise sans HT", () => {
    const partial = computeRaffleUserProgress({
      entryRule: { type: "cumulative_spend", targetSpend: 50 },
      myProgress: {
        isQualified: false,
        progressSpendHT: 29,
        progressPercent: 58,
        ticketsCount: 0,
      },
    });
    expect(partial.isAdmitted).toBe(false);
    expect(partial.percent).toBe(58);
    expect(partial.remainingAmount).toBe(21);

    const admitted = computeRaffleUserProgress({
      entryRule: {
        type: "cumulative_spend",
        targetSpend: 50,
        allowMultipleTickets: true,
      },
      myProgress: {
        isQualified: true,
        progressSpendHT: 105,
        progressPercent: 100,
        ticketsCount: 2,
      },
    });
    expect(admitted.isAdmitted).toBe(true);
    expect(admitted.ticketsCount).toBe(2);
    expect(admitted.percent).toBe(100);
  });

  test("génère les règles pour orders_count et any_order sans mention HT", () => {
    const rules = buildRaffleRules({
      endsAt: "2026-12-31T20:00:00.000Z",
      winnersCount: 2,
      entryRule: {
        type: "orders_count",
        targetOrdersCount: 3,
        allowMultipleTickets: false,
      },
    });
    expect(rules).toHaveLength(4);
    expect(rules.join(" ")).toContain("3 commande(s)");
    expect(rules.join(" ")).not.toMatch(/\bHT\b|hors taxes/i);
  });

  test("formate la date/heure et les métadonnées cadeau sans mention HT", () => {
    const dt = formatRaffleDateTime("2026-12-20T18:30:00.000Z");
    expect(dt.isValid).toBe(true);
    expect(dt.date).not.toBe("—");
    expect(dt.time).not.toBe("—");

    const prize = resolveRafflePrizeMeta({
      name: "Grand Concours",
      winnersCount: 1,
      prize: { type: "discount_amount", discountValue: 25, validityDays: 14 },
    });
    expect(prize.detail).toBe("-25.00 $ de rabais");
    expect(prize.detail).not.toMatch(/\bHT\b/i);
    expect(prize.validityDays).toBe(14);
  });

  test("trie et filtre les tirages affichables", () => {
    const res = filterDisplayableRaffles([
      { _id: "done", status: "drawn" },
      { _id: "sched", status: "scheduled", endsAt: "2026-12-20T00:00:00.000Z" },
      { _id: "act", status: "active", endsAt: "2026-12-25T00:00:00.000Z" },
    ]);
    expect(res.map((r) => r._id)).toEqual(["act", "sched"]);
  });
});
