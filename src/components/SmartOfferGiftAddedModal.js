"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { FaGift } from "react-icons/fa";
import { translate } from "@/domain/i18n/messages";

function resolveGiftModalCopy(mode, isMystery, hasMultipleChoices) {
  if (mode === "choose") {
    return {
      badgeText: translate(
        isMystery ? "cart.autoGift.mysteryBadge" : "cart.autoGift.chooseBadge",
      ),
      titleText: translate(
        isMystery
          ? "cart.autoGift.chooseMysteryTitle"
          : "cart.autoGift.chooseTitle",
      ),
      subtitleText: translate("cart.autoGift.chooseSubtitle"),
      primaryLabel: translate("cart.autoGift.chooseButton"),
      secondaryLabel: translate("cart.autoGift.laterButton"),
    };
  }
  return {
    badgeText: translate(
      isMystery ? "cart.autoGift.mysteryBadge" : "cart.autoGift.badge",
    ),
    titleText: translate(
      isMystery ? "cart.autoGift.mysteryTitle" : "cart.autoGift.title",
    ),
    subtitleText: translate("cart.autoGift.subtitle"),
    primaryLabel: translate("cart.autoGift.okButton"),
    secondaryLabel: translate(
      hasMultipleChoices
        ? "cart.autoGift.changeButton"
        : "cart.autoGift.customizeButton",
    ),
  };
}

export default function SmartOfferGiftAddedModal({
  mode = "added",
  visible,
  gift,
  hasMultipleChoices,
  isMystery,
  onClose,
  onPrimaryAction,
  onSecondaryAction,
}) {
  useEffect(() => {
    if (!visible) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && onClose) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, onClose]);

  if (!visible || (mode !== "choose" && !gift)) return null;

  const { badgeText, titleText, subtitleText, primaryLabel, secondaryLabel } =
    resolveGiftModalCopy(mode, isMystery, hasMultipleChoices);
  const primaryHandler = onPrimaryAction || onClose;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auto-gift-added-title"
      data-testid="auto-gift-added-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-pr bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[#fde68a] bg-[#fffbeb] px-3 py-1 text-[11px] font-black tracking-wider text-[#b45309]">
          <FaGift size={13} />
          <span>{badgeText}</span>
        </div>

        <h3
          id="auto-gift-added-title"
          data-testid="auto-gift-added-title"
          className="mt-3 font-bebas-neue text-3xl tracking-wide text-[#1a1714]"
        >
          {titleText}
        </h3>
        <p className="mt-1 text-sm text-[#55504a]">{subtitleText}</p>

        {gift?.name ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-3">
            {gift.image ? (
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#f3f4f6]">
                <Image
                  src={gift.image}
                  alt={gift.name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p
                data-testid="auto-gift-added-name"
                className="truncate text-sm font-bold text-[#1a1714]"
              >
                {gift.name}
              </p>
              {gift.size ? (
                <p className="text-xs text-[#6b7280]">{gift.size}</p>
              ) : null}
            </div>
            <span className="shrink-0 rounded-full bg-green-600 px-3 py-1 text-[11px] font-black tracking-wider text-white">
              {translate("cart.autoGift.freePill")}
            </span>
          </div>
        ) : null}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            data-testid="auto-gift-ok-btn"
            onClick={primaryHandler}
            className="w-full cursor-pointer rounded-xl bg-pr py-3 font-bebas-neue text-xl tracking-wider text-[#1a1714] transition hover:brightness-95"
          >
            {primaryLabel}
          </button>
          {onSecondaryAction ? (
            <button
              type="button"
              data-testid="auto-gift-secondary-btn"
              onClick={onSecondaryAction}
              className="w-full cursor-pointer rounded-xl border border-[#d6cec0] py-2.5 text-sm font-bold text-[#1a1714] transition hover:bg-[#f5efe4]"
            >
              {secondaryLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
