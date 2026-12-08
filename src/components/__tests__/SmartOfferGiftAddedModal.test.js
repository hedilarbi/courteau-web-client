import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import SmartOfferGiftAddedModal from "../SmartOfferGiftAddedModal";

jest.mock("next/image", () => ({
  __esModule: true,
  default: function MockImage({ src, alt }) {
    return React.createElement("img", { src, alt });
  },
}));

describe("SmartOfferGiftAddedModal", () => {
  test("renders regular single-gift modal with customize CTA and closes on primary click or Escape", () => {
    const onClose = jest.fn();
    const onSecondaryAction = jest.fn();

    render(
      <SmartOfferGiftAddedModal
        visible
        gift={{
          id: "gift-1",
          name: "Churros",
          size: "Régulier",
          image: "https://example.com/churros.jpg",
        }}
        hasMultipleChoices={false}
        isMystery={false}
        onClose={onClose}
        onSecondaryAction={onSecondaryAction}
      />,
    );

    expect(screen.getByTestId("auto-gift-added-modal")).toBeInTheDocument();
    expect(screen.getByText("CADEAU AJOUTÉ")).toBeInTheDocument();
    expect(screen.getByTestId("auto-gift-added-title")).toHaveTextContent(
      "Votre article offert est dans votre panier !",
    );
    expect(screen.getByTestId("auto-gift-added-name")).toHaveTextContent(
      "Churros",
    );
    expect(screen.getByText("GRATUIT")).toBeInTheDocument();

    const secondaryBtn = screen.getByTestId("auto-gift-secondary-btn");
    expect(secondaryBtn).toHaveTextContent("Personnaliser");

    fireEvent.click(screen.getByTestId("auto-gift-ok-btn"));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(secondaryBtn);
    expect(onSecondaryAction).toHaveBeenCalledTimes(1);
  });

  test("renders choose-your-gift prompt for multiple mystery gift choices and routes on primary CTA", () => {
    const onPrimaryAction = jest.fn();
    const onClose = jest.fn();

    render(
      <SmartOfferGiftAddedModal
        visible
        mode="choose"
        gift={null}
        hasMultipleChoices
        isMystery
        onClose={onClose}
        onPrimaryAction={onPrimaryAction}
        onSecondaryAction={onClose}
      />,
    );

    expect(screen.getByText("CADEAU MYSTÈRE DÉBLOQUÉ")).toBeInTheDocument();
    expect(screen.getByTestId("auto-gift-added-title")).toHaveTextContent(
      "Choisissez votre cadeau mystère !",
    );
    expect(
      screen.queryByTestId("auto-gift-added-name"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("auto-gift-ok-btn")).toHaveTextContent(
      "Choisir mon cadeau",
    );
    expect(screen.getByTestId("auto-gift-secondary-btn")).toHaveTextContent(
      "Plus tard",
    );

    fireEvent.click(screen.getByTestId("auto-gift-ok-btn"));
    expect(onPrimaryAction).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("auto-gift-secondary-btn"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("renders nothing when hidden", () => {
    render(
      <SmartOfferGiftAddedModal
        visible={false}
        gift={{ id: "gift-1", name: "Churros" }}
        hasMultipleChoices={false}
        isMystery={false}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.queryByTestId("auto-gift-added-modal"),
    ).not.toBeInTheDocument();
  });
});
