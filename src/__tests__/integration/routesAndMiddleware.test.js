/** @jest-environment node */

const cookieJar = new Map();

jest.mock("next/headers", () => ({
  cookies: jest.fn(async () => ({
    get: (name) => cookieJar.get(name),
    set: (name, value, options) =>
      cookieJar.set(name, { name, value, options }),
    delete: (name) => cookieJar.delete(name),
  })),
}));

import { NextRequest } from "next/server";
import { create } from "@/app/actions";
import { GET as getAppRedirect } from "@/app/(site)/app/route";
import { POST as postUnsubscribe } from "@/app/api/users/desabonnement/route";
import { resetRateLimiterBuckets } from "@/infrastructure/security/rateLimiter";
import { middleware } from "@/middleware";

function encodeSegment(payload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function makeJwt(expOffsetSeconds) {
  const exp = Math.floor(Date.now() / 1000) + expOffsetSeconds;
  return `${encodeSegment({ alg: "HS256" })}.${encodeSegment({ sub: "user-1", exp })}.sig`;
}

describe("web-client integration routes & middleware", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    cookieJar.clear();
    resetRateLimiterBuckets();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("actions.create() pose un cookie HttpOnly et rejette un jeton vide", async () => {
    await expect(create("   ")).rejects.toThrow();
    await create("session-token");

    const stored = cookieJar.get("token");
    expect(stored?.value).toBe("session-token");
    expect(stored?.options?.httpOnly).toBe(true);
    expect(stored?.options?.sameSite).toBe("lax");
  });

  it("GET /app redirige vers Play Store (Android) ou App Store (iOS/Desktop)", async () => {
    const androidRes = await getAppRedirect(
      new Request("https://www.lecourteau.com/app", {
        headers: { "user-agent": "Mozilla/5.0 (Linux; Android 14)" },
      }),
    );
    expect(androidRes.status).toBe(302);
    expect(androidRes.headers.get("location")).toContain("play.google.com");

    const iosRes = await getAppRedirect(
      new Request("https://www.lecourteau.com/app", {
        headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)" },
      }),
    );
    expect(iosRes.status).toBe(302);
    expect(iosRes.headers.get("location")).toContain("apps.apple.com");
  });

  it("POST /api/users/desabonnement valide (400), exécute (200) et limite le débit (429)", async () => {
    const badJson = await postUnsubscribe(
      new Request("https://www.lecourteau.com/api/users/desabonnement", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.10" },
        body: "{bad-json",
      }),
    );
    expect(badJson.status).toBe(400);

    const extraField = await postUnsubscribe(
      new Request("https://www.lecourteau.com/api/users/desabonnement", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.10" },
        body: JSON.stringify({ email: "a@example.com", admin: true }),
      }),
    );
    expect(extraField.status).toBe(400);

    global.fetch.mockResolvedValue({
      status: 200,
      json: async () => ({ success: true }),
    });
    const ok = await postUnsubscribe(
      new Request("https://www.lecourteau.com/api/users/desabonnement", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.10" },
        body: JSON.stringify({ email: "client@example.com" }),
      }),
    );
    expect(ok.status).toBe(200);

    let lastRes = null;
    for (let i = 0; i < 8; i += 1) {
      lastRes = await postUnsubscribe(
        new Request("https://www.lecourteau.com/api/users/desabonnement", {
          method: "POST",
          headers: { "x-forwarded-for": "198.51.100.10" },
          body: JSON.stringify({ email: "client@example.com" }),
        }),
      );
    }
    expect(lastRes.status).toBe(429);
    expect(lastRes.headers.get("retry-after")).toBeTruthy();
  });

  it("middleware protège /profil/*, nettoie les jetons expirés, laisse /supprimer-compte public et préserve /menu + canonical", () => {
    const unauth = middleware(
      new NextRequest("https://www.lecourteau.com/profil/mes-commandes"),
    );
    expect(unauth.status).toBe(307);
    expect(unauth.headers.get("location")).toContain("/connexion");

    const expiredReq = new NextRequest("https://www.lecourteau.com/profil", {
      headers: { cookie: `token=${makeJwt(-60)}` },
    });
    const expiredRes = middleware(expiredReq);
    expect(expiredRes.status).toBe(307);
    expect(expiredRes.cookies.get("token")?.value).toBe("");

    const authedRes = middleware(
      new NextRequest("https://www.lecourteau.com/profil", {
        headers: { cookie: `token=${makeJwt(3600)}` },
      }),
    );
    expect(authedRes.status).toBe(200);

    const deleteAccountRes = middleware(
      new NextRequest("https://www.lecourteau.com/supprimer-compte"),
    );
    expect(deleteAccountRes.status).toBe(200);

    const menuRes = middleware(
      new NextRequest("https://www.lecourteau.com/menu?category=poutines"),
    );
    expect(menuRes.status).toBe(308);
    expect(menuRes.headers.get("location")).toBe(
      "https://www.lecourteau.com/menu/poutines",
    );

    const apexRes = middleware(new NextRequest("https://lecourteau.com/"));
    expect(apexRes.status).toBe(301);
    expect(apexRes.headers.get("location")).toBe("https://www.lecourteau.com/");
  });
});
