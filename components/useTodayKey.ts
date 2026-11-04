"use client";

import { useEffect, useState } from "react";
import { dayKey } from "@/lib/date-utils";

/**
 * O dia de hoje (YYYY-MM-DD), atualizado quando o aluno volta à página: um
 * separador aberto de um dia para o outro passa a mostrar o dia certo.
 */
export function useTodayKey() {
  const [today, setToday] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setToday(dayKey(new Date()));
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return today;
}
