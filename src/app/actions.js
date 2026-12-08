"use server";

import { cookies } from "next/headers";
import { sessionTokenSchema } from "@/application/validation/webClientSchemas";
import { translate } from "@/domain/i18n/messages";

const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

export async function create(data) {
  const parsed = sessionTokenSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(translate("auth.invalidToken", "fr"));
  }
  const cookieStore = await cookies();
  cookieStore.set("token", parsed.data, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
}

export async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("token");
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("token");
}
