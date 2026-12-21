"use client";
import React from "react";
import { MdClose } from "react-icons/md";
import { FaCircleCheck, FaTriangleExclamation } from "react-icons/fa6";

import { getGlobalOfferGiftChoices } from "@/domain/globalOffers/globalOfferClientPolicy";

const ModalChoicesPreview = ({ offer, heading }) => {
  const choices = getGlobalOfferGiftChoices(offer);
  if (choices.length === 0) return null;
  const label =
    choices.length > 1
      ? `${choices.length} articles au choix : ${choices.map((c) => c.name).join(", ")}`
      : `${choices[0].name}${choices[0].size ? ` (${choices[0].size})` : ""}`;
  return (
    <p className="mt-1">
      {heading} <strong>{label}</strong>.
    </p>
  );
};

const GlobalOfferCalculationModal = ({
  open,
  onClose,
  evaluation,
  promoCodeCode,
}) => {
  if (!open || !evaluation?.calculationBreakdown) return null;

  const {
    subtotalBeforeDiscountsHT,
    discountsTotalHT,
    eligibleSubtotalAfterDiscountsHT,
    isThresholdMet,
    thresholdHT,
    remainingToUnlockHT,
    lostDueToDiscount,
    lostOfferName,
    lostOfferThresholdHT,
  } = evaluation.calculationBreakdown;

  const appliedOffer = evaluation.appliedOffer;
  const nextOffer = evaluation.nextTierOffer;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="global-offer-calc-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl font-inter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {lostDueToDiscount ? (
              <FaTriangleExclamation
                className="shrink-0 text-amber-500"
                size={24}
              />
            ) : (
              <FaCircleCheck className="shrink-0 text-emerald-600" size={24} />
            )}
            <h2
              id="global-offer-calc-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Calcul de l&apos;offre globale sur seuil
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <MdClose size={22} />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-600">
          {promoCodeCode
            ? `Suite à l'application de votre code promo « ${promoCodeCode} », voici comment votre seuil d'offre globale est calculé :`
            : "Le seuil d'une offre globale est vérifié sur votre sous-total après déduction des rabais (abonnement, offre, promo) :"}
        </p>

        <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex justify-between text-slate-700">
            <span>Sous-total avant rabais</span>
            <span className="font-semibold">
              {subtotalBeforeDiscountsHT.toFixed(2)} $
            </span>
          </div>
          <div className="flex justify-between text-red-600">
            <span>Rabais appliqués (abonnement / offre / promo)</span>
            <span className="font-semibold">
              -{discountsTotalHT.toFixed(2)} $
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
            <span>Sous-total retenu</span>
            <span>{eligibleSubtotalAfterDiscountsHT.toFixed(2)} $</span>
          </div>
        </div>

        {lostDueToDiscount ? (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <p className="font-bold">
              Seuil de « {lostOfferName} » ({lostOfferThresholdHT.toFixed(2)} $)
              non atteint après rabais.
            </p>
            {nextOffer && (
              <p className="mt-1">
                Ajoutez encore{" "}
                <strong>{remainingToUnlockHT.toFixed(2)} $</strong> au panier
                pour débloquer à nouveau l&apos;offre ({nextOffer.name}).
              </p>
            )}
          </div>
        ) : isThresholdMet && appliedOffer ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
            <p className="font-bold">
              Offre débloquée : {appliedOffer.name} (seuil{" "}
              {thresholdHT.toFixed(2)} $ respecté).
            </p>
            <ModalChoicesPreview
              offer={appliedOffer}
              heading="Cadeau au choix :"
            />
          </div>
        ) : nextOffer ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
            Il vous manque <strong>{remainingToUnlockHT.toFixed(2)} $</strong>{" "}
            après rabais pour débloquer « {nextOffer.name} ».
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
        >
          J&apos;ai compris
        </button>
      </div>
    </div>
  );
};

export default GlobalOfferCalculationModal;
