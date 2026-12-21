"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  evaluateGlobalOffers,
  getPublicGlobalOffers,
} from "@/services/GlobalOffersServices";
import {
  buildGlobalOfferBasketItem,
  computeGlobalOfferProgress,
  evaluateGlobalOffersClientSide,
  getGlobalOfferGiftChoices,
  isGiftLineValidForOffer,
} from "@/domain/globalOffers/globalOfferClientPolicy";
import GlobalOfferChoicePicker from "./GlobalOfferChoicePicker";
import LostGiftAlertBox from "./LostGiftAlertBox";

const resolveBannerTitle = (
  isUnlocked,
  appliedOffer,
  nextTierOffer,
  breakdown,
) => {
  if (isUnlocked) return `Cadeau débloqué : ${appliedOffer.name}`;
  if (nextTierOffer) {
    return `Encore ${Number(breakdown?.remainingToUnlockHT || 0).toFixed(2)}$ pour « ${nextTierOffer.name} »`;
  }
  return "Offre globale disponible";
};

const resolveBannerSubtitle = (
  isUnlocked,
  choices,
  appliedOffer,
  breakdown,
) => {
  if (isUnlocked) {
    if (choices.length > 1) {
      return `Sélectionnez 1 article offert parmi ${choices.length} choix disponibles.`;
    }
    const first = choices[0];
    const sizeText = first?.size ? ` (${first.size})` : "";
    return `Article offert : ${first?.name || appliedOffer?.freeItem?.name || "Cadeau"}${sizeText}`;
  }
  if (breakdown?.lostDueToDiscount) {
    const eligible = Number(
      breakdown.eligibleSubtotalAfterDiscountsHT || 0,
    ).toFixed(2);
    return `Vos rabais ramènent votre sous-total à ${eligible}$.`;
  }
  return "";
};

const CheckoutGlobalOfferBanner = ({
  subTotal,
  subTotalWithDiscount,
  basketItems,
  onAddGiftItem,
  onSelectGiftItem,
  onRemoveGlobalGifts,
  onLostAlertChange = null,
  // Un seul avantage au choix (ADR 0016 du serveur) : sans ce feu vert, le bandeau signale l'offre
  // atteinte (onAppliedOfferChange) mais ne propose pas son article et ne s'affiche pas.
  giftSelectionEnabled = true,
  onAppliedOfferChange = null,
  onProgressChange = null,
}) => {
  const normalizedRawSubtotal = Math.max(0, Number(subTotal) || 0);
  const effectiveDiscountedSubtotal =
    subTotalWithDiscount === undefined || subTotalWithDiscount === null
      ? normalizedRawSubtotal
      : Math.min(
          normalizedRawSubtotal,
          Math.max(0, Number(subTotalWithDiscount) || 0),
        );
  const [offers, setOffers] = useState([]);
  const [hasFetchedOffers, setHasFetchedOffers] = useState(false);
  const evalKey = `${offers.map((o) => o?._id || o?.id || "").join(",")}:${normalizedRawSubtotal}:${effectiveDiscountedSubtotal}`;
  const clientEvaluation = useMemo(() => {
    if (!hasFetchedOffers) return null;
    return evaluateGlobalOffersClientSide({
      offers,
      subtotalBeforeDiscountsHT: normalizedRawSubtotal,
      subtotalAfterDiscountsHT: effectiveDiscountedSubtotal,
    });
  }, [
    hasFetchedOffers,
    offers,
    normalizedRawSubtotal,
    effectiveDiscountedSubtotal,
  ]);
  const [serverEval, setServerEval] = useState(null);
  const evaluation =
    hasFetchedOffers && offers.length > 0 && serverEval?.key === evalKey
      ? serverEval.data
      : clientEvaluation;
  const [lostGiftAlert, setLostGiftAlert] = useState(null);
  const manualRemoveRef = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getPublicGlobalOffers();
        if (active && res?.status) {
          setOffers(Array.isArray(res.data) ? res.data : []);
        }
      } finally {
        if (active) setHasFetchedOffers(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!hasFetchedOffers || offers.length === 0 || normalizedRawSubtotal <= 0) {
      return undefined;
    }
    (async () => {
      const res = await evaluateGlobalOffers({
        subtotalBeforeDiscountsHT: normalizedRawSubtotal,
        subtotalAfterDiscountsHT: effectiveDiscountedSubtotal,
      });
      if (active && res?.status && res?.data) {
        setServerEval({ key: evalKey, data: res.data });
      }
    })();
    return () => {
      active = false;
    };
  }, [
    hasFetchedOffers,
    offers.length,
    evalKey,
    normalizedRawSubtotal,
    effectiveDiscountedSubtotal,
  ]);

  const appliedOffer = evaluation?.appliedOffer || null;
  const appliedOfferId = String(appliedOffer?._id || appliedOffer?.id || "");
  // L'identifiant suffit à détecter un changement : l'objet évalué change à chaque évaluation.
  const appliedOfferRef = useRef(appliedOffer);
  appliedOfferRef.current = appliedOffer;
  useEffect(() => {
    if (typeof onAppliedOfferChange === "function") {
      onAppliedOfferChange(appliedOfferRef.current);
    }
  }, [appliedOfferId, onAppliedOfferChange]);
  const progressOffer = evaluation?.progressOffer || evaluation?.nextTierOffer || null;
  const progressOfferId = String(progressOffer?._id || progressOffer?.id || "");
  const progressThreshold = Number(progressOffer?.minSubtotal) || 0;
  const progressCurrent = Number(
    evaluation?.calculationBreakdown?.eligibleSubtotalAfterDiscountsHT ??
      evaluation?.calculationBreakdown?.subtotalBeforeDiscountsHT ??
      effectiveDiscountedSubtotal,
  );
  const progressKey = progressOfferId
    ? `${progressOfferId}:${progressThreshold}:${progressCurrent}`
    : "";
  const progressOfferRef = useRef(progressOffer);
  progressOfferRef.current = progressOffer;
  useEffect(() => {
    if (typeof onProgressChange !== "function") return;
    if (!progressOfferRef.current || progressThreshold <= 0) {
      onProgressChange(null);
      return;
    }
    onProgressChange({
      offer: progressOfferRef.current,
      threshold: progressThreshold,
      current: progressCurrent,
    });
  }, [progressKey, progressThreshold, progressCurrent, onProgressChange]);
  const existingGift = (basketItems || []).find(
    (it) => it?.isGlobalOfferFreeItem,
  );

  useEffect(() => {
    if (appliedOffer || Number(subTotal) <= 0) {
      setLostGiftAlert(null);
    }
  }, [appliedOffer, subTotal]);

  useEffect(() => {
    if (typeof onLostAlertChange === "function") {
      onLostAlertChange(Boolean(lostGiftAlert));
    }
  }, [lostGiftAlert, onLostAlertChange]);

  useEffect(() => {
    if (!hasFetchedOffers || !evaluation || !existingGift) return;
    if (!appliedOffer || !isGiftLineValidForOffer(existingGift, appliedOffer)) {
      const wasManual = manualRemoveRef.current;
      manualRemoveRef.current = false;
      if (!wasManual && Number(subTotal) > 0 && !appliedOffer) {
        setLostGiftAlert({
          itemName: existingGift.name || "votre article offert",
          minSubtotal: Number(evaluation?.progressOffer?.minSubtotal) || 0,
        });
      }
      onRemoveGlobalGifts();
    }
  }, [
    hasFetchedOffers,
    evaluation,
    appliedOffer,
    existingGift,
    onRemoveGlobalGifts,
    subTotal,
  ]);

  if (!evaluation || (offers.length === 0 && !lostGiftAlert)) return null;
  if (!giftSelectionEnabled && !lostGiftAlert) return null;

  const { calculationBreakdown, nextTierOffer } = evaluation;
  const isUnlocked = Boolean(appliedOffer);
  const progress = computeGlobalOfferProgress(evaluation);
  const choices = isUnlocked ? getGlobalOfferGiftChoices(appliedOffer) : [];
  const subtitle = resolveBannerSubtitle(isUnlocked, choices, appliedOffer, calculationBreakdown);
  const handleSelectChoice = (choice) => {
    const giftItem = buildGlobalOfferBasketItem(appliedOffer, choice);
    if (typeof onSelectGiftItem === "function") return onSelectGiftItem(giftItem);
    manualRemoveRef.current = true;
    onRemoveGlobalGifts();
    onAddGiftItem(giftItem);
  };
  const handleManualRemove = () => {
    manualRemoveRef.current = true;
    setLostGiftAlert(null);
    onRemoveGlobalGifts();
  };

  return (
    <div
      className={`mt-4 rounded-2xl border bg-[#111827] p-4 ${
        isUnlocked ? "border-[#10B981]" : "border-[#374151]"
      }`}
    >
      <LostGiftAlertBox
        alert={lostGiftAlert}
        onDismiss={() => setLostGiftAlert(null)}
      />

      <div className="flex items-start justify-between gap-3">
        <p
          className={`text-sm font-bold ${isUnlocked ? "text-[#6EE7B7]" : "text-[#F7A600]"}`}
        >
          {resolveBannerTitle(
            isUnlocked,
            appliedOffer,
            nextTierOffer,
            calculationBreakdown,
          )}
        </p>
        {progress.showProgress && (
          <p className="whitespace-nowrap text-xs font-bold text-gray-400">
            {progress.currentHT.toFixed(2)}$ / {progress.targetHT.toFixed(2)}$
          </p>
        )}
      </div>

      {progress.showProgress && (
        <div
          data-testid="global-offer-progress-bar"
          className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/15"
        >
          <div
            className="h-full rounded-full bg-[#F7A600] transition-all duration-300"
            style={{ width: `${progress.progressPercent}%` }}
          />
        </div>
      )}

      {Boolean(subtitle) && (
        <p
          className={`mt-2 text-xs ${isUnlocked ? "text-[#6EE7B7]" : "text-gray-300"}`}
        >
          {subtitle}
        </p>
      )}

      {isUnlocked && giftSelectionEnabled && (
        <GlobalOfferChoicePicker
          choices={choices}
          existingGift={existingGift}
          onSelectChoice={handleSelectChoice}
          onRemove={handleManualRemove}
        />
      )}
    </div>
  );
};

export default CheckoutGlobalOfferBanner;
