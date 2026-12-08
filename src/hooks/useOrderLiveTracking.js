"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getOrderTracking } from "@/services/OrderTrackingServices";

const POLL_INTERVAL_MS = 15000;

export default function useOrderLiveTracking({ orderId, isActive }) {
  const [tracking, setTracking] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setTracking(null);
    setError("");
    setLastUpdatedAt(null);
  }, [orderId]);

  const refresh = useCallback(async () => {
    if (!orderId || inFlightRef.current) return;
    inFlightRef.current = true;
    setIsLoading(true);
    setError("");

    try {
      const response = await getOrderTracking(orderId);
      if (!mountedRef.current) return;
      if (response.status && response.data) {
        setTracking(response.data);
        setLastUpdatedAt(new Date());
      } else {
        setError(response.message || "tracking_unavailable");
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err?.message || "tracking_unavailable");
      }
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!isActive || !orderId) return undefined;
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

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isActive, orderId, refresh]);

  return {
    tracking,
    isLoading,
    error,
    lastUpdatedAt,
    refresh,
  };
}
