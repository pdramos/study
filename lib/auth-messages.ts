import { LOGIN_ERRORS } from "./copy";

/** Turns Supabase messages into clear English. */
export function authMessage(message?: string) {
  const value = (message || "").toLowerCase();
  for (const rule of LOGIN_ERRORS) {
    if (rule.match.some((needle) => value.includes(needle))) return rule.text;
  }
  return message || "Could not complete the operation.";
}
