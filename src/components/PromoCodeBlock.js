import { verifyPromoCode } from "@/services/FoodServices";
import React, { useState } from "react";
import {
  buildPromoExcludedItemsLabel,
  calculatePromoEligibleSubtotalForBasket,
  getPromoExcludedBasketEntries,
  toSafeNumber,
  validatePromoCodeAgainstBasket,
} from "@/utils/promoCodeHelpers";

const PromoCodeBlock = ({
  userId,
  basketItems,
  basketOffers = [],
  promoCodeData,
  setPromoCodeData,
  promoCodeIsValid,
  setPromoCodeIsValid,
  promoCodeAllowed,
  subTotal,
  promoCodeError,
  setPromoCodeError,
  // Offre personnalisée active : le code promo la suspend. On demande au client de choisir.
  activeSmartOffer = null,
  onPromoReplacesSmartOffer,
}) => {
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendingPromo, setPendingPromo] = useState(null);
  const smartOfferHasGift = (basketItems || []).some((item) => item?.isSmartOfferFreeItem);
  const smartOfferLabel = String(
    activeSmartOffer?.notificationBody || activeSmartOffer?.notificationTitle || ""
  ).trim();

  const applyPromo = (promo) => {
    setPromoCodeIsValid(true);
    setPromoCodeData(promo);
  };
  const keepSmartOffer = () => {
    setPendingPromo(null);
    setCode("");
  };
  const usePromoInsteadOfOffer = () => {
    const promo = pendingPromo;
    setPendingPromo(null);
    if (onPromoReplacesSmartOffer) onPromoReplacesSmartOffer();
    applyPromo(promo);
  };
  const promoExcludedItemsLabel = buildPromoExcludedItemsLabel(
    getPromoExcludedBasketEntries({
      basketItems,
      basketOffers,
      promoCode: promoCodeData,
    })
  );
  const handleVerifyPromoCode = async () => {
    try {
      setIsLoading(true);
      setPromoCodeError(null);
      setPromoCodeIsValid(false);

      if (!promoCodeAllowed) {
        setPromoCodeError(
          "Un abonnement actif est déjà appliqué. Les codes promo ne sont pas cumulables."
        );
        return;
      }

      const response = await verifyPromoCode(code, userId);

      if (response.status) {
        const validation = validatePromoCodeAgainstBasket(response.data, basketItems);
        if (!validation.isValid) {
          setPromoCodeError(validation.message);
          setPromoCodeIsValid(false);
          return;
        }

        const eligibleSubtotal = calculatePromoEligibleSubtotalForBasket({
          basketItems,
          basketOffers,
          subTotal,
          promoCode: response.data,
        });

        if (
          (response.data.type === "amount" || response.data.type === "percent") &&
          eligibleSubtotal <= 0
        ) {
          setPromoCodeError(
            "Ce code promo ne s'applique à aucun article ou offre de votre panier."
          );
          setPromoCodeIsValid(false);
          return;
        }

        // Beaucoup de clients ne voyaient pas le bandeau « offre suspendue » : choix explicite.
        if (activeSmartOffer) {
          setPendingPromo(response.data);
          return;
        }
        applyPromo(response.data);
      } else {
        setPromoCodeIsValid(false);
        setPromoCodeError(response.message);
      }
    } catch (error) {
      console.error(error);
      setPromoCodeIsValid(false);
      setPromoCodeError("Erreur lors de la vérification du code promo.");
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="rounded-md bg-white p-6 shadow-md mt-4 w-full">
      {pendingPromo && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="promo-offer-warning-title"
            aria-describedby="promo-offer-warning-body"
            className="w-full max-w-md rounded-2xl border-4 border-red-500 bg-white p-6 shadow-2xl"
          >
            <p id="promo-offer-warning-title" className="font-inter text-xl font-extrabold text-red-600">
              ⚠️ Votre offre personnalisée sera perdue
            </p>
            <div id="promo-offer-warning-body" className="mt-3 space-y-3 font-inter text-sm text-gray-700">
              {smartOfferLabel ? (
                <p className="rounded-lg bg-amber-50 p-3 font-semibold text-gray-900">« {smartOfferLabel} »</p>
              ) : null}
              <p>
                Un code promo et une offre personnalisée <strong>ne se cumulent pas</strong>.
              </p>
              <p>
                {smartOfferHasGift
                  ? "Si vous utilisez ce code promo, votre article offert sera retiré de votre panier, et votre offre ne sera plus disponible après cette commande."
                  : "Si vous utilisez ce code promo, votre offre ne s'appliquera pas à cette commande et ne sera plus disponible après."}
              </p>
            </div>
            <div className="mt-6 space-y-2">
              <button
                type="button"
                autoFocus
                onClick={keepSmartOffer}
                className="w-full cursor-pointer rounded-lg bg-[#F7A600] py-3 font-inter text-sm font-bold text-[#111827]"
              >
                Garder mon offre
              </button>
              <button
                type="button"
                onClick={usePromoInsteadOfOffer}
                className="w-full cursor-pointer rounded-lg border-2 border-red-500 py-3 font-inter text-sm font-bold text-red-600"
              >
                Utiliser le code promo
              </button>
            </div>
          </div>
        </div>
      )}
      <h2 className="font-inter font-semibold text-black md:text-xl text-base">
        Code Promo
      </h2>
      {!promoCodeAllowed && (
        <p className="text-sm font-inter text-[#6B7280] mt-2">
          Un abonnement actif est déjà appliqué. Les codes promo ne sont pas
          cumulables.
        </p>
      )}
      <div className="flex items-center gap-2 mt-4 w-full">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="COURTEAU2024"
          className=" border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-pr flex-1"
          disabled={!promoCodeAllowed}
        />
        {promoCodeIsValid ? (
          <button
            onClick={() => {
              setPromoCodeIsValid(false);
              setPromoCodeData(null);
              setPromoCodeError(null);
              setCode("");
            }}
            className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-500/90 transition font-semibold  "
          >
            Annuler
          </button>
        ) : (
          <button
            onClick={handleVerifyPromoCode}
            disabled={isLoading || !promoCodeAllowed}
            className="bg-pr text-black px-4 py-2 rounded-md hover:bg-pr/90 transition font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isLoading ? "Vérification..." : "Appliquer"}
          </button>
        )}
      </div>
      {promoCodeError && (
        <p className="text-red-500 text-sm mt-2">{promoCodeError}</p>
      )}
      {promoCodeIsValid && (
        <div className="mt-2">
        <p className="text-green-500 text-sm">
          Code promo appliqué:{" "}
          {promoCodeData.type === "percent" &&
            "Remise de " +
              promoCodeData.percent +
              "%"}
          {promoCodeData.type === "amount" &&
            "Remise de " + promoCodeData.amount + "$"}{" "}
          {promoCodeData.type === "free_item" &&
            (promoCodeData?.freeItem?.name || "Article") + " offert"}
        </p>
        {promoExcludedItemsLabel ? (
          <p className="text-[#6B7280] text-xs mt-1">
            Rabais non appliqué sur: {promoExcludedItemsLabel}
          </p>
        ) : null}
        </div>
      )}
    </div>
  );
};

export default PromoCodeBlock;
