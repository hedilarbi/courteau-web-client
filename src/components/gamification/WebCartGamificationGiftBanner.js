"use client";
import React from "react";
import { FaGift } from "react-icons/fa";
import {
  buildGamificationGiftBasketItem,
  findPromptableGamificationGifts,
} from "@/domain/gamification/cartGamificationGiftPolicy";

const WebCartGamificationGiftBanner = ({
  availableOffers = [],
  basketItems = [],
  onAddGift,
}) => {
  const promptableGifts = findPromptableGamificationGifts({
    availableOffers,
    basketItems,
  });
  if (promptableGifts.length === 0) return null;

  return (
    <div className="mb-3 space-y-2" data-testid="web-gamification-gift-banner">
      {promptableGifts.map((offer) => {
        const giftItem = buildGamificationGiftBasketItem(offer);
        if (!giftItem) return null;
        const sourceLabel =
          offer.gamificationSource === "raffle"
            ? "Gain du tirage"
            : "Gain de la roue";

        return (
          <div
            key={String(offer._id)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#F7A600] bg-[#1A1714] px-3.5 py-3 text-white shadow-sm"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F7A600] text-[#1A1714]">
                <FaGift size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#F7A600]">
                  {sourceLabel}
                </p>
                <p className="truncate text-xs font-bold text-white">
                  {giftItem.name} offert (cumulable avec votre rabais)
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid={`web-add-game-gift-${offer._id}`}
              onClick={() => onAddGift(giftItem)}
              className="shrink-0 cursor-pointer rounded-xl bg-[#F7A600] px-3 py-1.5 text-xs font-extrabold text-[#1A1714] hover:brightness-105"
            >
              Ajouter gratuitement
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default WebCartGamificationGiftBanner;
