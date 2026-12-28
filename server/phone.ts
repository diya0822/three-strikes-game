import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

/**
 * A random ID kept in a cookie, so a phone's next game can skip the matchbooks it has already seen.
 * It says nothing about who is playing, and nothing else uses it.
 */
const COOKIE = "phone";
/** About 13 months, the longest that browsers allow. Each new game starts it over. */
export const PHONE_MEMORY_DAYS = 400;

const isId = (value: string | undefined): value is string => /^[0-9a-f-]{36}$/.test(value ?? "");

/** The phone's ID, or null if it doesn't have one, such as when cookies are blocked. */
export async function readPhone(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return isId(value) ? value : null;
}

/** The phone's ID, making one for a new phone. Only a server action can call this, because it sets the cookie. */
export async function rememberPhone(): Promise<string> {
  const phone = (await readPhone()) ?? randomUUID();
  (await cookies()).set(COOKIE, phone, {
    maxAge: PHONE_MEMORY_DAYS * 24 * 60 * 60,
    httpOnly: true,
    sameSite: "lax",
    // Phones testing over plain http on the home network would refuse a secure cookie.
    secure: (await headers()).get("x-forwarded-proto") === "https",
  });
  return phone;
}
