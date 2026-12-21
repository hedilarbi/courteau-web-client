"use client";
import React, { useState } from "react";
import { FaGift, FaTimes } from "react-icons/fa";
import {
  formatOfferShortLabel,
  getOfferSourceType,
} from "@/domain/gamification/gamificationRewardPolicy";
import { filterSelectableDiscountOffers } from "@/domain/gamification/offerSwitcherPolicy";

const SOURCE_LABELS = {
  wheel: "Cadeau Roue",
  raffle: "Cadeau Tirage",
  personalized: "Offre personnalisée",
};

const formatOfferLabel = (offer) =>
  offer?.notificationTitle || formatOfferShortLabel(offer);

const StandardOptionButton = ({ option, isSelected, onClick }) => (
  <button
    type="button"
    data-testid="offer-choice-standard"
    onClick={onClick}
    className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
      isSelected
        ? "border-[#F7A600] bg-[#1A1714] text-white"
        : "border-slate-200 bg-white text-slate-900 hover:border-amber-400"
    }`}
  >
    <div className="flex items-center justify-between gap-2">
      <span
        className={`text-[10px] font-black uppercase tracking-wider ${
          isSelected ? "text-[#F7A600]" : "text-amber-700"
        }`}
      >
        {option.badge}
      </span>
      <span
        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
          isSelected
            ? "bg-emerald-500/20 text-emerald-300"
            : "bg-slate-900 text-[#F7A600]"
        }`}
      >
        {isSelected ? "Actif ✓" : "Activer"}
      </span>
    </div>
    <p className="mt-1 text-sm font-bold">{option.title}</p>
    {option.subtitle && (
      <p
        className={`mt-0.5 text-[11px] ${isSelected ? "text-gray-300" : "text-slate-500"}`}
      >
        {option.subtitle}
      </p>
    )}
  </button>
);

const OfferOptionButton = ({ offer, isSelected, onPick }) => {
  const sourceType = getOfferSourceType(offer);
  const expDate = offer.validUntil
    ? new Date(offer.validUntil).toLocaleDateString("fr-CA")
    : "";

  return (
    <button
      type="button"
      data-testid={`offer-choice-${offer._id}`}
      onClick={() => onPick(offer)}
      className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
        isSelected
          ? "border-[#F7A600] bg-[#1A1714] text-white"
          : "border-slate-200 bg-white text-slate-900 hover:border-amber-400"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[10px] font-black uppercase tracking-wider ${
            isSelected ? "text-[#F7A600]" : "text-amber-700"
          }`}
        >
          {SOURCE_LABELS[sourceType] || SOURCE_LABELS.personalized}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
            isSelected
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-slate-900 text-[#F7A600]"
          }`}
        >
          {isSelected ? "Actif ✓" : "Activer"}
        </span>
      </div>
      <p className="mt-1 text-sm font-bold">{formatOfferLabel(offer)}</p>
      {expDate && (
        <p
          className={`mt-0.5 text-[11px] ${isSelected ? "text-gray-300" : "text-slate-500"}`}
        >
          Valable jusqu&apos;au {expDate}
        </p>
      )}
    </button>
  );
};

const OfferChoiceModal = ({
  open,
  offers,
  activeOffer,
  manuallyDisabled,
  standardDiscountOption,
  isStandardSelected,
  onSelectStandard,
  onPick,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="checkout-offer-switcher-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E5DDCF] bg-[#FFFDF9] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-base font-extrabold text-slate-900">
              Choisir votre avantage pour cette commande
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Un seul rabais applicable par commande (non cumulable avec un code
              promo).
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer la fenêtre des avantages"
            data-testid="checkout-offer-switcher-close"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#FFF5DB] text-slate-800 hover:bg-amber-200"
          >
            <FaTimes size={13} />
          </button>
        </div>

        <div className="mt-4 max-h-[60vh] space-y-2.5 overflow-y-auto pr-1">
          {standardDiscountOption && onSelectStandard && (
            <StandardOptionButton
              option={standardDiscountOption}
              isSelected={Boolean(isStandardSelected)}
              onClick={onSelectStandard}
            />
          )}
          {offers.map((offer) => (
            <OfferOptionButton
              key={offer._id}
              offer={offer}
              isSelected={
                !manuallyDisabled &&
                !isStandardSelected &&
                String(activeOffer?._id) === String(offer._id)
              }
              onPick={onPick}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full cursor-pointer rounded-xl bg-[#1A1714] py-2.5 text-sm font-bold text-[#F7A600] hover:brightness-110"
        >
          Fermer
        </button>
      </div>
    </div>
  );
};

const CheckoutOfferChoicePanel = ({
  offers = [],
  activeOffer = null,
  manuallyDisabled = false,
  standardDiscountOption = null,
  isStandardSelected = false,
  onSelectStandard = null,
  onSelectOffer,
}) => {
  const [open, setOpen] = useState(false);
  const selectableOffers = filterSelectableDiscountOffers(offers);
  const totalCount =
    selectableOffers.length +
    (standardDiscountOption && onSelectStandard ? 1 : 0);
  if (totalCount <= 1) return null;

  const activeLabel =
    isStandardSelected && standardDiscountOption
      ? standardDiscountOption.title
      : !manuallyDisabled && activeOffer
        ? formatOfferLabel(activeOffer)
        : "";

  return (
    <>
      <button
        type="button"
        data-testid="checkout-offer-switcher"
        onClick={() => setOpen(true)}
        className="mb-3 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#F5DEB0] bg-[#FFF8EA] px-3.5 py-2.5 text-left transition hover:border-[#F7A600]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F7A600] text-[#1A1714]">
            <FaGift size={14} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900">
              Mes rabais disponibles ({totalCount})
            </p>
            <p className="truncate text-[11px] text-slate-600">
              {activeLabel
                ? `Actif : ${activeLabel}`
                : "Choisir un avantage à activer"}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#1A1714] px-3 py-1 text-[11px] font-bold text-[#F7A600]">
          Choisir
        </span>
      </button>

      <OfferChoiceModal
        open={open}
        offers={selectableOffers}
        activeOffer={activeOffer}
        manuallyDisabled={manuallyDisabled}
        standardDiscountOption={standardDiscountOption}
        isStandardSelected={isStandardSelected}
        onSelectStandard={
          onSelectStandard
            ? () => {
                onSelectStandard();
                setOpen(false);
              }
            : null
        }
        onClose={() => setOpen(false)}
        onPick={(chosenOffer) => {
          onSelectOffer(chosenOffer);
          setOpen(false);
        }}
      />
    </>
  );
};

export default CheckoutOfferChoicePanel;
