"use client";
import React from "react";
import { FaGift } from "react-icons/fa";
import { MdClose } from "react-icons/md";
import { translate } from "@/domain/i18n/messages";
import {
  formatOfferShortLabel,
  stripRewardLabelSuffix,
  stripTaxMention,
} from "@/domain/gamification/gamificationRewardPolicy";
import {
  BENEFIT_CHOICE_KINDS,
  BENEFIT_TYPES,
  choiceRemovesFirstOrderDiscount,
} from "@/domain/cart/orderBenefitChoicePolicy";

const SOURCE_KEYS = {
  [BENEFIT_CHOICE_KINDS.PERSONALIZED]: "cart.benefitChoice.sourcePersonalized",
  [BENEFIT_CHOICE_KINDS.WHEEL]: "cart.benefitChoice.sourceWheel",
  [BENEFIT_CHOICE_KINDS.RAFFLE]: "cart.benefitChoice.sourceRaffle",
  [BENEFIT_CHOICE_KINDS.GLOBAL]: "cart.benefitChoice.sourceGlobal",
  [BENEFIT_CHOICE_KINDS.FIRST_ORDER]: "cart.benefitChoice.sourceFirstOrder",
  [BENEFIT_CHOICE_KINDS.NONE]: "cart.benefitChoice.sourceNone",
};

const TYPE_KEYS = {
  [BENEFIT_TYPES.GIFT]: "cart.benefitChoice.typeGift",
  [BENEFIT_TYPES.DISCOUNT]: "cart.benefitChoice.typeDiscount",
  [BENEFIT_TYPES.PERK]: "cart.benefitChoice.typePerk",
};

/** Libellé lisible d'un avantage au choix. */
export const formatBenefitChoiceLabel = (choice) => {
  if (choice.kind === BENEFIT_CHOICE_KINDS.FIRST_ORDER)
    return translate("cart.benefitChoice.firstOrderLabel");
  if (choice.kind === BENEFIT_CHOICE_KINDS.NONE)
    return translate("cart.benefitChoice.noneLabel");
  if (choice.globalOffer) {
    return (
      stripRewardLabelSuffix(stripTaxMention(choice.globalOffer.name)) ||
      translate("cart.benefitChoice.globalFallbackLabel")
    );
  }
  return (
    stripTaxMention(choice.offer?.notificationTitle) ||
    formatOfferShortLabel(choice.offer) ||
    translate("cart.benefitChoice.offerFallbackLabel")
  );
};

const resolveHint = ({
  choice,
  firstOrderEligible,
  clubActive,
  clubPercent,
}) => {
  if (choiceRemovesFirstOrderDiscount(choice, firstOrderEligible)) {
    return translate("cart.benefitChoice.losesFirstOrderHint");
  }
  const keepsClub = clubActive && choice.benefitType !== BENEFIT_TYPES.DISCOUNT;
  return keepsClub
    ? translate("cart.benefitChoice.keepsClubHint", "fr", {
        percent: clubPercent,
      })
    : "";
};

const resolveSourceLabel = (choice) => {
  const source = translate(SOURCE_KEYS[choice.kind]);
  const typeKey = TYPE_KEYS[choice.benefitType];
  return typeKey
    ? translate("cart.benefitChoice.sourceWithType", "fr", {
        source,
        type: translate(typeKey),
      })
    : source;
};

const BenefitChoiceRow = ({ choice, isSelected, hint, onSelect }) => {
  const isLocked = choice.unlocked === false;
  const progress = choice.progress;
  const rowClass = isSelected
    ? "cursor-pointer border-[#F7A600] bg-[#1A1714] text-white"
    : isLocked
      ? "cursor-not-allowed border-dashed border-[#d6cdc0] bg-[#faf7f2] text-[#4b5563] opacity-90"
      : "cursor-pointer border-[#e5ddcf] bg-white text-[#1a1714]";
  return (
    <label
      data-testid={`benefit-choice-${choice.key}`}
      aria-disabled={isLocked}
      className={`block rounded-xl border-2 p-3 transition focus-within:ring-2 focus-within:ring-[#F7A600] ${rowClass}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <input
            type="radio"
            name="cart-benefit-choice"
            checked={isSelected}
            disabled={isLocked}
            onChange={() => {
              if (!isLocked) onSelect(choice);
            }}
            className="accent-[#F7A600]"
          />
          <span
            className={`text-[11px] font-bold uppercase ${isSelected ? "text-[#F7A600]" : "text-[#9c9184]"}`}
          >
            {resolveSourceLabel(choice)}
          </span>
        </span>
        <span className="text-xs font-bold">
          {isSelected
            ? translate("cart.benefitChoice.selectedBadge")
            : isLocked
              ? translate("cart.benefitChoice.lockedBadge")
              : translate("cart.benefitChoice.selectCta")}
        </span>
      </span>
      <span className="mt-1 block text-sm font-semibold">
        {formatBenefitChoiceLabel(choice)}
      </span>
      {isLocked && progress ? (
        <span className="mt-1 block text-xs text-[#6B7280]">
          {translate("cart.benefitChoice.lockedRemaining", "fr", {
            amount: Number(progress.remaining || 0).toFixed(2),
            current: Number(progress.current || 0).toFixed(2),
            threshold: Number(progress.threshold || 0).toFixed(2),
          })}
          <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-[#e5ddcf]">
            <span
              className="block h-full rounded-full bg-[#F7A600]"
              style={{ width: `${Math.min(100, Math.max(0, Number(progress.percent) || 0))}%` }}
            />
          </span>
        </span>
      ) : null}
      {!isLocked && hint ? (
        <span
          className={`mt-1 block text-xs ${isSelected ? "text-gray-300" : "text-[#6B7280]"}`}
        >
          {hint}
        </span>
      ) : null}
    </label>
  );
};

const BenefitChoiceDialog = ({
  choices,
  current,
  newChoice,
  hintFor,
  onClose,
  onSelect,
}) => (
  <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-benefit-dialog-title"
      data-testid="cart-benefit-chooser-modal"
      className="flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl bg-white p-5 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            id="cart-benefit-dialog-title"
            className="font-bebas-neue text-2xl text-[#1a1714]"
          >
            {translate("cart.benefitChoice.modalTitle")}
          </p>
          <p className="text-xs text-[#6B7280]">
            {translate("cart.benefitChoice.modalSubtitle")}
          </p>
        </div>
        <button
          type="button"
          data-testid="cart-benefit-chooser-close"
          aria-label={translate("cart.benefitChoice.closeLabel")}
          onClick={onClose}
          className="cursor-pointer rounded-full p-1 text-black hover:bg-[#fdf0d6]"
        >
          <MdClose size={22} />
        </button>
      </div>
      {newChoice ? (
        <p
          data-testid="cart-benefit-new-choice"
          className="mt-3 rounded-lg bg-[#fdf0d6] p-2 text-xs font-bold text-[#1a1714]"
        >
          {translate("cart.benefitChoice.newChoiceBanner", "fr", {
            label: formatBenefitChoiceLabel(newChoice),
          })}
        </p>
      ) : null}
      <fieldset className="mt-3 space-y-2 overflow-y-auto">
        <legend className="sr-only">
          {translate("cart.benefitChoice.modalTitle")}
        </legend>
        {choices.map((choice) => (
          <BenefitChoiceRow
            key={choice.key}
            choice={choice}
            isSelected={choice.key === current.key}
            hint={hintFor(choice)}
            onSelect={onSelect}
          />
        ))}
      </fieldset>
      <p className="mt-3 text-xs text-[#6B7280]">
        {translate("cart.benefitChoice.modalAlwaysIncluded")}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-3 w-full cursor-pointer rounded-lg bg-[#F7A600] py-2.5 text-sm font-bold text-[#1a1714]"
      >
        {translate("cart.benefitChoice.close")}
      </button>
    </div>
  </div>
);

/**
 * Choix de l'unique avantage de la commande, dans le panier (ADR 0016 du serveur).
 */
export default function WebCartBenefitChooser({
  benefitChoice,
  clubActive,
  clubPercent,
  modalBlocked = false,
}) {
  const { choices, current, newChoice, modalVisible, firstOrderEligible } =
    benefitChoice;
  if (!Array.isArray(choices) || choices.length <= 1) return null;
  const currentLabel = formatBenefitChoiceLabel(current);
  const hintFor = (choice) =>
    resolveHint({ choice, firstOrderEligible, clubActive, clubPercent });

  return (
    <>
      <button
        type="button"
        data-testid="cart-benefit-chooser-btn"
        aria-label={translate("cart.benefitChoice.triggerLabel", "fr", {
          label: currentLabel,
        })}
        onClick={benefitChoice.openModal}
        className="mb-3 flex w-full cursor-pointer items-center gap-3 rounded-2xl border-2 border-[#F7A600] bg-white p-3 text-left hover:bg-[#fdf0d6]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7A600] text-[#1a1714]">
          <FaGift size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-bold uppercase text-[#9c9184]">
            {translate("cart.benefitChoice.triggerTitle")}
          </span>
          <span className="block truncate text-sm font-bold text-[#1a1714]">
            {currentLabel}
          </span>
          <span className="block text-[11px] text-[#6B7280]">
            {translate("cart.benefitChoice.triggerCount", "fr", {
              count: choices.length,
            })}
          </span>
        </span>
        <span className="rounded-full bg-[#1a1714] px-3 py-1 text-xs font-bold text-white">
          {translate("cart.benefitChoice.triggerCta")}
        </span>
      </button>
      {modalVisible && !modalBlocked ? (
        <BenefitChoiceDialog
          choices={choices}
          current={current}
          newChoice={newChoice}
          hintFor={hintFor}
          onClose={benefitChoice.closeModal}
          onSelect={benefitChoice.selectChoice}
        />
      ) : null}
    </>
  );
}
