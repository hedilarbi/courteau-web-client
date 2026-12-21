import {
  shouldAutoOpenSmartOfferModal,
  shouldClearSmartOfferAfterOrder,
  stripRewardLabelSuffix,
  stripTaxMention,
} from "../gamification/gamificationRewardPolicy";

describe("gamificationRewardPolicy — ouverture auto et post-commande", () => {
  test("gamificationRewardPolicy évite la double-modal tirage et préserve le Pass durée post-commande", () => {
    expect(
      shouldAutoOpenSmartOfferModal({
        _id: "r1",
        gamificationSource: "raffle",
      }),
    ).toBe(false);
    expect(
      shouldAutoOpenSmartOfferModal({ _id: "w1", gamificationSource: "wheel" }),
    ).toBe(true);
    expect(
      shouldAutoOpenSmartOfferModal({ _id: "s1", gamificationSource: null }),
    ).toBe(true);
    expect(
      shouldClearSmartOfferAfterOrder({
        _id: "p1",
        usageMode: "unlimited_during_validity",
      }),
    ).toBe(false);
    expect(
      shouldClearSmartOfferAfterOrder({ _id: "s1", usageMode: "single_use" }),
    ).toBe(true);
  });

  test("nettoie les mentions HT et les suffixes (label) imbriqués", () => {
    expect(
      stripRewardLabelSuffix(
        stripTaxMention(
          "Utilisez votre crédit rabais de 5 $ sur votre prochaine commande (5 $ (roue QA) HT).",
        ),
      ),
    ).toBe("Utilisez votre crédit rabais de 5 $ sur votre prochaine commande.");
    expect(
      stripRewardLabelSuffix(
        "Réclamez votre article gratuit (Poutine (spéciale)) dans votre panier.",
      ),
    ).toBe("Réclamez votre article gratuit dans votre panier.");
    expect(stripRewardLabelSuffix("Article offert (tirage) !")).toBe(
      "Article offert (tirage) !",
    );
  });
});
