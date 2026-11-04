"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LogOut, Menu, Moon, MoreHorizontal, Sun, X } from "lucide-react";
import type { View } from "@/lib/app-types";
import { freeLimits } from "@/lib/app-types";
import { Brand } from "@/components/Brand";
import { NavButton } from "@/components/NavButton";
import { mobileDrawerGroups, mobileTabs, navGroups, navigation } from "@/components/navigation";

/**
 * Esqueleto da app com sessão iniciada: menu lateral, barra de topo,
 * gaveta e separadores do telemóvel. Não conhece os dados da conta além do
 * que mostra.
 */
export default function AppShell({
  view,
  navigate,
  name,
  year,
  plan,
  openTasks,
  dark,
  onToggleTheme,
  onLogout,
  notices,
  toast,
  children,
}: {
  view: View;
  navigate: (view: View) => void;
  name: string;
  year: string;
  plan: "free" | "premium";
  openTasks: number;
  dark: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
  notices?: ReactNode;
  toast?: string;
  children: ReactNode;
}) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const firstViewRef = useRef(true);

  // Ao mudar de aba: o título do separador acompanha e o foco vai para o
  // título da página (quem usa teclado ou leitor de ecrã sabe onde está).
  useEffect(() => {
    const label = navigation.find((item) => item.id === view)?.label || "Hoje";
    document.title = `${label} · StudyAI`;
    if (firstViewRef.current) {
      firstViewRef.current = false;
      return;
    }
    // Se a página nova já pôs o foco num campo (ex.: formulário aberto), fica lá.
    const active = document.activeElement;
    if (active && document.querySelector("#main-content .view")?.contains(active)) return;
    const heading = document.querySelector<HTMLElement>("#main-content h1");
    heading?.focus({ preventScroll: true });
  }, [view]);
  const go = (next: View) => {
    setMobileMenu(false);
    navigate(next);
  };
  const initial = (name || "E").slice(0, 1).toUpperCase();
  const planLabel = plan === "premium" ? "Premium" : "Free";

  useEffect(() => {
    if (!mobileMenu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      // Um Escape já tratado por outra camada (ex.: um menu) não fecha a gaveta.
      if (event.key === "Escape" && !event.defaultPrevented) setMobileMenu(false);
    };
    document.body.classList.add("drawer-open");
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("drawer-open");
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenu]);

  const profile = (
    <div className="profile">
      <div className="avatar" aria-hidden="true">
        {initial}
      </div>
      <div className="profile-text">
        <span>{name}</span>
        <small>
          {year}, plano {planLabel}
        </small>
      </div>
      <button className="icon-btn" aria-label="Terminar sessão" onClick={onLogout}>
        <LogOut size={16} />
      </button>
    </div>
  );

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Saltar para o conteúdo
      </a>
      <aside className="sidebar">
        <Brand />
        {navGroups.map((group) => (
          <div className="nav-group" key={group}>
            {group !== "Início" && <div className="nav-label">{group}</div>}
            <nav className="nav" aria-label={group}>
              {navigation
                .filter((item) => item.group === group)
                .map((item) => (
                  <NavButton
                    key={item.id}
                    item={item}
                    active={view === item.id}
                    count={item.id === "tasks" ? openTasks : undefined}
                    onClick={() => go(item.id)}
                  />
                ))}
            </nav>
          </div>
        ))}
        <div className="sidebar-bottom">
          {plan === "free" && (
            <button className="plan-note" onClick={() => go("premium")}>
              Plano Free: {Number(freeLimits.questionsPerDay)} perguntas por dia
            </button>
          )}
          {profile}
        </div>
      </aside>

      <main
        id="main-content"
        tabIndex={-1}
        className={`main${view === "chat" ? " main-chat" : ""}`}
      >
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label={mobileMenu ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenu}
            aria-controls="more-drawer"
          >
            <Menu />
          </button>
          {/* No telemóvel o título já aparece grande na página. */}
          <span className="topbar-title" aria-hidden="true">
            Study<b>AI</b>
          </span>
          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="avatar avatar-btn"
              onClick={() => go("settings")}
              aria-label="Abrir o teu perfil"
            >
              {initial}
            </button>
          </div>
        </header>
        {notices}
        <div className="view">{children}</div>
      </main>

      {mobileMenu && (
        <>
          <div
            className="drawer-scrim"
            aria-hidden="true"
            onClick={() => setMobileMenu(false)}
          />
          <aside
            className="mobile-drawer"
            id="more-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
          >
            <div className="drawer-head">
              <h2 id="drawer-title">Menu</h2>
              <button
                className="icon-btn drawer-close"
                onClick={() => setMobileMenu(false)}
                aria-label="Fechar menu"
                autoFocus
              >
                <X size={18} />
              </button>
            </div>
            <div className="drawer-groups">
              {mobileDrawerGroups.map((group) => (
                <div className="drawer-group" key={group}>
                  <div className="nav-label">{group}</div>
                  <nav className="nav" aria-label={group}>
                    {navigation
                      .filter((item) => item.group === group)
                      .map((item) => (
                        <NavButton
                          key={item.id}
                          item={item}
                          active={view === item.id}
                          onClick={() => go(item.id)}
                        />
                      ))}
                  </nav>
                </div>
              ))}
            </div>
            <div className="drawer-profile">{profile}</div>
          </aside>
        </>
      )}

      <nav className="mobile-nav" aria-label="Navegação principal">
        {mobileTabs.map((id) => {
          const item = navigation.find((entry) => entry.id === id);
          if (!item) return null;
          const Icon = item.icon;
          return (
            <button
              key={id}
              className={view === id ? "active" : ""}
              aria-current={view === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon />
              {item.label}
            </button>
          );
        })}
        <button
          className={!mobileTabs.includes(view) || mobileMenu ? "active" : ""}
          aria-haspopup="dialog"
          aria-controls="more-drawer"
          aria-expanded={mobileMenu}
          onClick={() => setMobileMenu(true)}
        >
          <MoreHorizontal />
          Mais
        </button>
      </nav>
      <div className={toast ? "toast" : "sr-only"} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
