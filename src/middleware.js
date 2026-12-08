import { NextResponse } from "next/server";
import { inspectSessionToken } from "@/domain/security/tokenInspector";

const PROTECTED_PREFIXES = ["/profil", "/completer-profil"];

function extractHostname(request) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const hostHeader =
    forwardedHost || request.headers.get("host") || request.nextUrl.hostname;
  return (hostHeader || "").split(",")[0].trim().split(":")[0].toLowerCase();
}

function isProtectedPath(pathname) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function redirectCanonicalHost(request, statusCode) {
  const destination = request.nextUrl.clone();
  destination.protocol = "https:";
  destination.hostname = "www.lecourteau.com";
  destination.port = "";
  return NextResponse.redirect(destination, statusCode);
}

function buildMenuCategoryRedirect(request, hostname) {
  let category = request.nextUrl.searchParams.get("category");
  if (!category) return null;
  const destination = request.nextUrl.clone();
  if (category === "nos-wraps-" && destination.searchParams.has("-pitas")) {
    category = "nos-wraps-&-pitas";
    destination.searchParams.delete("-pitas");
  }
  destination.pathname = `/menu/${encodeURIComponent(category)}`;
  destination.searchParams.delete("category");
  if (hostname === "lecourteau.com") {
    destination.protocol = "https:";
    destination.hostname = "www.lecourteau.com";
    destination.port = "";
  }
  return NextResponse.redirect(destination, 308);
}

function guardPrivateRoutes(request) {
  if (!isProtectedPath(request.nextUrl.pathname)) return null;
  const token = request.cookies.get("token")?.value;
  if (inspectSessionToken(token).valid) return null;
  const response = NextResponse.redirect(new URL("/connexion", request.url));
  if (token) response.cookies.delete("token");
  return response;
}

export function middleware(request) {
  const hostname = extractHostname(request);
  if (request.nextUrl.pathname === "/menu") {
    const menuRedirect = buildMenuCategoryRedirect(request, hostname);
    if (menuRedirect) return menuRedirect;
  }
  if (hostname === "lecourteau.com") {
    return redirectCanonicalHost(request, 301);
  }
  const authRedirect = guardPrivateRoutes(request);
  if (authRedirect) return authRedirect;
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
