"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { MdClose, MdMyLocation, MdRefresh } from "react-icons/md";
import { translate } from "@/domain/i18n/messages";
import { loadGoogleMapsApi } from "@/utils/googleMapsLoader";
import {
  FALLBACK_TRACKING_CENTER,
  fitTrackingMapBounds,
  renderTrackingOverlays,
  toLatLngLiteral,
} from "@/utils/orderTrackingMapHelpers";

function formatDistanceText(display) {
  if (!display.remainingDistanceLabel) {
    return translate("orderTracking.positionUnavailable");
  }
  return display.remainingDistanceLabel.startsWith("<")
    ? display.remainingDistanceLabel
    : `~${display.remainingDistanceLabel}`;
}

function formatTimeText(display) {
  if (display.isImminent || display.remainingMinutes === 0) {
    return translate("orderTracking.imminentEta");
  }
  if (display.remainingMinutes !== null) {
    return translate("orderTracking.minutesRemaining", "fr", {
      minutes: display.remainingMinutes,
    });
  }
  return translate("orderTracking.etaUnavailable");
}

export default function OrderLiveTrackingMapModal({
  visible,
  onClose,
  display,
  isLoading,
  onRefresh,
  updatedLabel,
}) {
  const mapNodeRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const overlaysRef = useRef([]);
  const [mapState, setMapState] = useState("idle");

  const courierLat = display.courierLocation?.latitude ?? null;
  const courierLng = display.courierLocation?.longitude ?? null;
  const pickupLat = display.pickupLocation?.latitude ?? null;
  const pickupLng = display.pickupLocation?.longitude ?? null;
  const dropoffLat = display.dropoffLocation?.latitude ?? null;
  const dropoffLng = display.dropoffLocation?.longitude ?? null;
  const targetType = display.targetType;
  const courierName = display.courier?.name || "";

  const mapDisplay = useMemo(
    () => ({
      targetType,
      courier: courierName ? { name: courierName } : null,
      courierLocation:
        courierLat !== null && courierLng !== null
          ? { latitude: courierLat, longitude: courierLng }
          : null,
      pickupLocation:
        pickupLat !== null && pickupLng !== null
          ? { latitude: pickupLat, longitude: pickupLng }
          : null,
      dropoffLocation:
        dropoffLat !== null && dropoffLng !== null
          ? { latitude: dropoffLat, longitude: dropoffLng }
          : null,
    }),
    [
      courierLat,
      courierLng,
      pickupLat,
      pickupLng,
      dropoffLat,
      dropoffLng,
      targetType,
      courierName,
    ],
  );

  const handleCenter = () => {
    if (typeof window !== "undefined" && window.google?.maps) {
      fitTrackingMapBounds(window.google, mapInstanceRef.current, mapDisplay);
    }
  };

  useEffect(() => {
    if (!visible) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, onClose]);

  useEffect(() => {
    if (!visible) {
      overlaysRef.current.forEach((item) => item?.setMap?.(null));
      overlaysRef.current = [];
      mapInstanceRef.current = null;
      setMapState("idle");
      return undefined;
    }

    let cancelled = false;
    setMapState("loading");

    loadGoogleMapsApi()
      .then((google) => {
        if (cancelled || !mapNodeRef.current) return;
        if (!mapInstanceRef.current) {
          const initialPoint =
            toLatLngLiteral(mapDisplay.courierLocation) ||
            toLatLngLiteral(mapDisplay.dropoffLocation) ||
            toLatLngLiteral(mapDisplay.pickupLocation) ||
            FALLBACK_TRACKING_CENTER;
          mapInstanceRef.current = new google.maps.Map(mapNodeRef.current, {
            center: initialPoint,
            zoom: 13,
            disableDefaultUI: true,
            zoomControl: true,
          });
        }

        overlaysRef.current.forEach((item) => item?.setMap?.(null));
        overlaysRef.current = renderTrackingOverlays({
          google,
          map: mapInstanceRef.current,
          display: mapDisplay,
          isCancelled: () => cancelled,
        });
        fitTrackingMapBounds(google, mapInstanceRef.current, mapDisplay);
        setMapState("ready");
      })
      .catch(() => {
        if (!cancelled) setMapState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [visible, mapDisplay]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={translate("orderTracking.mapTitle")}
      data-testid="order-live-tracking-map-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 md:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="relative flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="relative flex-1 bg-slate-100">
          <div ref={mapNodeRef} className="h-full w-full" />

          {mapState === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100/90 text-sm font-semibold text-slate-700">
              {translate("orderTracking.mapLoading")}
            </div>
          )}

          {mapState === "error" && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100 px-6 text-center text-sm font-semibold text-slate-700">
              {translate("orderTracking.mapUnavailable")}
            </div>
          )}

          <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label={translate("orderTracking.closeButton")}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-gray-900 shadow-md transition hover:bg-gray-50"
            >
              <MdClose aria-hidden="true" className="text-lg" />
              <span>{translate("orderTracking.closeButton")}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCenter}
                aria-label={translate("orderTracking.centerButton")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-bold text-gray-900 shadow-md transition hover:bg-gray-50"
              >
                <MdMyLocation aria-hidden="true" className="text-base" />
                <span>{translate("orderTracking.centerButton")}</span>
              </button>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                aria-label={translate("orderTracking.refreshButton")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-bold text-gray-900 shadow-md transition hover:bg-gray-50 disabled:opacity-60"
              >
                <MdRefresh
                  aria-hidden="true"
                  className={`text-base ${isLoading ? "animate-spin" : ""}`}
                />
                <span>
                  {isLoading
                    ? translate("orderTracking.refreshingButton")
                    : translate("orderTracking.refreshButton")}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 bg-white p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-gray-900">
              {translate("orderTracking.mapTitle")}
            </h3>
            {updatedLabel && (
              <span className="text-xs text-gray-500">{updatedLabel}</span>
            )}
          </div>
          {display.courier?.name && (
            <p className="mt-1 text-sm font-semibold text-gray-700">
              {display.courier.name}
              {display.courier.vehicleLabel
                ? ` · ${display.courier.vehicleLabel}`
                : ""}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                {translate("orderTracking.distanceLabel")}
              </p>
              <p className="mt-1 text-base font-extrabold text-gray-900">
                {formatDistanceText(display)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">
                {translate("orderTracking.timeLabel")}
              </p>
              <p className="mt-1 text-base font-extrabold text-gray-900">
                {formatTimeText(display)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
