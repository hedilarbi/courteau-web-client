import { fireEvent, render, screen } from "@testing-library/react";

import WebCartBenefitChooser from "@/components/cart/WebCartBenefitChooser";
import { buildBenefitChoices } from "@/domain/cart/orderBenefitChoicePolicy";
import { translate } from "@/domain/i18n/messages";

const wheelGift = {
  _id: "wheel",
  offerType: "free_item",
  gamificationSource: "wheel",
  notificationTitle: "Frites offertes",
};
const persoDiscount = {
  _id: "perso",
  offerType: "discount_order",
  discountValue: 15,
  notificationTitle: "15 % sur votre commande",
};

const buildState = (overrides = {}) => {
  const choices = buildBenefitChoices({
    availableOffers: [persoDiscount, wheelGift],
    eligibleGlobalOffer: null,
    firstOrderEligible: true,
  });
  return {
    choices,
    current: choices[choices.length - 1],
    newChoice: null,
    modalVisible: false,
    firstOrderEligible: true,
    openModal: jest.fn(),
    closeModal: jest.fn(),
    selectChoice: jest.fn(),
    ...overrides,
  };
};

describe("WebCartBenefitChooser (un seul avantage au choix)", () => {
  test("affiche l'avantage en cours et ouvre la fenêtre de choix", () => {
    const state = buildState();
    render(
      <WebCartBenefitChooser
        benefitChoice={state}
        clubActive={false}
        clubPercent={15}
      />,
    );

    const trigger = screen.getByTestId("cart-benefit-chooser-btn");
    expect(trigger).toHaveTextContent(
      translate("cart.benefitChoice.firstOrderLabel"),
    );
    expect(trigger).toHaveTextContent(
      translate("cart.benefitChoice.triggerCount", "fr", { count: 3 }),
    );
    fireEvent.click(trigger);
    expect(state.openModal).toHaveBeenCalledTimes(1);
  });

  test("choisir le gain de roue le sélectionne et prévient de la perte du −20 %", () => {
    const state = buildState({ modalVisible: true });
    render(
      <WebCartBenefitChooser
        benefitChoice={state}
        clubActive={false}
        clubPercent={15}
      />,
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const wheelRow = screen.getByTestId("benefit-choice-offer:wheel");
    expect(wheelRow).toHaveTextContent(
      translate("cart.benefitChoice.losesFirstOrderHint"),
    );
    fireEvent.click(screen.getByRole("radio", { name: /Frites offertes/ }));
    expect(state.selectChoice).toHaveBeenCalledWith(
      expect.objectContaining({ key: "offer:wheel" }),
    );
  });

  test("un abonné garde son rabais Club avec un article offert", () => {
    const state = buildState({ modalVisible: true, firstOrderEligible: false });
    render(
      <WebCartBenefitChooser
        benefitChoice={state}
        clubActive
        clubPercent={15}
      />,
    );

    expect(screen.getByTestId("benefit-choice-offer:wheel")).toHaveTextContent(
      translate("cart.benefitChoice.keepsClubHint", "fr", { percent: 15 }),
    );
    expect(
      screen.getByTestId("benefit-choice-offer:perso"),
    ).not.toHaveTextContent(
      translate("cart.benefitChoice.keepsClubHint", "fr", { percent: 15 }),
    );
  });

  test("un nouvel avantage admissible est annoncé dans la fenêtre", () => {
    const base = buildState();
    const state = { ...base, modalVisible: true, newChoice: base.choices[1] };
    render(
      <WebCartBenefitChooser
        benefitChoice={state}
        clubActive={false}
        clubPercent={15}
      />,
    );

    expect(screen.getByTestId("cart-benefit-new-choice")).toHaveTextContent(
      "Frites offertes",
    );
    fireEvent.click(screen.getByTestId("cart-benefit-chooser-close"));
    expect(state.closeModal).toHaveBeenCalledTimes(1);
  });

  test("un seul choix possible : rien à afficher", () => {
    const choices = buildBenefitChoices({
      availableOffers: [],
      firstOrderEligible: false,
    });
    const state = buildState({ choices, current: choices[0] });
    const { container } = render(
      <WebCartBenefitChooser
        benefitChoice={state}
        clubActive={false}
        clubPercent={15}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
