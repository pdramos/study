import type { ReactNode } from "react";

/**
 * Cabeçalho comum a todas as abas: título grande, uma frase curta e, à
 * direita, a ação principal da página (no telemóvel passa para baixo, com a
 * largura toda). `meta` serve para chips de estado, numa linha por baixo.
 */
export default function PageHeader({
  title,
  desc,
  action,
  meta,
  className,
}: {
  title: ReactNode;
  desc?: ReactNode;
  action?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`view-head${className ? ` ${className}` : ""}`}>
      <div className="view-head-text">
        <h1 className="view-title" tabIndex={-1}>
          {title}
        </h1>
        {desc && <p className="view-desc">{desc}</p>}
        {meta && <div className="view-head-meta">{meta}</div>}
      </div>
      {action && <div className="view-head-action">{action}</div>}
    </header>
  );
}
