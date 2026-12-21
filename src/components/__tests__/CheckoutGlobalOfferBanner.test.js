import React from "react";
import { act, render, screen } from "@testing-library/react";
import CheckoutGlobalOfferBanner from "../globalOffers/CheckoutGlobalOfferBanner";
import {
  evaluateGlobalOffers,
  getPublicGlobalOffers,
} from "@/services/GlobalOffersServices";

jest.mock("@/services/GlobalOffersServices", () => ({
  getPublicGlobalOffers: jest.fn(),
  evaluateGlobalOffers: jest.fn(),
}));

describe("CheckoutGlobalOfferBanner (web)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("ne supprime pas le cadeau existant avant chargement des offres et alerte seulement si le seuil n'est plus atteint", async () => {
    let resolveOffers;
    getPublicGlobalOffers.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOffers = resolve;
        }),
    );
    evaluateGlobalOffers.mockResolvedValue({ status: false });

    const offer = {
      _id: "go-25",
      name: "Cadeau dès 25 $",
      minOrderSubtotal: 25,
      isActive: true,
      freeItems: [
        {
          item: {
            _id: "item-1",
            name: "Frites",
            prices: [{ size: "Moyenne", price: 4.5 }],
          },
          size: "Moyenne",
        },
      ],
    };
    const existingGift = {
      uid: "gift-1",
      id: "item-1",
      name: "Frites",
      size: "Moyenne",
      isGlobalOfferFreeItem: true,
      globalOfferId: "go-25",
    };
    const onRemoveGlobalGifts = jest.fn();
    const onAddGiftItem = jest.fn();

    const { rerender } = render(
      <CheckoutGlobalOfferBanner
        subTotal={30}
        subTotalWithDiscount={30}
        basketItems={[{ uid: "main-1", id: "poutine", price: 30 }, existingGift]}
        onAddGiftItem={onAddGiftItem}
        onRemoveGlobalGifts={onRemoveGlobalGifts}
      />,
    );

    expect(onRemoveGlobalGifts).not.toHaveBeenCalled();

    await act(async () => {
      resolveOffers({ status: true, data: [offer] });
    });

    expect(onRemoveGlobalGifts).not.toHaveBeenCalled();
    expect(screen.queryByTestId("global-offer-lost-alert")).not.toBeInTheDocument();

    rerender(
      <CheckoutGlobalOfferBanner
        subTotal={30}
        subTotalWithDiscount={18}
        basketItems={[{ uid: "main-1", id: "poutine", price: 30 }, existingGift]}
        onAddGiftItem={onAddGiftItem}
        onRemoveGlobalGifts={onRemoveGlobalGifts}
      />,
    );

    expect(onRemoveGlobalGifts).toHaveBeenCalledTimes(1);
    expect(await screen.findByTestId("global-offer-lost-alert")).toBeInTheDocument();
  });
});
