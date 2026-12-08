"use client";

import React, { useEffect, useState } from "react";
import { MdMap, MdRefresh } from "react-icons/md";
import { translate } from "@/domain/i18n/messages";
import {
  buildClientTrackingDisplay,
  isActiveCustomerOrderStatus,
  resolveOrderTrackingStepIndex,
} from "@/domain/order/liveOrderTracking";
import useOrderLiveTracking from "@/hooks/useOrderLiveTracking";
import OrderLiveTrackingMapModal from "./OrderLiveTrackingMapModal";

function formatClockTime(dateInput) {
  if (!dateInput) return "";
  const dt =
    dateInput instanceof Date ? dateInput : new Date(String(dateInput));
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

export default function OrderLiveTrackingCard({ order }) {
  const [mapVisible, setMapVisible] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isActive =
    Boolean(order?._id) &&
    isActiveCustomerOrderStatus(order?.status, order?.type);

  const { tracking, isLoading, error, lastUpdatedAt, refresh } =
    useOrderLiveTracking({
      orderId: order?._id,
      isActive,
    });

  useEffect(() => {
    if (!isActive) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isActive]);

  useEffect(() => {
    if (tracking) setNowMs(Date.now());
  }, [tracking]);

  if (!order?._id || !isActive) return null;

  const display = buildClientTrackingDisplay({
    tracking,
    order,
    nowMs,
    locale: "fr",
  });
  const stepIndex = resolveOrderTrackingStepIndex(
    tracking?.status || order?.status,
    tracking?.confirmed ?? order?.confirmed,
    tracking?.uberStatus || order?.uber_status,
  );
  const isDelivery = order?.type === "delivery";
  const showLiveDeliveryDetails = isDelivery && stepIndex === 2;
  const steps = [
    translate("orderTracking.stepConfirmed"),
    translate("orderTracking.stepPreparing"),
    isDelivery
      ? translate("orderTracking.stepInDelivery")
      : translate("orderTracking.pillStatusReady"),
    translate("orderTracking.stepDone"),
  ];

  const hasMapPoints = Boolean(
    display.courierLocation ||
      display.dropoffLocation ||
      display.pickupLocation,
  );
  const distanceText = display.remainingDistanceLabel
    ? display.remainingDistanceLabel.startsWith("<")
      ? display.remainingDistanceLabel
      : `~${display.remainingDistanceLabel}`
    : translate("orderTracking.positionUnavailable");
  const timeText =
    display.isImminent || display.remainingMinutes === 0
      ? translate("orderTracking.imminentEta")
      : display.remainingMinutes !== null
        ? translate("orderTracking.minutesRemaining", "fr", {
            minutes: display.remainingMinutes,
          })
        : translate("orderTracking.etaUnavailable");
  const updatedClock = formatClockTime(lastUpdatedAt);
  const updatedLabel = updatedClock
    ? translate("orderTracking.updatedAt", "fr", { time: updatedClock })
    : "";

  return (
    <section
      aria-label={translate("orderTracking.cardTitle")}
      data-testid="order-live-tracking-card"
      className="rounded-xl border border-gray-100 bg-white p-5 shadow-lg space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-extrabold text-gray-900">
          {translate("orderTracking.cardTitle")}
        </h3>
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          aria-label={translate("orderTracking.refreshButton")}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-bold text-gray-900 transition hover:bg-gray-200 disabled:opacity-60"
        >
          <MdRefresh
            aria-hidden="true"
            className={`text-sm ${isLoading ? "animate-spin" : ""}`}
          />
          <span>
            {isLoading
              ? translate("orderTracking.refreshingButton")
              : translate("orderTracking.refreshButton")}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {steps.map((label, idx) => {
          const active = idx <= stepIndex;
          return (
            <div key={label} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  active ? "bg-[#F7A600]" : "bg-gray-200"
                }`}
              />
              <p
                className={`truncate text-xs ${
                  active ? "font-bold text-gray-900" : "text-gray-400"
                }`}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>

      {showLiveDeliveryDetails ? (
        <div className="space-y-3">
          <p className="text-sm font-bold text-gray-700">
            {display.courier?.name
              ? `${display.courier.name}${display.courier.vehicleLabel ? ` · ${display.courier.vehicleLabel}` : ""}`
              : translate("orderTracking.courierWaiting")}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                {translate("orderTracking.distanceLabel")} (
                {display.targetType === "restaurant"
                  ? translate("orderTracking.toRestaurant")
                  : translate("orderTracking.toDestination")}
                )
              </p>
              <p className="mt-1 text-base font-extrabold text-gray-900">
                {distanceText}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                {translate("orderTracking.timeLabel")}
              </p>
              <p className="mt-1 text-base font-extrabold text-gray-900">
                {timeText}
              </p>
            </div>
          </div>

          {hasMapPoints && (
            <button
              type="button"
              data-testid="view-tracking-map-button"
              onClick={() => setMapVisible(true)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F7A600] px-4 py-2.5 text-sm font-extrabold text-gray-900 transition hover:brightness-95"
            >
              <MdMap aria-hidden="true" className="text-lg" />
              <span>{translate("orderTracking.viewMapButton")}</span>
            </button>
          )}
        </div>
      ) : !isDelivery && order?.pickupReadyAt ? (
        <p className="text-sm font-bold text-emerald-700">
          {translate("orderTracking.pickupReadyAt", "fr", {
            time: formatClockTime(order.pickupReadyAt),
          })}
        </p>
      ) : null}

      {error && (
        <p className="text-xs font-medium text-red-700">
          {translate("orderTracking.fetchError")}
        </p>
      )}
      {updatedLabel && (
        <p className="text-[11px] text-gray-400">{updatedLabel}</p>
      )}

      <OrderLiveTrackingMapModal
        visible={mapVisible && showLiveDeliveryDetails}
        onClose={() => setMapVisible(false)}
        display={display}
        isLoading={isLoading}
        onRefresh={refresh}
        updatedLabel={updatedLabel}
      />
    </section>
  );
}
