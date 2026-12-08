import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  BasketProvider,
  useBasket,
  useSelectAutoGiftAnnouncedOfferId,
  useSelectAutoGiftOptedOutOfferId,
  useSelectCartSuggestionsCompleted,
  useSelectMissingGiftWarningDismissedOfferId,
} from "../BasketContext";

jest.mock("@next/third-parties/google", () => ({
  sendGTMEvent: jest.fn(),
}));

function BasketHarness() {
  const {
    state,
    addToBasket,
    removeFromBasket,
    clearBasket,
    markCartSuggestionsCompleted,
    dismissMissingGiftWarningForOffer,
  } = useBasket();
  const suggestionsCompleted = useSelectCartSuggestionsCompleted();
  const dismissedOfferId = useSelectMissingGiftWarningDismissedOfferId();

  return (
    <div>
      <span data-testid="basket-size">{state.size}</span>
      <span data-testid="suggestions-completed">
        {String(suggestionsCompleted)}
      </span>
      <span data-testid="dismissed-gift-offer">
        {dismissedOfferId || "null"}
      </span>
      <button
        type="button"
        data-testid="add-item"
        onClick={() => addToBasket({ id: "item-1", name: "Poutine", price: 12 })}
      />
      <button
        type="button"
        data-testid="complete-suggestions"
        onClick={() => markCartSuggestionsCompleted()}
      />
      <button
        type="button"
        data-testid="dismiss-gift-warning"
        onClick={() => dismissMissingGiftWarningForOffer("offer-1")}
      />
      <button
        type="button"
        data-testid="remove-last"
        onClick={() => {
          const last = state.items[state.items.length - 1];
          if (last) removeFromBasket(last.uid);
        }}
      />
      <button
        type="button"
        data-testid="clear-basket"
        onClick={() => clearBasket()}
      />
    </div>
  );
}

function AutoGiftHarness() {
  const {
    state,
    addToBasket,
    removeFromBasket,
    clearBasket,
    markAutoGiftAnnouncedForOffer,
  } = useBasket();
  const announcedOfferId = useSelectAutoGiftAnnouncedOfferId();
  const optedOutOfferId = useSelectAutoGiftOptedOutOfferId();
  const dismissedOfferId = useSelectMissingGiftWarningDismissedOfferId();

  return (
    <div>
      <span data-testid="announced-offer">{announcedOfferId || "null"}</span>
      <span data-testid="opted-out-offer">{optedOutOfferId || "null"}</span>
      <span data-testid="auto-dismissed-offer">
        {dismissedOfferId || "null"}
      </span>
      <button
        type="button"
        data-testid="add-paid-item"
        onClick={() => addToBasket({ id: "paid-1", name: "Burger", price: 14 })}
      />
      <button
        type="button"
        data-testid="add-auto-gift"
        onClick={() =>
          addToBasket({
            id: "gift-1",
            name: "Churros",
            price: 0,
            isSmartOfferFreeItem: true,
            autoAddedSmartOfferGift: true,
            smartOfferGiftOfferId: "offer-1",
          })
        }
      />
      <button
        type="button"
        data-testid="announce-gift"
        onClick={() => markAutoGiftAnnouncedForOffer("offer-1")}
      />
      <button
        type="button"
        data-testid="auto-revert-gift"
        onClick={() => {
          const gift = state.items.find((it) => it.isSmartOfferFreeItem);
          if (gift) removeFromBasket({ uid: gift.uid, isAutoRevert: true });
        }}
      />
      <button
        type="button"
        data-testid="manual-remove-gift"
        onClick={() => {
          const gift = state.items.find((it) => it.isSmartOfferFreeItem);
          if (gift) removeFromBasket(gift.uid);
        }}
      />
      <button
        type="button"
        data-testid="auto-clear-basket"
        onClick={() => clearBasket()}
      />
    </div>
  );
}

describe("BasketContext cart suggestions completion lifecycle", () => {
  test("does not mark completed on addToBasket and resets when basket empties or clears", () => {
    render(
      <BasketProvider>
        <BasketHarness />
      </BasketProvider>,
    );

    expect(screen.getByTestId("suggestions-completed")).toHaveTextContent(
      "false",
    );

    fireEvent.click(screen.getByTestId("add-item"));
    expect(screen.getByTestId("basket-size")).toHaveTextContent("1");
    expect(screen.getByTestId("suggestions-completed")).toHaveTextContent(
      "false",
    );

    fireEvent.click(screen.getByTestId("complete-suggestions"));
    expect(screen.getByTestId("suggestions-completed")).toHaveTextContent(
      "true",
    );

    fireEvent.click(screen.getByTestId("remove-last"));
    expect(screen.getByTestId("basket-size")).toHaveTextContent("0");
    expect(screen.getByTestId("suggestions-completed")).toHaveTextContent(
      "false",
    );

    fireEvent.click(screen.getByTestId("add-item"));
    fireEvent.click(screen.getByTestId("complete-suggestions"));
    expect(screen.getByTestId("suggestions-completed")).toHaveTextContent(
      "true",
    );

    fireEvent.click(screen.getByTestId("clear-basket"));
    expect(screen.getByTestId("basket-size")).toHaveTextContent("0");
    expect(screen.getByTestId("suggestions-completed")).toHaveTextContent(
      "false",
    );
  });

  test("remembers dismissed gift warning across item additions and resets when basket empties or clears", () => {
    render(
      <BasketProvider>
        <BasketHarness />
      </BasketProvider>,
    );

    expect(screen.getByTestId("dismissed-gift-offer")).toHaveTextContent(
      "null",
    );

    fireEvent.click(screen.getByTestId("add-item"));
    fireEvent.click(screen.getByTestId("dismiss-gift-warning"));
    expect(screen.getByTestId("dismissed-gift-offer")).toHaveTextContent(
      "offer-1",
    );

    fireEvent.click(screen.getByTestId("add-item"));
    expect(screen.getByTestId("dismissed-gift-offer")).toHaveTextContent(
      "offer-1",
    );

    fireEvent.click(screen.getByTestId("remove-last"));
    expect(screen.getByTestId("dismissed-gift-offer")).toHaveTextContent(
      "offer-1",
    );
    fireEvent.click(screen.getByTestId("remove-last"));
    expect(screen.getByTestId("dismissed-gift-offer")).toHaveTextContent(
      "null",
    );

    fireEvent.click(screen.getByTestId("add-item"));
    fireEvent.click(screen.getByTestId("dismiss-gift-warning"));
    fireEvent.click(screen.getByTestId("clear-basket"));
    expect(screen.getByTestId("dismissed-gift-offer")).toHaveTextContent(
      "null",
    );
  });

  test("distinguishes auto-revert from manual removal of smart-offer gift and resets on clear", () => {
    render(
      <BasketProvider>
        <AutoGiftHarness />
      </BasketProvider>,
    );

    fireEvent.click(screen.getByTestId("add-paid-item"));
    fireEvent.click(screen.getByTestId("add-auto-gift"));
    fireEvent.click(screen.getByTestId("announce-gift"));
    expect(screen.getByTestId("announced-offer")).toHaveTextContent("offer-1");
    expect(screen.getByTestId("opted-out-offer")).toHaveTextContent("null");

    fireEvent.click(screen.getByTestId("auto-revert-gift"));
    expect(screen.getByTestId("announced-offer")).toHaveTextContent("null");
    expect(screen.getByTestId("opted-out-offer")).toHaveTextContent("null");

    fireEvent.click(screen.getByTestId("add-auto-gift"));
    fireEvent.click(screen.getByTestId("announce-gift"));
    fireEvent.click(screen.getByTestId("manual-remove-gift"));
    expect(screen.getByTestId("opted-out-offer")).toHaveTextContent("offer-1");
    expect(screen.getByTestId("auto-dismissed-offer")).toHaveTextContent(
      "offer-1",
    );

    fireEvent.click(screen.getByTestId("auto-clear-basket"));
    expect(screen.getByTestId("announced-offer")).toHaveTextContent("null");
    expect(screen.getByTestId("opted-out-offer")).toHaveTextContent("null");
    expect(screen.getByTestId("auto-dismissed-offer")).toHaveTextContent(
      "null",
    );
  });
});
