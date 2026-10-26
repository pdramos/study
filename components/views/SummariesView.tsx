"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Download,
  FileText,
  History,
  LoaderCircle,
  Sparkles,
  Trash2,
  WandSparkles,
  Zap,
} from "lucide-react";
import { SCHOOL_YEARS, type Conversation } from "@/lib/app-types";
import { conversationTitle, sortConversations } from "@/lib/chat-sessions.mjs";

/** Conta palavras de forma barata, para mostrar o tamanho dos apontamentos. */
function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export default function SummariesView({
  busy,
  text,
  setText,
  output,
  generate,
  history,
  onSelectSummary,
  subject,
  setSubject,
  year,
  setYear,
  subjects,
  assistantReady,
  summaryRemaining,
  conversations,
  onOpenConversation,
}: {
  busy: boolean;
  text: string;
  setText: (v: string) => void;
  output: string;
  generate: () => void;
  history: string[];
  onSelectSummary: (summary: string) => void;
  subject: string;
  setSubject: (v: string) => void;
  year: string;
  setYear: (v: string) => void;
  subjects: string[];
  assistantReady: boolean;
  summaryRemaining: number | null;
  conversations: Conversation[];
  onOpenConversation: (id: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [openHistory, setOpenHistory] = useState(false);

  const chars = text.length;
  const words = wordCount(text);
  const ready = text.trim().length >= 40;
  const canGenerate =
    assistantReady && !busy && ready && (summaryRemaining === null || summaryRemaining > 0);
  const percent = Math.min(100, Math.round((chars / 18000) * 100));

  const recentChats = useMemo(
    () => sortConversations(conversations).slice(0, 4),
    [conversations],
  );

  async function copySummary() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  function downloadSummary() {
    if (!output) return;
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `resumo-${(subject || "geral").toLowerCase().replace(/\s+/g, "-")}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar</div>
          <h1 className="view-title">Resumos</h1>
          <p className="view-desc">
            Cola apontamentos e recebe um resumo organizado. Revê sempre com os
            teus materiais.
          </p>
        </div>
        <div className="view-head-actions">
          {assistantReady && (
            <span className={`quota${summaryRemaining === 0 ? " is-empty" : ""}`}>
              <Zap size={12} />{" "}
              {summaryRemaining === null
                ? "Sem limite"
                : `${summaryRemaining} resumos este mês`}
            </span>
          )}
          {history.length > 0 && (
            <button className="secondary" onClick={() => setOpenHistory(!openHistory)}>
              <History size={14} /> {history.length}{" "}
              {history.length === 1 ? "guardado" : "guardados"}
            </button>
          )}
        </div>
      </div>

      {openHistory && history.length > 0 && (
        <section className="panel summary-history">
          <div className="panel-title">
            <h3>Resumos anteriores</h3>
            <small>Os últimos 30 ficam guardados na tua conta.</small>
          </div>
          <div className="summary-history-list">
            {history.map((item, index) => (
              <button
                key={index}
                className="summary-history-item"
                onClick={() => onSelectSummary(item)}
              >
                <FileText size={14} />
                <span>
                  <b>Resumo {history.length - index}</b>
                  <small>
                    {item.replace(/\s+/g, " ").trim().slice(0, 90)}
                    {item.length > 90 ? "…" : ""}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="summary-layout">
        <section className="panel summary-writer">
          <div className="panel-title">
            <h3>Os teus apontamentos</h3>
            <small>
              {words} {words === 1 ? "palavra" : "palavras"} ·{" "}
              {chars.toLocaleString("pt-PT")} caracteres
            </small>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="summary-subject">Disciplina</label>
              <select
                id="summary-subject"
                className="select-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option>Geral</option>
                {subjects.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="summary-year">Ano escolar</label>
              <select
                id="summary-year"
                className="select-input"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {SCHOOL_YEARS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            className="input summary-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={18000}
            placeholder="Cola aqui os teus apontamentos, o texto do manual ou os tópicos da aula (mínimo 40 caracteres)…"
            aria-label="Apontamentos para resumir"
          />

          <div className="summary-meter" aria-hidden="true">
            <span style={{ width: `${percent}%` }} />
          </div>

          <div className="summary-help-row">
            <span>{ready ? "Pronto a resumir." : "Faltam pelo menos 40 caracteres."}</span>
            {text && (
              <button className="text-btn" onClick={() => setText("")} type="button">
                <Trash2 size={12} /> Limpar
              </button>
            )}
          </div>

          <button className="primary summary-generate" disabled={!canGenerate} onClick={generate}>
            {busy ? (
              <LoaderCircle className="spin" />
            ) : (
              <WandSparkles size={15} />
            )}{" "}
            {busy
              ? "A preparar o resumo…"
              : summaryRemaining === 0
                ? "Limite mensal atingido"
                : assistantReady
                  ? "Criar resumo"
                  : "IA indisponível"}
          </button>

          <p className="summary-privacy">
            <Sparkles size={11} /> O texto só é enviado quando pedes o resumo.
            Evita dados pessoais.
          </p>
        </section>

        <section className="panel summary-result">
          <div className="panel-title">
            <h3>Resumo</h3>
            {output ? (
              <div className="summary-actions">
                <button className="secondary" onClick={copySummary}>
                  {copied ? <Check size={13} /> : <ClipboardCopy size={13} />}
                  {copied ? "Copiado" : "Copiar"}
                </button>
                <button className="secondary" onClick={downloadSummary}>
                  <Download size={13} /> .txt
                </button>
              </div>
            ) : (
              <small>Ainda por gerar</small>
            )}
          </div>

          {output ? (
            <div className="summary-output">{output}</div>
          ) : (
            <div className="summary-placeholder">
              <div className="summary-placeholder-icon">
                <FileText />
              </div>
              <b>O teu resumo aparece aqui</b>
              <small>
                Estrutura: ideia central, conceitos-chave, relações e perguntas
                de revisão.
              </small>
            </div>
          )}

          <div className="summary-tips">
            <div className="study-step">
              <span>1</span>
              <div>
                <b>Lê para perceber</b>
                <small>Confirma que reconheces as ideias principais.</small>
              </div>
            </div>
            <div className="study-step">
              <span>2</span>
              <div>
                <b>Fecha o texto e explica</b>
                <small>Usa as tuas palavras para explicar cada conceito.</small>
              </div>
            </div>
            <div className="study-step">
              <span>3</span>
              <div>
                <b>Testa-te</b>
                <small>Responde às perguntas sem consultar os apontamentos.</small>
              </div>
            </div>
          </div>

          {recentChats.length > 0 && (
            <div className="summary-next">
              <h4>Continuar a estudar</h4>
              {recentChats.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => onOpenConversation(conversation.id)}
                >
                  <span>{conversationTitle(conversation)}</span>
                  <small>{conversation.subject || "Geral"}</small>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
