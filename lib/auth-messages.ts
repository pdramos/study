import { LOGIN_ERRORS } from "./copy";

/** Traduz mensagens do Supabase para pt-PT claro. */
export function authMessage(message?: string) {
  const value = (message || "").toLowerCase();
  for (const rule of LOGIN_ERRORS) {
    if (rule.match.some((needle) => value.includes(needle))) return rule.pt;
  }
  return message || "Não foi possível concluir a operação.";
}
