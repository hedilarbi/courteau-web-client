"use client";
import React, { useState } from "react";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";

const WebCartOffersTray = ({
  itemCount = 0,
  forceExpanded = false,
  children,
}) => {
  const [expanded, setExpanded] = useState(false);
  const canCollapse = itemCount >= 2 && !forceExpanded;
  const isCollapsed = canCollapse && !expanded;

  return (
    <div className="mb-4" data-testid="web-cart-offers-tray">
      <div
        className={`relative ${isCollapsed ? "max-h-[195px] overflow-hidden" : ""}`}
      >
        {children}
        {isCollapsed && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#fffdf9] to-transparent" />
        )}
      </div>

      {canCollapse && (
        <button
          type="button"
          data-testid="web-cart-offers-tray-toggle"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e5ddcf] bg-[#FFF8EA] py-1.5 text-xs font-bold text-[#1A1714] transition hover:border-[#F7A600]"
        >
          <span>{expanded ? "Réduire" : "Voir tous mes avantages"}</span>
          {expanded ? <FaChevronUp size={11} /> : <FaChevronDown size={11} />}
        </button>
      )}
    </div>
  );
};

export default WebCartOffersTray;
