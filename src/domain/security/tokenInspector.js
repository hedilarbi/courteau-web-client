// @ts-check

/**
 * @param {string} segment
 * @returns {Record<string, unknown> | null}
 */
function decodeJwtJsonSegment(segment) {
  try {
    const normalized = segment
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(segment.length / 4) * 4, "=");
    const parsed = JSON.parse(atob(normalized));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * @param {string} token
 * @returns {readonly [string, string, string] | null}
 */
function splitJwtSegments(token) {
  const parts = token.trim().split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;
  return [headerPart, payloadPart, signaturePart];
}

/**
 * @param {{ header: Record<string, unknown>; payload: Record<string, unknown>; nowSeconds: number }} params
 * @returns {{ valid: boolean; reason: "missing" | "malformed" | "insecure_alg" | "expired" | "ok" }}
 */
function validateDecodedToken({ header, payload, nowSeconds }) {
  if (typeof header.alg !== "string" || header.alg.toLowerCase() === "none") {
    return { valid: false, reason: "insecure_alg" };
  }
  if (typeof payload.exp === "number" && payload.exp <= nowSeconds) {
    return { valid: false, reason: "expired" };
  }
  return { valid: true, reason: "ok" };
}

/**
 * Inspects a JWT cookie structurally on the Edge boundary without trusting client-only state.
 * Rejects empty tokens, malformed strings, `alg: "none"`, and expired tokens.
 * @param {string | undefined} token
 * @param {number} [nowSeconds]
 * @returns {{ valid: boolean; reason: "missing" | "malformed" | "insecure_alg" | "expired" | "ok" }}
 */
export function inspectSessionToken(
  token,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  if (!token || !token.trim()) return { valid: false, reason: "missing" };
  const segments = splitJwtSegments(token);
  if (!segments) return { valid: false, reason: "malformed" };

  const header = decodeJwtJsonSegment(segments[0]);
  const payload = decodeJwtJsonSegment(segments[1]);
  if (!header || !payload) return { valid: false, reason: "malformed" };

  return validateDecodedToken({ header, payload, nowSeconds });
}
