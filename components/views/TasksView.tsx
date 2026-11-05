"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { Task } from "@/lib/app-types";
import { doneLabel, dueClass, dueLabel, groupTasksByWhen, orderedTasks, taskDateKey } from "@/lib/date-utils";
import { effectiveKind } from "@/lib/tasks.mjs";
import PageHeader from "@/components/PageHeader";
import AgendaSwitch, { type AgendaMode } from "@/components/AgendaSwitch";
import TaskForm, { type NewTask } from "@/components/TaskForm";
import TaskMeta from "@/components/TaskMeta";
import { useTodayKey } from "@/components/useTodayKey";

const count = (n: number) => (
  <span>
    {n}
    <span className="sr-only"> {n === 1 ? "tarefa" : "tarefas"}</span>
  </span>
);

/**
 * Tarefas: o formulário em cima e a lista organizada por quando (Atrasadas,
 * Hoje, Próximos 7 dias, Mais tarde, Sem prazo). As concluídas ficam
 * recolhidas no fim.
 */
export default function TasksView({
  tasks,
  subjects,
  onCreate,
  onUpdate,
  onClearDone,
  toggle,
  remove,
  onAgendaMode,
  draftTitle = "",
  onDraftTitle,
}: {
  tasks: Task[];
  subjects: string[];
  onCreate: (task: NewTask) => void;
  onUpdate: (id: string, patch: Partial<NewTask>) => void;
  onClearDone: () => boolean;
  toggle: (id: string) => void;
  remove: (id: string) => boolean;
  /** Muda a Agenda para Semana ou Mês (sem isto, não há interruptor). */
  onAgendaMode?: (mode: AgendaMode) => void;
  /** O que estava a ser escrito na Agenda (Lista ou Calendário). */
  draftTitle?: string;
  onDraftTitle?: (title: string) => void;
}) {
  const today = useTodayKey();
  const [editingId, setEditingId] = useState("");
  const [editBase, setEditBase] = useState<NewTask | null>(null);
  const [openMenuId, setOpenMenuId] = useState("");
  const [showDone, setShowDone] = useState(false);
  // Tarefas marcadas como feitas nesta visita ficam no sítio (riscadas) até
  // se sair da página: um toque sem querer desfaz-se com outro toque e o foco
  // não se perde.
  const [recentlyDone, setRecentlyDone] = useState<Set<string>>(() => new Set());
  // Para onde vai o foco depois de a lista mudar (data-focus-key de um
  // elemento, ou "title" para o título da página).
  const focusNext = useRef("");

  useEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    focusNext.current = "";
    const target =
      key === "title"
        ? document.querySelector<HTMLElement>("#main-content h1")
        : document.querySelector<HTMLElement>(`[data-focus-key="${key}"]`);
    target?.focus();
  });

  const pending = tasks.map((task) => (recentlyDone.has(task.id) ? { ...task, done: false } : task));
  const groups = groupTasksByWhen(pending, today);
  const done = orderedTasks(tasks.filter((task) => task.done && !recentlyDone.has(task.id)));
  const open = tasks.filter((task) => !task.done).length;
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const visibleIds = [...groups.flatMap((group) => group.tasks.map((task) => task.id)), ...(showDone ? done.map((task) => task.id) : [])];

  function startEdit(task: Task) {
    setOpenMenuId("");
    setEditBase({
      title: task.title,
      subject: task.subject,
      kind: effectiveKind(task),
      date: taskDateKey(task) || undefined,
    });
    setEditingId(task.id);
  }

  function closeEdit(id: string) {
    setEditingId("");
    setEditBase(null);
    focusNext.current = `menu-${id}`;
  }

  function handleToggle(task: Task) {
    if (!task.done) setRecentlyDone((set) => new Set(set).add(task.id));
    toggle(task.id);
    focusNext.current = `check-${task.id}`;
  }

  function handleRemove(task: Task) {
    const index = visibleIds.indexOf(task.id);
    const neighbour = visibleIds[index + 1] || visibleIds[index - 1];
    setOpenMenuId("");
    if (remove(task.id)) focusNext.current = neighbour ? `check-${neighbour}` : "title";
    else focusNext.current = `menu-${task.id}`;
  }

  const row = (task: Task) => {
    const real = byId.get(task.id) || task;
    if (editingId === task.id && editBase) {
      return (
        <li key={task.id} className="tl-row is-editing">
          <TaskForm
            subjects={subjects}
            defaults={editBase}
            startExpanded
            autoFocus
            titleLabel="Editar tarefa"
            submitLabel="Guardar"
            onCancel={() => closeEdit(task.id)}
            onSubmit={(next) => {
              // Só os campos que mudaram (e o tipo deduzido de uma tarefa
              // antiga não passa a ser gravado se o aluno não o mudou).
              const patch: Partial<NewTask> = {};
              if (next.title !== editBase.title) patch.title = next.title;
              if (next.subject !== editBase.subject) patch.subject = next.subject;
              if (next.kind !== editBase.kind) patch.kind = next.kind;
              if ((next.date || "") !== (editBase.date || "")) patch.date = next.date;
              onUpdate(task.id, patch);
              closeEdit(task.id);
            }}
          />
        </li>
      );
    }
    return (
      <TaskRow
        key={task.id}
        task={real}
        menuOpen={openMenuId === task.id}
        canEdit={!editingId}
        onMenu={(open) => setOpenMenuId(open ? task.id : "")}
        onToggle={() => handleToggle(real)}
        onEdit={() => startEdit(real)}
        onRemove={() => handleRemove(real)}
      />
    );
  };

  return (
    <>
      <PageHeader
        title="Agenda"
        desc="Tarefas, testes e prazos: em lista, por semana ou por mês."
      />

      {onAgendaMode && <AgendaSwitch mode="list" onChange={onAgendaMode} />}

      <section className="panel tl-new" aria-label="Nova tarefa">
        <TaskForm
          subjects={subjects}
          onSubmit={onCreate}
          defaults={draftTitle ? { title: draftTitle } : undefined}
          onTitleChange={onDraftTitle}
        />
      </section>

      {open === 0 && recentlyDone.size === 0 && (
        <p className="tl-empty">
          {done.length
            ? "Não tens nada por fazer. Bom trabalho."
            : "Ainda não tens tarefas. Escreve o próximo passo acima."}
        </p>
      )}

      {groups.map((group) => (
        <section key={group.id} className={`tl-group is-${group.id}`} aria-labelledby={`tl-${group.id}`}>
          <h2 id={`tl-${group.id}`} className="tl-heading">
            {group.label} {count(group.tasks.length)}
          </h2>
          <ul className="tl-list">{group.tasks.map(row)}</ul>
        </section>
      ))}

      {done.length > 0 && (
        <section className="tl-group is-done" aria-labelledby="tl-done">
          <div className="tl-done-head">
            <h2 id="tl-done" className="tl-heading">
              <button
                type="button"
                className="tl-done-toggle"
                aria-expanded={showDone}
                aria-controls="tl-done-list"
                onClick={() => {
                  // Recolher com uma edição aberta numa concluída fecha-a.
                  if (showDone && editingId && done.some((task) => task.id === editingId)) {
                    setEditingId("");
                    setEditBase(null);
                  }
                  setShowDone(!showDone);
                }}
              >
                <ChevronDown size={18} className={showDone ? "is-open" : ""} aria-hidden="true" />
                Concluídas {count(done.length)}
              </button>
            </h2>
            {showDone && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  if (onClearDone()) focusNext.current = "title";
                }}
              >
                <Trash2 size={16} /> Limpar concluídas
              </button>
            )}
          </div>
          {showDone && (
            <ul className="tl-list" id="tl-done-list">
              {done.map(row)}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

function TaskRow({
  task,
  menuOpen,
  canEdit,
  onMenu,
  onToggle,
  onEdit,
  onRemove,
}: {
  task: Task;
  menuOpen: boolean;
  canEdit: boolean;
  onMenu: (open: boolean) => void;
  onToggle: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [openUp, setOpenUp] = useState(false);

  // Só um menu aberto (o estado vive na lista). Fecha com Escape, ao tocar
  // fora ou quando o foco sai dele.
  useEffect(() => {
    if (!menuOpen) return;
    // Perto do fundo (ou da barra do telemóvel), o menu abre para cima.
    const rect = toggleRef.current?.getBoundingClientRect();
    const nav = document.querySelector(".mobile-nav")?.getBoundingClientRect();
    const bottomLimit = nav && nav.height > 0 ? nav.top : window.innerHeight;
    setOpenUp(Boolean(rect && rect.bottom + 120 > bottomLimit));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onMenu(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onMenu(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen, onMenu]);

  return (
    <li className={`tl-row${task.done ? " is-done" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        className="tl-check"
        onClick={onToggle}
        aria-label={`Tarefa concluída: ${task.title}`}
        data-focus-key={`check-${task.id}`}
      >
        <span aria-hidden="true">{task.done && <Check size={16} />}</span>
      </button>
      <div className="tl-main">
        <strong>{task.title}</strong>
        <span className="tl-sub">
          <TaskMeta task={task} />
          {/* Sem prazo não se repete: a tarefa já está no grupo "Sem prazo". */}
          {(task.done || taskDateKey(task)) && (
            <span className={task.done ? "tl-due" : dueClass(task, "tl-due")}>
              {task.done ? doneLabel(task) : dueLabel(task)}
            </span>
          )}
        </span>
      </div>
      <div
        className="tl-menu"
        ref={menuRef}
        onBlur={(event) => {
          if (menuOpen && !menuRef.current?.contains(event.relatedTarget as Node)) onMenu(false);
        }}
      >
        <button
          ref={toggleRef}
          type="button"
          className="icon-btn"
          aria-label={`Mais ações: ${task.title}`}
          aria-expanded={menuOpen}
          onClick={() => onMenu(!menuOpen)}
          data-focus-key={`menu-${task.id}`}
        >
          <MoreHorizontal size={18} />
        </button>
        {menuOpen && (
          <div className={`tl-menu-pop${openUp ? " is-up" : ""}`}>
            <button type="button" onClick={onEdit} disabled={!canEdit} title={canEdit ? undefined : "Termina primeiro a edição aberta"}>
              <Pencil size={16} /> Editar
            </button>
            <button type="button" className="is-danger" onClick={onRemove}>
              <Trash2 size={16} /> Eliminar
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
