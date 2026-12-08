import { NextResponse } from "next/server";
import { unsubscribeBodySchema } from "@/application/validation/webClientSchemas";
import { translate } from "@/domain/i18n/messages";
import {
  createRateLimiter,
  extractClientIp,
} from "@/infrastructure/security/rateLimiter";

const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://api.lecourteau.com/api";

const unsubscribeLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  max: 10,
  keyPrefix: "web-client:unsubscribe",
});

function errorJson(options) {
  return NextResponse.json(
    {
      success: false,
      code: options.code,
      messageKey: options.messageKey,
      message: translate(options.messageKey, "fr", options.params),
    },
    {
      status: options.status,
      ...(options.headers ? { headers: options.headers } : {}),
    },
  );
}

async function parseUnsubscribeEmail(request) {
  let rawBody;
  try {
    rawBody = await request.json();
  } catch {
    return {
      ok: false,
      response: errorJson({
        status: 400,
        code: "INVALID_JSON",
        messageKey: "unsubscribe.invalidJson",
      }),
    };
  }
  const parsed = unsubscribeBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      response: errorJson({
        status: 400,
        code: "VALIDATION_ERROR",
        messageKey: "unsubscribe.invalidEmail",
      }),
    };
  }
  return { ok: true, email: parsed.data.email };
}

export async function POST(request) {
  const limit = unsubscribeLimiter(extractClientIp(request));
  if (!limit.allowed) {
    return errorJson({
      status: 429,
      code: "RATE_LIMITED",
      messageKey: "unsubscribe.rateLimited",
      params: { retryAfterSeconds: limit.retryAfterSeconds },
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  const parsed = await parseUnsubscribeEmail(request);
  if (!parsed.ok) return parsed.response;

  try {
    const response = await fetch(`${API_URL}/users/desabonnement`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: parsed.email }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return errorJson({
      status: 500,
      code: "UNSUBSCRIBE_FAILED",
      messageKey: "unsubscribe.failed",
    });
  }
}
