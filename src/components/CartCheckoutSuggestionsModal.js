"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { MdClose } from "react-icons/md";
import { FaPlus } from "react-icons/fa";
import { translate } from "@/domain/i18n/messages";
import {
  countItemInBasket,
  getMixedSuggestionItems,
} from "@/domain/cart/cartCheckoutSuggestionsPolicy";

function SuggestionItemCard({ item, countInCart, onSelectItem }) {
  return (
    <button
      type="button"
      data-testid={`cart-suggestions-item-${item.id}`}
      onClick={() => onSelectItem(item)}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#ece5d9] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-pr hover:shadow-md"
    >
      <div className="relative h-28 w-full overflow-hidden bg-[#f5efe4] sm:h-32">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 45vw, 280px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl">
            🍽️
          </div>
        )}
        {countInCart > 0 && (
          <span
            data-testid={`cart-suggestions-count-${item.id}`}
            className="absolute left-2 top-2 rounded-full bg-[#1a1714]/90 px-2.5 py-0.5 text-[11px] font-black text-pr shadow"
          >
            {translate("cart.suggestions.inCartCount", "fr", {
              count: countInCart,
            })}
          </span>
        )}
        {item.price > 0 && (
          <span className="absolute bottom-2 right-2 rounded-full border border-pr bg-[#1a1714]/90 px-2.5 py-0.5 text-[11px] font-bold text-pr">
            {translate("cart.suggestions.fromPrice", "fr", {
              price: item.price.toFixed(2),
            })}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between p-3">
        <p className="line-clamp-2 text-sm font-bold text-[#1a1714]">
          {item.name}
        </p>
        <span className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-pr py-2 text-xs font-bold text-[#1a1714] transition group-hover:brightness-95">
          {translate("cart.suggestions.choose")}
          <FaPlus size={10} />
        </span>
      </div>
    </button>
  );
}

export default function CartCheckoutSuggestionsModal({
  visible,
  categories = [],
  basketItems = [],
  onSelectItem,
  onDismiss,
  onProceedToCheckout,
}) {
  useEffect(() => {
    if (!visible) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && onDismiss) {
        onDismiss();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, onDismiss]);

  if (!visible) return null;

  const visibleItems = getMixedSuggestionItems(categories);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-suggestions-title"
      data-testid="cart-suggestions-modal"
      onClick={onDismiss}
    >
      <div
        className="flex h-[88dvh] max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#ece5d9] bg-[#fffdf9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 bg-[#1a1714] px-5 py-4 text-white sm:px-6">
          <h3
            id="cart-suggestions-title"
            className="font-bebas-neue text-3xl tracking-wide text-white"
          >
            {translate("cart.suggestions.title")}
          </h3>
          <button
            type="button"
            aria-label={translate("cart.suggestions.closeLabel")}
            data-testid="cart-suggestions-close"
            onClick={onDismiss}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white transition hover:border-pr hover:text-pr"
          >
            <MdClose size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {visibleItems.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5">
              {visibleItems.map((item) => (
                <SuggestionItemCard
                  key={item.id}
                  item={item}
                  countInCart={countItemInBasket(basketItems, item.id)}
                  onSelectItem={onSelectItem}
                />
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-[#8a8074]">
              {translate("cart.suggestions.emptyCategory")}
            </p>
          )}
        </div>

        <div className="border-t border-[#ece5d9] bg-white px-5 py-4">
          <button
            type="button"
            data-testid="cart-suggestions-proceed"
            onClick={onProceedToCheckout}
            className="w-full cursor-pointer rounded-xl bg-pr py-3.5 font-bebas-neue text-xl tracking-wider text-[#1a1714] transition hover:brightness-95"
          >
            {translate("cart.suggestions.proceed")}
          </button>
        </div>
      </div>
    </div>
  );
}
