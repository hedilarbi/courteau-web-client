"use client";
import React from "react";
import { FaExclamationTriangle, FaTimes } from "react-icons/fa";

const LostGiftAlertBox = ({ alert, onDismiss }) => {
  if (!alert) return null;
  return (
    <div
      role="alert"
      data-testid="global-offer-lost-alert"
      className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-amber-400/70 bg-amber-950/80 px-3.5 py-2.5 text-amber-100"
    >
      <div className="flex items-start gap-2.5">
        <FaExclamationTriangle
          className="mt-0.5 shrink-0 text-amber-400"
          size={14}
        />
        <div>
          <p className="text-xs font-extrabold text-amber-300">
            Article offert retiré du panier
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-amber-100">
            Votre sous-total après rabais est passé sous le seuil requis
            {alert.minSubtotal > 0
              ? ` (${alert.minSubtotal.toFixed(2)}$)`
              : ""}{" "}
            pour conserver « {alert.itemName} ».
          </p>
        </div>
      </div>
      <button
        type="button"
        aria-label="Fermer l'alerte"
        data-testid="global-offer-lost-alert-close"
        onClick={onDismiss}
        className="shrink-0 cursor-pointer rounded-full p-1 text-amber-300 hover:bg-amber-900"
      >
        <FaTimes size={11} />
      </button>
    </div>
  );
};

export default LostGiftAlertBox;
