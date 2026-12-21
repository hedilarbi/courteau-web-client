import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import PromoCodeBlock from "@/components/PromoCodeBlock";
import { translate } from "@/domain/i18n/messages";
import { verifyPromoCode } from "@/services/FoodServices";

jest.mock("@/services/FoodServices", () => ({
  verifyPromoCode: jest.fn(),
}));

const promo = { _id: "p1", code: "ETE10", type: "percent", percent: 10 };
const basketItems = [
  { uid: "a", id: "pizza", name: "Pizza", price: 20, basePrice: 20 },
  {
    uid: "b",
    id: "frites",
    name: "Frites",
    price: 0,
    basePrice: 5,
    isGamificationFreeItem: true,
  },
];

const renderBlock = (props = {}) => {
  const handlers = {
    setPromoCodeData: jest.fn(),
    setPromoCodeIsValid: jest.fn(),
    setPromoCodeError: jest.fn(),
    onPromoReplacesActiveBenefit: jest.fn(),
  };
  render(
    <PromoCodeBlock
      userId="u1"
      basketItems={basketItems}
      promoCodeData={null}
      promoCodeIsValid={false}
      promoCodeAllowed
      subTotal={20}
      promoCodeError={null}
      {...handlers}
      {...props}
    />,
  );
  fireEvent.change(screen.getByPlaceholderText("COURTEAU2024"), {
    target: { value: "ETE10" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Appliquer" }));
  return handlers;
};

describe("PromoCodeBlock : le code promo écarte tout avantage actif (ADR 0016)", () => {
  beforeEach(() => {
    verifyPromoCode.mockResolvedValue({ status: true, data: promo });
  });

  test("gain de roue actif : l'alerte s'ouvre et garder l'avantage n'applique pas le code", async () => {
    const handlers = renderBlock({
      activeBenefit: { label: "Frites offertes", hasGift: true },
    });

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Frites offertes");
    expect(dialog).toHaveTextContent(
      translate("checkout.promoReplacesBenefit.detailWithGift"),
    );
    fireEvent.click(
      screen.getByText(translate("checkout.promoReplacesBenefit.keep")),
    );

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(handlers.onPromoReplacesActiveBenefit).not.toHaveBeenCalled();
    expect(handlers.setPromoCodeData).not.toHaveBeenCalledWith(promo);
  });

  test("confirmer le code retire l'avantage puis applique le code", async () => {
    const handlers = renderBlock({
      activeBenefit: { label: "15 % sur votre commande", hasGift: false },
    });

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      translate("checkout.promoReplacesBenefit.detail"),
    );
    fireEvent.click(
      screen.getByText(translate("checkout.promoReplacesBenefit.usePromo")),
    );

    expect(handlers.onPromoReplacesActiveBenefit).toHaveBeenCalledTimes(1);
    expect(handlers.setPromoCodeIsValid).toHaveBeenLastCalledWith(true);
    expect(handlers.setPromoCodeData).toHaveBeenLastCalledWith(promo);
  });

  test("aucun avantage actif : le code s'applique sans alerte", async () => {
    const handlers = renderBlock();

    await waitFor(() =>
      expect(handlers.setPromoCodeData).toHaveBeenLastCalledWith(promo),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
