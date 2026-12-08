import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import CartCheckoutSuggestionsModal from "../CartCheckoutSuggestionsModal";

jest.mock("next/image", () => ({
  __esModule: true,
  default: function MockImage({ src, alt }) {
    return React.createElement("img", { src, alt });
  },
}));

const CATEGORIES = [
  {
    id: "cat-drinks",
    name: "Boissons",
    slug: "boissons",
    image: "",
    items: [
      {
        id: "item-coke",
        name: "Coca-Cola",
        slug: "coca-cola",
        image: "https://example.com/coke.jpg",
        description: "",
        price: 2.99,
        categoryId: "cat-drinks",
        categoryName: "Boissons",
        categorySlug: "boissons",
      },
    ],
  },
  {
    id: "cat-desserts",
    name: "Desserts",
    slug: "les-desserts",
    image: "",
    items: [
      {
        id: "item-churro",
        name: "Churros",
        slug: "churros",
        image: "",
        description: "",
        price: 5.49,
        categoryId: "cat-desserts",
        categoryName: "Desserts",
        categorySlug: "les-desserts",
      },
    ],
  },
];

describe("CartCheckoutSuggestionsModal", () => {
  test("renders simplified header, mixed items without category tabs, and Non, merci CTA", () => {
    const onSelectItem = jest.fn();
    const onDismiss = jest.fn();
    const onProceedToCheckout = jest.fn();

    render(
      <CartCheckoutSuggestionsModal
        visible
        categories={CATEGORIES}
        basketItems={[{ id: "item-coke" }, { id: "item-coke" }]}
        onSelectItem={onSelectItem}
        onDismiss={onDismiss}
        onProceedToCheckout={onProceedToCheckout}
      />,
    );

    expect(screen.getByTestId("cart-suggestions-modal")).toBeInTheDocument();
    expect(screen.getByText("Terminer votre commande")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(
      screen.getByTestId("cart-suggestions-item-item-coke"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("cart-suggestions-item-item-churro"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("cart-suggestions-count-item-coke"),
    ).toHaveTextContent("×2");

    fireEvent.click(screen.getByTestId("cart-suggestions-item-item-churro"));
    expect(onSelectItem).toHaveBeenCalledWith(CATEGORIES[1].items[0]);
    expect(onProceedToCheckout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("cart-suggestions-close"));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(2);
    expect(onProceedToCheckout).not.toHaveBeenCalled();

    const proceedBtn = screen.getByTestId("cart-suggestions-proceed");
    expect(proceedBtn).toHaveTextContent("Non, merci");
    fireEvent.click(proceedBtn);
    expect(onProceedToCheckout).toHaveBeenCalledTimes(1);
  });
});
