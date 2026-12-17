"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ClipboardCopy, Download, FileText, History, LoaderCircle, PenLine, Trash2, WandSparkles, Zap } from "lucide-react";
import { SCHOOL_YEARS } from "@/lib/app-types";
import { summaryBlocks, summaryPreview } from "@/lib/summary-format.mjs";
import ReadAloudButton from "@/components/ReadAloudButton";
import PageHeader from "@/components/PageHeader";

type Lead = { text: string; lead?: string; number?: number };
type SummaryBlock =
  | { type: "heading"; text: string }
  | { type: "list"; ordered: boolean; items: Lead[] }
  | ({ type: "paragraph" } & Lead);

/** Mínimo de caracteres que o servidor aceita para resumir. */
const MIN_CHARS = 40;
const MAX_CHARS = 18000;

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/**
 * Resumos: primeiro escrever (um só bloco, com o botão sempre à vista no
 * telemóvel), depois ler (o resumo ocupa o lugar do formulário e fica à
 * vista sem scroll manual).
 */
export default function SummariesView({
  busy,
  text,
  setText,
  output,
  error,
  generate,
  history,
  onSelectSummary,
  onNewSummary,
  subject,
  setSubject,
  year,
  setYear,
  subjects,
  assistantReady,
  summaryRemaining,
}: {
  busy: boolean;
  text: string;
  setText: (v: string) => void;
  output: string;
  /** Erro do último pedido; fica à vista até uma nova ação. */
  error: string;
  generate: () => void;
  history: string[];
  onSelectSummary: (summary: string) => void;
  /** Volta ao formulário (os apontamentos ficam). */
  onNewSummary: () => void;
  subject: string;
  setSubject: (v: string) => void;
  year: string;
  setYear: (v: string) => void;
  subjects: string[];
  assistantReady: boolean;
  summaryRemaining: number | null;
}) {
  const id = useId();
  const [copied, setCopied] = useState(false);
  const [openHistory, setOpenHistory] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);
  const resultTitleRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const shownOutput = useRef(output);

  const chars = text.trim().length;
  const atLimit = text.length >= MAX_CHARS;
  const words = wordCount(text);
  const ready = chars >= MIN_CHARS;
  const limitReached = summaryRemaining === 0;
  const canGenerate = assistantReady && !busy && ready && !limitReached;

  // Um resumo novo (ou um guardado) fica logo à vista, com o foco no título.
  useEffect(() => {
    if (output && output !== shownOutput.current) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      resultTitleRef.current?.focus({ preventScroll: true });
      resultTitleRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
    shownOutput.current = output;
  }, [output]);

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
    link.download = "resumo-studyai.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function backToWriting() {
    onNewSummary();
    window.requestAnimationFrame(() => textRef.current?.focus());
  }

  const buttonLabel = busy
    ? "A preparar o resumo…"
    : limitReached
      ? "Limite mensal atingido"
      : assistantReady
        ? "Criar resumo"
        : "IA indisponível";
  const status = !assistantReady
    ? "Os resumos ainda não estão disponíveis neste servidor."
    : limitReached
      ? "Já usaste os resumos deste mês."
      : ready
        ? atLimit
          ? `Chegaste ao máximo de ${MAX_CHARS.toLocaleString("pt-PT")} caracteres: o texto a mais não entra. Divide os apontamentos em partes.`
          : "Pronto a resumir."
        : chars === 0
          ? `Escreve ou cola pelo menos ${MIN_CHARS} caracteres.`
          : MIN_CHARS - chars === 1
            ? "Falta 1 carácter."
            : `Faltam ${MIN_CHARS - chars} caracteres.`;

  return (
    <>
      <PageHeader
        title="Resumos"
        desc="Cola os teus apontamentos e recebe um resumo para estudar."
        meta={
          assistantReady ? (
            <span className={`quota${limitReached ? " is-empty" : ""}`}>
              <Zap size={12} /> {summaryRemaining === null ? "Sem limite" : summaryRemaining === 1 ? "1 resumo este mês" : `${summaryRemaining} resumos este mês`}
            </span>
          ) : undefined
        }
        action={
          history.length > 0 ? (
            <button
              className="secondary"
              onClick={() => setOpenHistory(!openHistory)}
              aria-expanded={openHistory}
              aria-controls={`${id}-history`}
            >
              <History size={18} /> Guardados ({history.length})
            </button>
          ) : undefined
        }
      />

      {openHistory && history.length > 0 && (
        <section id={`${id}-history`} className="panel sum-history" aria-label="Resumos guardados">
          <p className="sum-history-note">Os últimos 30 resumos ficam guardados na tua conta.</p>
          <ul className="sum-history-list">
            {history.map((item, index) => (
              <li key={`${index}-${item.length}`}>
                <button
                  type="button"
                  className="sum-history-item"
                  aria-current={item === output ? "true" : undefined}
                  onClick={() => {
                    onSelectSummary(item);
                    setOpenHistory(false);
                  }}
                >
                  <FileText size={18} aria-hidden="true" />
                  <span>
                    <b>Resumo {history.length - index}</b>
                    <small>{summaryPreview(item) || "Sem texto"}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {output ? (
        <section className="panel sum-result" aria-labelledby={`${id}-result`}>
          {error && (
            <p className="sum-error" role="alert">
              {error}
            </p>
          )}
          <div className="sum-result-head">
            <h2 id={`${id}-result`} ref={resultTitleRef} tabIndex={-1}>
              O teu resumo
            </h2>
            <div className="sum-actions">
              <ReadAloudButton text={output} label="Ouvir o resumo" className="secondary" withLabel />
              <button type="button" className="secondary" onClick={copySummary}>
                {copied ? <Check size={18} /> : <ClipboardCopy size={18} />}
                {copied ? "Copiado" : "Copiar"}
              </button>
              <button type="button" className="secondary" onClick={downloadSummary} aria-label="Descarregar em .txt">
                <Download size={18} /> .txt
              </button>
              <button type="button" className="primary" onClick={backToWriting}>
                <PenLine size={18} /> Novo resumo
              </button>
            </div>
          </div>

          <div className="sum-output">
            {(summaryBlocks(output) as SummaryBlock[]).map((block, index) =>
              block.type === "heading" ? (
                <h3 key={index}>{block.text}</h3>
              ) : block.type === "list" ? (
                (() => {
                  const List = block.ordered ? "ol" : "ul";
                  return (
                    <List key={index}>
                      {block.items.map((item, itemIndex) => (
                        <li key={itemIndex} value={item.number}>
                          {item.lead && <strong>{item.lead}: </strong>}
                          {item.text}
                        </li>
                      ))}
                    </List>
                  );
                })()
              ) : (
                <p key={index}>
                  {block.lead && <strong>{block.lead}: </strong>}
                  {block.text}
                </p>
              ),
            )}
          </div>

          <section className="sum-steps" aria-labelledby={`${id}-steps`}>
            <h3 id={`${id}-steps`}>Como estudar com este resumo</h3>
            <ol>
              <li>
                <b>Lê para perceber.</b> Confirma que reconheces as ideias principais.
              </li>
              <li>
                <b>Fecha e explica.</b> Diz cada conceito por palavras tuas.
              </li>
              <li>
                <b>Testa-te.</b> Responde às perguntas sem olhar para os apontamentos.
              </li>
            </ol>
          </section>

          <p className="sum-note">A IA pode errar. Confirma o que é importante com os teus materiais e professores.</p>
        </section>
      ) : (
        <section className="panel sum-writer" aria-labelledby={`${id}-writer`}>
          <h2 id={`${id}-writer`} className="sr-only">
            Novo resumo
          </h2>

          <label htmlFor={`${id}-text`} className="sum-label">
            Os teus apontamentos
          </label>
          <textarea
            ref={textRef}
            id={`${id}-text`}
            className="input sum-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_CHARS}
            placeholder="Cola aqui os apontamentos, o texto do manual ou os tópicos da aula…"
            aria-describedby={`${id}-status`}
          />
          <div className="sum-help">
            <span id={`${id}-status`}>
              {words} {words === 1 ? "palavra" : "palavras"} · {status}
            </span>
            {text && (
              <button className="text-btn" onClick={() => setText("")} type="button">
                <Trash2 size={16} /> Limpar
              </button>
            )}
          </div>

          <div className="sum-options">
            {subjects.length > 0 && (
              <div className="sum-subject">
                <label htmlFor={`${id}-subject`}>Disciplina</label>
                <select
                  id={`${id}-subject`}
                  className="select-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  {["Geral", ...subjects].map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </div>
            )}
          <p className="sum-year">
            Para o <strong>{year}</strong>.{" "}
            <button
              type="button"
              className="text-btn"
              onClick={() => setYearOpen(!yearOpen)}
              aria-expanded={yearOpen}
              aria-controls={`${id}-year`}
            >
              {yearOpen ? "Fechar" : "Mudar o ano"}
            </button>
          </p>
          </div>
          {yearOpen && (
            <div className="field sum-year-field" id={`${id}-year`}>
              <label htmlFor={`${id}-year-select`}>Ano escolar deste resumo</label>
              <select
                id={`${id}-year-select`}
                className="select-input"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {SCHOOL_YEARS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
          )}

          <div className="sum-submit">
            {/* Dentro da barra que fica à vista, para o erro nunca ficar tapado. */}
            {error && (
              <p className="sum-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary sum-generate" disabled={!canGenerate} onClick={generate} aria-busy={busy || undefined}>
              {busy ? <LoaderCircle className="spin" /> : <WandSparkles size={18} />} {buttonLabel}
            </button>
            <p className="sum-privacy">O texto só é enviado quando carregas em Criar resumo. Evita dados pessoais.</p>
          </div>
        </section>
      )}
    </>
  );
}
