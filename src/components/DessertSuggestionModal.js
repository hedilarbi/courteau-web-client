"use client";

import React from "react";
import Image from "next/image";
import { MdClose } from "react-icons/md";
import { FaPlus } from "react-icons/fa";
import { translate } from "@/domain/i18n/messages";

export default function DessertSuggestionModal({
  visible,
  desserts = [],
  onSelectDessert,
  onSeeAllDesserts,
  onSkip,
}) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dessert-upsell-title"
      data-testid="dessert-upsell-modal"
      onClick={onSkip}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#ece5d9] bg-[#fffdf9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-[#1a1714] px-6 pb-5 pt-5 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pr px-3 py-1 text-[10px] font-black tracking-wider text-[#1a1714]">
            🍰 {translate("cart.dessertUpsell.badge")}
          </span>
          <button
            type="button"
            aria-label={translate("cart.dessertUpsell.closeLabel")}
            data-testid="dessert-upsell-close"
            onClick={onSkip}
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white transition hover:border-pr hover:text-pr"
          >
            <MdClose size={22} />
          </button>
          <h3
            id="dessert-upsell-title"
            className="mt-2.5 font-bebas-neue text-3xl tracking-wide text-white"
          >
            {translate("cart.dessertUpsell.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-gray-300">
            {translate("cart.dessertUpsell.subtitle")}
          </p>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-3.5 overflow-y-auto p-4 sm:p-5">
          {desserts.map((dessert) => (
            <button
              key={dessert.id}
              type="button"
              data-testid={`dessert-upsell-item-${dessert.id}`}
              onClick={() => onSelectDessert(dessert)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#ece5d9] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-pr hover:shadow-md"
            >
              <div className="relative h-28 w-full overflow-hidden bg-[#f5efe4] sm:h-32">
                {dessert.image ? (
                  <Image
                    src={dessert.image}
                    alt={dessert.name}
                    fill
                    sizes="(max-width: 640px) 45vw, 220px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl">
                    🍰
                  </div>
                )}
                {dessert.price > 0 && (
                  <span className="absolute bottom-2 right-2 rounded-full border border-pr bg-[#1a1714]/90 px-2.5 py-0.5 text-[11px] font-bold text-pr">
                    {translate("cart.dessertUpsell.fromPrice", "fr", {
                      price: dessert.price.toFixed(2),
                    })}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-3">
                <p className="line-clamp-2 text-sm font-bold text-[#1a1714]">
                  {dessert.name}
                </p>
                <span className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-pr py-2 text-xs font-bold text-[#1a1714] transition group-hover:brightness-95">
                  {translate("cart.dessertUpsell.choose")}
                  <FaPlus size={10} />
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-2 border-t border-[#ece5d9] bg-white px-5 py-4">
          <button
            type="button"
            data-testid="dessert-upsell-see-all"
            onClick={onSeeAllDesserts}
            className="w-full cursor-pointer rounded-xl bg-pr py-3 font-bebas-neue text-xl tracking-wider text-[#1a1714] transition hover:brightness-95"
          >
            {translate("cart.dessertUpsell.seeAll")}
          </button>
          <button
            type="button"
            data-testid="dessert-upsell-skip"
            onClick={onSkip}
            className="w-full cursor-pointer rounded-xl border border-[#d6cec0] py-2.5 text-xs font-bold text-[#55504a] transition hover:bg-[#f5efe4]"
          >
            {translate("cart.dessertUpsell.skip")}
          </button>
        </div>
      </div>
    </div>
  );
}

