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

/** Minimum number of characters the server accepts for summarizing. */
const MIN_CHARS = 40;
const MAX_CHARS = 18000;

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/**
 * Summaries: first write (a single block, with the button always visible on
 * phones), then read (the summary replaces the form and stays in view
 * without manual scrolling).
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
  /** Error from the last request; stays visible until a new action. */
  error: string;
  generate: () => void;
  history: string[];
  onSelectSummary: (summary: string) => void;
  /** Back to the form (the notes are kept). */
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

  // A new (or saved) summary is brought into view, with focus on the title.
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
    link.download = "summary-studyai.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function backToWriting() {
    onNewSummary();
    window.requestAnimationFrame(() => textRef.current?.focus());
  }

  const buttonLabel = busy
    ? "Preparing your summary…"
    : limitReached
      ? "Monthly limit reached"
      : assistantReady
        ? "Create summary"
        : "AI unavailable";
  const status = !assistantReady
    ? "Summaries are not available on this server yet."
    : limitReached
      ? "You've used this month's summaries."
      : ready
        ? atLimit
          ? `You've reached the maximum of ${MAX_CHARS.toLocaleString("en-US")} characters: any extra text won't fit. Split your notes into parts.`
          : "Ready to summarize."
        : chars === 0
          ? `Write or paste at least ${MIN_CHARS} characters.`
          : MIN_CHARS - chars === 1
            ? "1 character to go."
            : `${MIN_CHARS - chars} characters to go.`;

  return (
    <>
      <PageHeader
        title="Summaries"
        desc="Paste your notes and get a summary to study from."
        meta={
          assistantReady ? (
            <span className={`quota${limitReached ? " is-empty" : ""}`}>
              <Zap size={12} /> {summaryRemaining === null ? "No limit" : summaryRemaining === 1 ? "1 summary this month" : `${summaryRemaining} summaries this month`}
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
              <History size={18} /> Saved ({history.length})
            </button>
          ) : undefined
        }
      />

      {openHistory && history.length > 0 && (
        <section id={`${id}-history`} className="panel sum-history" aria-label="Saved summaries">
          <p className="sum-history-note">Your last 30 summaries are saved to your account.</p>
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
                    <b>Summary {history.length - index}</b>
                    <small>{summaryPreview(item) || "No text"}</small>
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
              Your summary
            </h2>
            <div className="sum-actions">
              <ReadAloudButton text={output} label="Read the summary aloud" className="secondary" withLabel />
              <button type="button" className="secondary" onClick={copySummary}>
                {copied ? <Check size={18} /> : <ClipboardCopy size={18} />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button type="button" className="secondary" onClick={downloadSummary} aria-label="Download as .txt">
                <Download size={18} /> .txt
              </button>
              <button type="button" className="primary" onClick={backToWriting}>
                <PenLine size={18} /> New summary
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
            <h3 id={`${id}-steps`}>How to study with this summary</h3>
            <ol>
              <li>
                <b>Read to understand.</b> Make sure you recognize the main ideas.
              </li>
              <li>
                <b>Close it and explain.</b> Say each concept in your own words.
              </li>
              <li>
                <b>Test yourself.</b> Answer the questions without looking at your notes.
              </li>
            </ol>
          </section>

          <p className="sum-note">AI can make mistakes. Check anything important against your own materials and teachers.</p>
        </section>
      ) : (
        <section className="panel sum-writer" aria-labelledby={`${id}-writer`}>
          <h2 id={`${id}-writer`} className="sr-only">
            New summary
          </h2>

          <label htmlFor={`${id}-text`} className="sum-label">
            Your notes
          </label>
          <textarea
            ref={textRef}
            id={`${id}-text`}
            className="input sum-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_CHARS}
            placeholder="Paste your notes, textbook text or class topics here…"
            aria-describedby={`${id}-status`}
          />
          <div className="sum-help">
            <span id={`${id}-status`}>
              {words} {words === 1 ? "word" : "words"} · {status}
            </span>
            {text && (
              <button className="text-btn" onClick={() => setText("")} type="button">
                <Trash2 size={16} /> Clear
              </button>
            )}
          </div>

          <div className="sum-options">
            {subjects.length > 0 && (
              <div className="sum-subject">
                <label htmlFor={`${id}-subject`}>Subject</label>
                <select
                  id={`${id}-subject`}
                  className="select-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  {["General", ...subjects].map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </div>
            )}
          <p className="sum-year">
            For <strong>{year}</strong>.{" "}
            <button
              type="button"
              className="text-btn"
              onClick={() => setYearOpen(!yearOpen)}
              aria-expanded={yearOpen}
              aria-controls={`${id}-year`}
            >
              {yearOpen ? "Close" : "Change grade"}
            </button>
          </p>
          </div>
          {yearOpen && (
            <div className="field sum-year-field" id={`${id}-year`}>
              <label htmlFor={`${id}-year-select`}>School year for this summary</label>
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
            {/* Inside the always-visible bar, so the error is never hidden. */}
            {error && (
              <p className="sum-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary sum-generate" disabled={!canGenerate} onClick={generate} aria-busy={busy || undefined}>
              {busy ? <LoaderCircle className="spin" /> : <WandSparkles size={18} />} {buttonLabel}
            </button>
            <p className="sum-privacy">Your text is only sent when you press Create summary. Avoid personal data.</p>
          </div>
        </section>
      )}
    </>
  );
}
