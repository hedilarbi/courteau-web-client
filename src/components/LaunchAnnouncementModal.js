"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MdClose } from "react-icons/md";
import {
  LAUNCH_MODAL_SEEN_STORAGE_KEY,
  LAUNCH_MODAL_SESSION_STORAGE_KEY,
  shouldDisplayWebLaunchModal,
} from "@/domain/home/launchModalPolicy";
import { useHomeModalsQueue } from "@/context/HomeModalsQueueContext";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.lecourteau.com/api";

const readStorage = (storage, key) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (storage, key, value) => {
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
};

export default function LaunchAnnouncementModal() {
  const { activeModalType, registerCandidate, markDismissed } =
    useHomeModalsQueue();
  const [modal, setModal] = useState(null);

  const dismiss = useCallback(() => {
    setModal(null);
    registerCandidate("bo_launch_modal", false);
    markDismissed("bo_launch_modal");
  }, [markDismissed, registerCandidate]);

  useEffect(() => {
    let active = true;

    const loadLaunchModal = async () => {
      try {
        const res = await fetch(`${API_URL}/home-settings`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const setting = await res.json();
        const candidate = setting?.launchModal;
        if (!active || !candidate) return;

        const seenRevision = readStorage(
          window.localStorage,
          LAUNCH_MODAL_SEEN_STORAGE_KEY,
        );
        const sessionShownRevision = readStorage(
          window.sessionStorage,
          LAUNCH_MODAL_SESSION_STORAGE_KEY,
        );

        if (
          !shouldDisplayWebLaunchModal({
            modal: candidate,
            seenRevision,
            sessionShownRevision,
          })
        ) {
          return;
        }

        const revStr = String(candidate.revision);
        if (candidate.displayFrequency === "always") {
          writeStorage(
            window.sessionStorage,
            LAUNCH_MODAL_SESSION_STORAGE_KEY,
            revStr,
          );
        } else {
          writeStorage(
            window.localStorage,
            LAUNCH_MODAL_SEEN_STORAGE_KEY,
            revStr,
          );
        }
        if (active) {
          setModal(candidate);
          registerCandidate("bo_launch_modal", true);
        }
      } catch {
        // Non-blocking launch announcement
      }
    };

    loadLaunchModal();
    return () => {
      active = false;
    };
  }, [registerCandidate]);

  useEffect(() => {
    if (!modal || activeModalType !== "bo_launch_modal") return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModalType, dismiss, modal]);

  if (!modal || activeModalType !== "bo_launch_modal") return null;

  const title = String(modal.title || "").trim();
  const subtitle = String(modal.subtitle || "").trim();
  const imageUrl = String(modal.image || "").trim();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "launch-announcement-title" : undefined}
      data-testid="launch-announcement-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#ece5d9] bg-[#fffdf9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#ece5d9] bg-[#fffdf9]/90 text-[#1a1714] shadow-sm transition hover:bg-white"
        >
          <MdClose size={20} />
        </button>

        {imageUrl && (
          <div className="h-52 w-full overflow-hidden bg-[#f3ede2]">
            <img
              src={imageUrl}
              alt={title || "Annonce Courteau"}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="flex flex-col items-center gap-3 p-6 text-center">
          {title && (
            <h2
              id="launch-announcement-title"
              className="font-bebas-neue text-3xl leading-tight tracking-wide text-[#1a1714]"
            >
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-sm leading-relaxed text-[#6e6659]">{subtitle}</p>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="mt-2 w-full rounded-xl bg-pr px-5 py-3 font-bebas-neue text-xl tracking-wider text-[#1a1714] shadow-sm transition hover:brightness-95"
          >
            Compris
          </button>
        </div>
      </div>
    </div>
  );
}
