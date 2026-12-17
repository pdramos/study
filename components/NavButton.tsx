"use client";

import type { NavItem } from "./navigation";

export function NavButton({
  item,
  active,
  count,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  count?: number;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      className={active ? "active" : ""}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
    >
      <Icon />
      <span>{item.label}</span>
      {typeof count === "number" && count > 0 && (
        <span className="nav-count" aria-label={`${count} open ${count === 1 ? "task" : "tasks"}`}>
          {count}
        </span>
      )}
    </button>
  );
}
