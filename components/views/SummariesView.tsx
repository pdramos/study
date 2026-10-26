"use client";

import { FileText, LoaderCircle, WandSparkles, Zap } from "lucide-react";
import { SCHOOL_YEARS } from "@/lib/app-types";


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
}) {
  const canGenerate =
    assistantReady &&
    !busy &&
    text.trim().length >= 40 &&
    (summaryRemaining === null || summaryRemaining > 0);
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Estudar</div>
          <h1 className="view-title">Resumos</h1>
          <p className="view-desc">
            Cola apontamentos para pedir à IA um resumo organizado. Revê sempre
            o resultado com os teus materiais.
          </p>
        </div>
        {assistantReady && (
          <span className={`quota${summaryRemaining === 0 ? " is-empty" : ""}`}>
            <Zap size={12} />{" "}
            {summaryRemaining === null
              ? "Sem limite"
              : `${summaryRemaining} resumos este mês`}
          </span>
        )}
      </div>
      <div className="summary-layout">
        <section className="panel">
          <div className="panel-title">
            <h3>Texto para resumir</h3>
            <small>{text.length.toLocaleString("pt-PT")} / 18 000</small>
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
                {[
                  "7.º ano",
                  "8.º ano",
                  "9.º ano",
                  "10.º ano",
                  "11.º ano",
                  "12.º ano",
                  "Ensino superior",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            className="input summary-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Cola aqui os teus apontamentos (mínimo 40 caracteres)…"
          />
          <div className="notice">
            {summaryRemaining === 0
              ? "Atingiste o limite mensal de resumos do plano Free. O Premium não tem este limite."
              : assistantReady
                ? "Esta ferramenta envia o texto ao fornecedor de IA configurado quando pedes um resumo. Evita incluir dados pessoais."
                : "A geração por IA está indisponível. Este texto não será enviado nem transformado num resumo fictício. PDFs e imagens também não são suportados nesta versão."}
          </div>
          <button
            className="primary"
            disabled={!canGenerate}
            onClick={generate}
          >
            {busy ? (
              <LoaderCircle className="spin" />
            ) : (
              <WandSparkles size={14} />
            )}{" "}
            {busy
              ? "A preparar o resumo…"
              : summaryRemaining === 0
                ? "Limite mensal atingido"
                : assistantReady
                  ? "Criar resumo"
                  : "IA indisponível"}
          </button>
          {output && (
            <div className="summary-output">
              <h4>Resumo gerado</h4>
              {output}
            </div>
          )}
        </section>
        <section className="panel summary-help">
          <h3>Como estudar com um resumo</h3>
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
              <small>
                Responde às perguntas sem consultar os apontamentos.
              </small>
            </div>
          </div>
          {history.length > 0 && (
            <div className="history">
              <h4>Resumos recentes</h4>
              {history.slice(0, 3).map((s, i) => (
                <div key={i}>
                  <FileText size={13} />
                  <span>Resumo {history.length - i}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
