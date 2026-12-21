"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  isCapExemptModal,
  resolveNextStartupModal,
} from "@/domain/home/homeModalPriorityPolicy";

const HomeModalsQueueContext = createContext({
  activeModalType: null,
  registerCandidate: () => {},
  markDismissed: () => {},
});

export function HomeModalsQueueProvider({ children }) {
  const [eligibleMap, setEligibleMap] = useState({});
  const [dismissedList, setDismissedList] = useState([]);
  const [shownCount, setShownCount] = useState(0);

  const registerCandidate = useCallback((type, isEligible) => {
    setEligibleMap((prev) => {
      const nextValue = Boolean(isEligible);
      if (prev[type] === nextValue) return prev;
      return { ...prev, [type]: nextValue };
    });
  }, []);

  const markDismissed = useCallback((type) => {
    setDismissedList((prev) => {
      if (prev.includes(type)) return prev;
      if (!isCapExemptModal(type)) {
        setShownCount((count) => count + 1);
      }
      return [...prev, type];
    });
  }, []);

  const activeModalType = useMemo(() => {
    const eligibleTypes = Object.keys(eligibleMap).filter(
      (key) => eligibleMap[key],
    );
    return resolveNextStartupModal({
      eligibleTypes,
      dismissedTypes: dismissedList,
      shownCount,
    });
  }, [dismissedList, eligibleMap, shownCount]);

  const value = useMemo(
    () => ({ activeModalType, registerCandidate, markDismissed }),
    [activeModalType, markDismissed, registerCandidate],
  );

  return (
    <HomeModalsQueueContext.Provider value={value}>
      {children}
    </HomeModalsQueueContext.Provider>
  );
}

export function useHomeModalsQueue() {
  return useContext(HomeModalsQueueContext);
}
