// @ts-check

export const LAUNCH_MODAL_SEEN_STORAGE_KEY =
  "courteau_launch_modal_seen_revision";
export const LAUNCH_MODAL_SESSION_STORAGE_KEY =
  "courteau_launch_modal_session_revision";

/**
 * Checks whether the launch modal has non-empty content to show.
 * @param {{ title?: unknown, subtitle?: unknown, image?: unknown } | null | undefined} modal
 * @returns {boolean}
 */
export function hasWebLaunchModalContent(modal) {
  if (!modal || typeof modal !== "object") return false;
  return Boolean(
    String(modal.title || "").trim() ||
    String(modal.subtitle || "").trim() ||
    String(modal.image || "").trim(),
  );
}

/** @param {number} revision @param {string | number | null | undefined} storedRevision */
const isUnseenRevision = (revision, storedRevision) => {
  const num = Number(storedRevision);
  return !Number.isInteger(num) || num !== revision;
};

/**
 * Determines whether the website launch announcement modal should open.
 * - `"once"`: persists seen revision in `localStorage` across browser closes;
 *   any server-side edit bumps `revision` and resets visibility cleanly.
 * - `"always"`: persists seen revision per browser session in `sessionStorage`
 *   so navigating routes does not nag, while every new browser session opens it.
 * @param {{
 *   modal?: Record<string, any> | null,
 *   seenRevision?: string | number | null,
 *   sessionShownRevision?: string | number | null,
 * }} params
 * @returns {boolean}
 */
export function shouldDisplayWebLaunchModal({
  modal = null,
  seenRevision = null,
  sessionShownRevision = null,
}) {
  if (!modal || modal.enabled !== true || !hasWebLaunchModalContent(modal)) {
    return false;
  }
  const revision = Number(modal.revision);
  if (!Number.isInteger(revision) || revision <= 0) return false;
  const targetStored =
    modal.displayFrequency === "always" ? sessionShownRevision : seenRevision;
  return isUnseenRevision(revision, targetStored);
}
