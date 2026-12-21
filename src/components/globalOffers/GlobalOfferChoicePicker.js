"use client";
import React from "react";
import { FaCheck } from "react-icons/fa6";

const matchesChoice = (giftLine, choice) => {
  if (!giftLine || !choice) return false;
  const lineId = String(giftLine.id || giftLine.item || "").trim();
  const lineSize = String(giftLine.size || "")
    .trim()
    .toLowerCase();
  return (
    choice.itemId === lineId &&
    (!choice.size || choice.size.toLowerCase() === lineSize)
  );
};

const ChoiceOptionRow = ({ choice, isSelected, onPick }) => (
  <button
    type="button"
    data-testid="global-offer-choice-option"
    aria-pressed={isSelected}
    onClick={() => onPick(choice)}
    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
      isSelected
        ? "border-emerald-500 bg-white ring-1 ring-emerald-500"
        : "border-emerald-200 bg-white/90 hover:border-emerald-400"
    }`}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      {choice.image && (
        <img
          src={choice.image}
          alt={choice.name}
          className="h-9 w-9 shrink-0 rounded-lg object-cover border border-slate-200"
        />
      )}
      <div className="min-w-0">
        <p className="truncate font-bold text-slate-900">
          {choice.name}
          {choice.size ? ` (${choice.size})` : ""}
        </p>
        <p className="text-[11px] text-emerald-700 font-semibold">
          Offert (valeur {choice.basePrice.toFixed(2)} $)
        </p>
      </div>
    </div>
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-bold ${
        isSelected ? "bg-emerald-700 text-white" : "bg-slate-900 text-amber-300"
      }`}
    >
      {isSelected ? (
        <>
          <FaCheck size={10} /> Sélectionné
        </>
      ) : (
        "Choisir"
      )}
    </span>
  </button>
);

const GlobalOfferChoicePicker = ({
  choices,
  existingGift,
  onSelectChoice,
  onRemove,
}) => {
  if (choices.length <= 1) {
    const single = choices[0];
    if (existingGift) {
      return (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs">
          <span className="font-semibold text-emerald-800">
            ✓ {existingGift.name} ajouté gratuitement au panier
          </span>
          <button
            type="button"
            onClick={onRemove}
            className="font-semibold text-red-400 hover:underline cursor-pointer"
          >
            Retirer
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => onSelectChoice(single)}
        className="mt-3 w-full rounded-xl bg-[#F7A600] py-2 text-xs font-bold text-[#111827] hover:brightness-95 cursor-pointer"
      >
        Ajouter mon article offert ({single?.name || "Cadeau"})
      </button>
    );
  }

  return (
    <div className="mt-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-emerald-300">
          Choisissez 1 article offert ({choices.length} choix) :
        </span>
        {existingGift && (
          <button
            type="button"
            onClick={onRemove}
            className="font-semibold text-red-400 hover:underline cursor-pointer"
          >
            Retirer
          </button>
        )}
      </div>
      <div
        data-testid="global-offer-choice-list"
        className="grid grid-cols-1 gap-2"
      >
        {choices.map((choice) => (
          <ChoiceOptionRow
            key={choice.key}
            choice={choice}
            isSelected={matchesChoice(existingGift, choice)}
            onPick={onSelectChoice}
          />
        ))}
      </div>
    </div>
  );
};

export default GlobalOfferChoicePicker;
