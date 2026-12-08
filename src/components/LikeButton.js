"use client";

import { useUser } from "@/context/UserContext";
import {
  isFavoriteItem,
  normalizeFavoriteId,
  resolveNextFavorites,
} from "@/domain/favorites/favoriteHelpers";
import { translate } from "@/domain/i18n/messages";
import { addToFavorites, removeFromFavorites } from "@/services/UserServices";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { FaHeart } from "react-icons/fa";
import { FaRegHeart } from "react-icons/fa6";

const BASE_BUTTON_CLASSES =
  "flex items-center justify-center rounded-full text-red-600 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pr";

function getButtonClassName(variant, size) {
  if (variant === "inline") {
    return `${BASE_BUTTON_CLASSES} h-10 w-10 shrink-0 border border-gray-200 bg-white hover:bg-red-50 text-xl`;
  }
  const sizeClass = size === "sm" ? "h-10 w-10 text-xl" : "h-11 w-11 text-2xl";
  return `${BASE_BUTTON_CLASSES} ${sizeClass} absolute top-3 right-3 z-20 bg-white/90 shadow-md backdrop-blur-sm hover:bg-white`;
}

const LikeButton = ({
  itemId,
  variant = "overlay",
  size = "md",
  onToggle,
}) => {
  const { user, updateUser } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const normalizedItemId = normalizeFavoriteId(itemId);
  if (!user || !normalizedItemId) {
    return null;
  }

  const like = isFavoriteItem(user?.favorites, normalizedItemId);
  const label = translate(like ? "favorites.remove" : "favorites.add");

  const toggleLike = async (event) => {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    if (isSubmitting) return;

    const shouldAdd = !like;
    setIsSubmitting(true);
    try {
      const response = like
        ? await removeFromFavorites(user._id, normalizedItemId)
        : await addToFavorites(user._id, normalizedItemId);

      if (response?.status) {
        const nextFavorites = resolveNextFavorites({
          currentFavorites: user?.favorites,
          serverFavorites: response?.data?.favorites,
          itemId: normalizedItemId,
          shouldAdd,
        });
        updateUser({ favorites: nextFavorites });
        toast.success(
          translate(like ? "favorites.removed" : "favorites.added"),
        );
        onToggle?.(shouldAdd);
      } else {
        toast.error(translate("favorites.error"));
      }
    } catch {
      toast.error(translate("favorites.error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      data-testid="like-button"
      aria-label={label}
      aria-pressed={Boolean(like)}
      aria-busy={isSubmitting}
      disabled={isSubmitting}
      className={getButtonClassName(variant, size)}
      onClick={toggleLike}
    >
      {like ? <FaHeart /> : <FaRegHeart />}
    </button>
  );
};

export default LikeButton;
