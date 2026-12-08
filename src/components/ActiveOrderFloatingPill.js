"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MdChevronRight,
  MdDeliveryDining,
  MdShoppingBag,
} from "react-icons/md";
import { useUser } from "@/context/UserContext";
import { translate } from "@/domain/i18n/messages";
import {
  computeRemainingMinutes,
  shouldHideWebFloatingOrderPill,
} from "@/domain/order/liveOrderTracking";
import useActiveOrders from "@/hooks/useActiveOrders";

function formatPickupClock(dateInput) {
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return "";
  try {
    return dt.toLocaleTimeString("fr-CA", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function resolveStatusSummary(order) {
  const status = String(order?.status || "")
    .toLowerCase()
    .trim();
  if (status === "en livraison") {
    const mins = computeRemainingMinutes(order?.uber_dropoff_eta);
    const base = translate("orderTracking.pillStatusInDelivery");
    if (mins === null) return base;
    return mins === 0
      ? `${base} · ${translate("orderTracking.imminentEta")}`
      : `${base} · ${translate("orderTracking.minutesRemaining", "fr", { minutes: mins })}`;
  }
  if (status === "prête" || status === "prete") {
    return translate("orderTracking.pillStatusReady");
  }
  if (order?.pickupReadyAt && order?.type !== "delivery") {
    const formatted = formatPickupClock(order.pickupReadyAt);
    if (formatted) {
      return translate("orderTracking.pickupReadyAt", "fr", { time: formatted });
    }
  }
  return order?.confirmed
    ? translate("orderTracking.pillStatusPreparing")
    : translate("orderTracking.pillStatusPending");
}

export default function ActiveOrderFloatingPill() {
  const { user } = useUser();
  const pathname = usePathname();
  const { activeOrders, primaryOrder } = useActiveOrders(Boolean(user?._id));

  if (
    !user?._id ||
    !primaryOrder?._id ||
    shouldHideWebFloatingOrderPill(pathname, primaryOrder._id)
  ) {
    return null;
  }

  const extraCount = Math.max(0, activeOrders.length - 1);
  const titleText = translate("orderTracking.pillOrderPrefix", "fr", {
    code: primaryOrder.code || "—",
  });
  const statusSummary = resolveStatusSummary(primaryOrder);
  const isDelivery = primaryOrder.type === "delivery";

  return (
    <div className="pointer-events-none fixed left-1/2 top-[106px] z-30 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 md:top-[136px]">
      <Link
        href={`/profil/mes-commandes/${primaryOrder._id}`}
        data-testid="active-order-floating-pill"
        aria-label={`${titleText} - ${statusSummary}`}
        className="pointer-events-auto flex min-h-[48px] w-full items-center gap-2.5 rounded-full border-[1.5px] border-[#F7A600] bg-[#111827] px-3.5 py-2 text-white shadow-xl transition hover:brightness-110"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
        {isDelivery ? (
          <MdDeliveryDining
            aria-hidden="true"
            data-testid="active-order-pill-delivery-icon"
            className="shrink-0 text-xl text-[#F7A600]"
          />
        ) : (
          <MdShoppingBag
            aria-hidden="true"
            data-testid="active-order-pill-pickup-icon"
            className="shrink-0 text-lg text-[#F7A600]"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-extrabold text-white">
            {titleText}
          </p>
          <p className="truncate text-[11px] font-medium text-amber-300">
            {statusSummary}
          </p>
        </div>
        {extraCount > 0 && (
          <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white">
            {translate("orderTracking.pillMoreBadge", "fr", { count: extraCount })}
          </span>
        )}
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#F7A600] px-2.5 py-1 text-xs font-extrabold text-[#111827]">
          <span>{translate("orderTracking.pillFollowAction")}</span>
          <MdChevronRight aria-hidden="true" className="text-sm" />
        </span>
      </Link>
    </div>
  );
}
