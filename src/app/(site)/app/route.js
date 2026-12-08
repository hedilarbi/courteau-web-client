import { NextResponse } from "next/server";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.hedilarbi95.lecourteauclient";
const APP_STORE_URL =
  "https://apps.apple.com/us/app/casse-cro%C3%BBte-courteau/id6476014838";

export async function GET(request) {
  const userAgent = request.headers.get("user-agent") || "";
  const targetUrl = /android/i.test(userAgent) ? PLAY_STORE_URL : APP_STORE_URL;
  const response = NextResponse.redirect(targetUrl, { status: 302 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
