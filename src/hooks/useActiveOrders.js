"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getActiveOrders } from "@/services/OrderTrackingServices";
import { pickPrimaryActiveOrder } from "@/domain/order/liveOrderTracking";
import { isOrderEligibleForFloatingPill } from "@/domain/order/floatingOrderPillPolicy";

const POLL_INTERVAL_MS = 30000;
const refreshListeners = new Set();

export function notifyActiveOrdersChanged() {
  for (const listener of refreshListeners) {
    listener();
  }
}

export default function useActiveOrders(enabled) {
  const [activeOrders, setActiveOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!enabled) {
      if (mountedRef.current) setActiveOrders([]);
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsLoading(true);
    try {
      const response = await getActiveOrders();
      if (mountedRef.current && response.status) {
        setActiveOrders(response.data);
      }
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setActiveOrders([]);
      return undefined;
    }
    refresh();

    const pollIfVisible = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      refresh();
    };
    const timer = setInterval(pollIfVisible, POLL_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    refreshListeners.add(refresh);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      refreshListeners.delete(refresh);
    };
  }, [enabled, refresh]);

  const visibleOrders = activeOrders.filter((order) =>
    isOrderEligibleForFloatingPill(order),
  );

  return {
    activeOrders: visibleOrders,
    primaryOrder: pickPrimaryActiveOrder(visibleOrders),
    isLoading,
    refresh,
  };
}
