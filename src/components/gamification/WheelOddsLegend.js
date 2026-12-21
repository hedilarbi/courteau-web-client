"use client";
import React, { useState } from "react";
import { FaGift } from "react-icons/fa";
import { MdClose } from "react-icons/md";
import {
  computeWheelSliceArcs,
  getWheelDisplayColor,
} from "@/domain/gamification/gamificationClientPolicy";

const WheelOddsLegend = ({ slices }) => {
  const [open, setOpen] = useState(false);
  const arcs = computeWheelSliceArcs(slices);
  if (arcs.length === 0) return null;

  return (
    <div className="mb-3">
      <button
        type="button"
        data-testid="wheel-prizes-table-btn"
        onClick={() => setOpen(true)}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ECE5D9] bg-[#FFFDF9] px-3 py-2 text-xs font-bold text-slate-800 transition hover:border-pr hover:bg-amber-50"
      >
        <FaGift className="text-amber-600" size={13} />
        Voir le tableau des cadeaux ({arcs.length})
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wheel-prizes-modal-title"
            data-testid="wheel-prizes-modal"
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl font-inter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3
                  id="wheel-prizes-modal-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  Tableau des cadeaux
                </h3>
                <p className="text-xs text-slate-500">
                  Lots disponibles sur cette roue de la fortune
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <MdClose size={20} />
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-5">
              {arcs.map((arc) => {
                const dotColor = getWheelDisplayColor(arc.slice, arc.index);
                return (
                  <div
                    key={arc.slice._id || `web-prize-${arc.index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE8DC] bg-[#FFFDF9] px-3.5 py-2.5 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className="truncate font-bold text-slate-900">
                        {arc.slice.label}
                      </span>
                    </span>
                    {arc.isExhausted && (
                      <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        Épuisé
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-200 px-5 py-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full cursor-pointer rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WheelOddsLegend;
