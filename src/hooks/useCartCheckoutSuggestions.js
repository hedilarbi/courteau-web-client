"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  useBasket,
  useSelectCartSuggestionsCompleted,
} from "@/context/BasketContext";
import {
  normalizeCartSuggestionsPayload,
  resolveSelectedSuggestionCategoryId,
} from "@/domain/cart/cartCheckoutSuggestionsPolicy";
import { getCartSuggestions } from "@/services/FoodServices";

const EMPTY_SUGGESTIONS_CONFIG = {
  enabled: false,
  categoryIds: [],
  categories: [],
};

export function useCartCheckoutSuggestions({
  enabled = true,
  restaurantId = null,
} = {}) {
  const { markCartSuggestionsCompleted } = useBasket();
  const suggestionsCompleted = useSelectCartSuggestionsCompleted();

  const [suggestionsConfig, setSuggestionsConfig] = useState(
    EMPTY_SUGGESTIONS_CONFIG,
  );
  const [suggestionsModalVisible, setSuggestionsModalVisible] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const loadedRestaurantKeyRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const restaurantKey = restaurantId ? String(restaurantId) : "__default__";
    if (loadedRestaurantKeyRef.current === restaurantKey) return;

    let active = true;
    getCartSuggestions(restaurantId)
      .then((response) => {
        if (!active || !response?.status) return;
        const normalized = normalizeCartSuggestionsPayload(response.data);
        loadedRestaurantKeyRef.current = restaurantKey;
        setSuggestionsConfig(normalized);
        setActiveCategoryId((previous) =>
          resolveSelectedSuggestionCategoryId(normalized.categories, previous),
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [enabled, restaurantId]);

  const resolvedActiveCategoryId = resolveSelectedSuggestionCategoryId(
    suggestionsConfig.categories,
    activeCategoryId,
  );

  const openSuggestionsModal = useCallback(() => {
    setActiveCategoryId((previous) =>
      resolveSelectedSuggestionCategoryId(
        suggestionsConfig.categories,
        previous,
      ),
    );
    setSuggestionsModalVisible(true);
  }, [suggestionsConfig.categories]);

  const dismissSuggestionsModal = useCallback(() => {
    setSuggestionsModalVisible(false);
  }, []);

  const completeSuggestionsModal = useCallback(() => {
    setSuggestionsModalVisible(false);
    markCartSuggestionsCompleted();
  }, [markCartSuggestionsCompleted]);

  return {
    suggestionsConfig,
    suggestionsCompleted,
    suggestionsModalVisible,
    activeCategoryId: resolvedActiveCategoryId,
    setActiveCategoryId,
    openSuggestionsModal,
    dismissSuggestionsModal,
    completeSuggestionsModal,
  };
}
