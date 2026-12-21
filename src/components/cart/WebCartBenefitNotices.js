"use client";
import React, { useEffect, useState } from "react";
import { FaExclamationCircle, FaGift } from "react-icons/fa";
import { translate } from "@/domain/i18n/messages";
import { getSubscriptionConfig } from "@/services/SubscriptionServices";
import {
  ALWAYS_INCLUDED_PERK_KINDS,
  listUnusedAlwaysIncludedPerks,
} from "@/domain/cart/alwaysIncludedPerksPolicy";
import {
  getBasketItemsExcludedFromOffer,
  isGlobalDiscountOffer,
  OFFER_TYPES_WITH_EXCLUDED_CATEGORIES,
} from "@/utils/smartOfferHandlers";

const PERK_TITLE_KEYS = {
  [ALWAYS_INCLUDED_PERK_KINDS.CLUB_ITEM]: "cart.benefitChoice.perkClubTitle",
  [ALWAYS_INCLUDED_PERK_KINDS.BIRTHDAY_ITEM]:
    "cart.benefitChoice.perkBirthdayTitle",
};

/**
 * Lignes du panier que le rabais choisi ne remise pas : catégories exclues, articles verrouillés
 * promo et, pour un rabais sur tout le panier, les offres (combos).
 */
const listNamesOutsideDiscount = ({
  smartOffer,
  basketItems,
  basketOffers,
}) => {
  if (
    !smartOffer ||
    !OFFER_TYPES_WITH_EXCLUDED_CATEGORIES.includes(smartOffer.offerType)
  )
    return [];
  const excluded = new Set(
    getBasketItemsExcludedFromOffer(basketItems, smartOffer),
  );
  const items = (basketItems || []).filter(
    (item) => excluded.has(item) || (item?.promoLocked && item.price > 0),
  );
  const offers = isGlobalDiscountOffer(smartOffer) ? basketOffers || [] : [];
  const names = [...items, ...offers]
    .map((line) => String(line?.name || "").trim())
    .filter(Boolean);
  return [...new Set(names)];
};

const NoticeCard = ({ icon, title, detail, action, testId }) => (
  <div
    role="status"
    data-testid={testId}
    className="mb-3 flex items-start justify-between gap-2.5 rounded-xl border border-[#F7A600] bg-[#fffbeb] p-3"
  >
    <span className="flex min-w-0 items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-[#B45309]">{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-[#1a1714]">{title}</span>
        {detail ? (
          <span className="mt-0.5 block text-xs text-[#6B7280]">{detail}</span>
        ) : null}
      </span>
    </span>
    {action || null}
  </div>
);

/**
 * Rappels du panier (ADR 0016 du serveur) : article Club / cadeau d'anniversaire ajoutables
 * directement dans le panier, et articles que le rabais choisi ne couvre pas.
 */
export default function WebCartBenefitNotices({
  user,
  clubActive,
  basketItems,
  basketOffers,
  discountOffer,
  onClaimPerk,
}) {
  const [subscriptionConfig, setSubscriptionConfig] = useState(null);

  useEffect(() => {
    let active = true;
    getSubscriptionConfig()
      .then((response) => {
        if (active && response?.status)
          setSubscriptionConfig(response.data || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const perks = user
    ? listUnusedAlwaysIncludedPerks({
        user,
        subscriptionConfig,
        basketItems,
        clubActive,
      })
    : [];
  const outsideDiscount = listNamesOutsideDiscount({
    smartOffer: discountOffer,
    basketItems,
    basketOffers,
  });

  return (
    <>
      {perks.map((perk) => (
        <NoticeCard
          key={perk.kind}
          testId={`cart-perk-${perk.kind}`}
          icon={<FaGift size={15} />}
          title={translate(PERK_TITLE_KEYS[perk.kind])}
          detail={translate("cart.benefitChoice.perkAddAtCheckout", "fr", {
            item: perk.name || translate("cart.benefitChoice.perkItemFallback"),
          })}
          action={
            typeof onClaimPerk === "function" ? (
              <button
                type="button"
                data-testid={`cart-perk-add-${perk.kind}`}
                onClick={() => onClaimPerk(perk)}
                className="shrink-0 cursor-pointer rounded-lg bg-pr px-3 py-1.5 text-xs font-extrabold text-[#1a1714] transition hover:brightness-95"
              >
                {translate("cart.benefitChoice.perkAddCta")}
              </button>
            ) : null
          }
        />
      ))}
      {outsideDiscount.length > 0 && (
        <NoticeCard
          testId="cart-discount-exclusions"
          icon={<FaExclamationCircle size={15} />}
          title={translate("cart.benefitChoice.discountExclusionsTitle")}
          detail={translate(
            "cart.benefitChoice.discountExclusionsDetail",
            "fr",
            {
              items: outsideDiscount.join(", "),
            },
          )}
        />
      )}
    </>
  );
}
