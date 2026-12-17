"use client";

import { useEffect, useRef } from "react";
import { CalendarDays, CalendarRange, List } from "lucide-react";

export type AgendaMode = "list" | "week" | "month";

const MODES: { id: AgendaMode; label: string; icon: typeof List }[] = [
  { id: "list", label: "List", icon: List },
  { id: "week", label: "Week", icon: CalendarRange },
  { id: "month", label: "Month", icon: CalendarDays },
];

// Lista e Semana/Mês são vistas diferentes (Tarefas e Calendário): ao trocar,
// o interruptor volta a montar. Isto guarda que o foco deve voltar a ele.
let restoreFocus = false;

/** "Lista | Semana | Mês" no topo da Agenda. */
export default function AgendaSwitch({
  mode,
  onChange,
}: {
  mode: AgendaMode;
  onChange: (mode: AgendaMode) => void;
}) {
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!restoreFocus) return;
    restoreFocus = false;
    groupRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }, []);

  return (
    <div className="agenda-switch" role="group" aria-label="View the planner as" ref={groupRef}>
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={mode === id}
          onClick={() => {
            if (mode === id) return;
            restoreFocus = (id === "list") !== (mode === "list");
            onChange(id);
          }}
        >
          <Icon size={18} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
