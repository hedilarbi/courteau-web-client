import { translate } from "@/domain/i18n/messages";
import { inspectSessionToken } from "@/domain/security/tokenInspector";
import {
  sessionTokenSchema,
  unsubscribeBodySchema,
} from "@/application/validation/webClientSchemas";
import {
  createRateLimiter,
  resetRateLimiterBuckets,
} from "@/infrastructure/security/rateLimiter";

function encodeSegment(payload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function buildJwt(header, payload) {
  return `${encodeSegment(header)}.${encodeSegment(payload)}.sig`;
}

describe("web-client domain security, validation & i18n", () => {
  it("accepte un JWT valide non expiré et rejette manquant, malformé, alg:none et expiré", () => {
    const valid = buildJwt(
      { alg: "HS256", typ: "JWT" },
      { sub: "u1", exp: 2000 },
    );
    const expired = buildJwt(
      { alg: "HS256", typ: "JWT" },
      { sub: "u1", exp: 1500 },
    );
    const noneAlg = buildJwt({ alg: "none" }, { sub: "u1", exp: 2000 });

    expect(inspectSessionToken(valid, 1600)).toEqual({
      valid: true,
      reason: "ok",
    });
    expect(inspectSessionToken("", 1600)).toEqual({
      valid: false,
      reason: "missing",
    });
    expect(inspectSessionToken("not-a-jwt", 1600)).toEqual({
      valid: false,
      reason: "malformed",
    });
    expect(inspectSessionToken(noneAlg, 1600)).toEqual({
      valid: false,
      reason: "insecure_alg",
    });
    expect(inspectSessionToken(expired, 1600)).toEqual({
      valid: false,
      reason: "expired",
    });
  });

  it("valide sessionTokenSchema et unsubscribeBodySchema (.strict())", () => {
    expect(sessionTokenSchema.safeParse("session-token").success).toBe(true);
    expect(sessionTokenSchema.safeParse("   ").success).toBe(false);

    const okEmail = unsubscribeBodySchema.safeParse({
      email: " Client@Example.COM ",
    });
    expect(okEmail.success).toBe(true);
    expect(okEmail.data?.email).toBe("client@example.com");

    const extraProp = unsubscribeBodySchema.safeParse({
      email: "client@example.com",
      role: "admin",
    });
    expect(extraProp.success).toBe(false);
  });

  it("applique le rate limiter et formate les messages i18n fr", () => {
    resetRateLimiterBuckets();
    const limit = createRateLimiter({
      windowMs: 60_000,
      max: 1,
      keyPrefix: "test:wc",
    });
    expect(limit("1.2.3.4", 1000).allowed).toBe(true);
    const blocked = limit("1.2.3.4", 1001);
    expect(blocked.allowed).toBe(false);
    expect(
      translate("unsubscribe.rateLimited", "fr", { retryAfterSeconds: 20 }),
    ).toContain("20s");
  });
});
