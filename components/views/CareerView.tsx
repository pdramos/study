"use client";

import { BriefcaseBusiness, FileText, Sparkles, WandSparkles } from "lucide-react";
import type { CvProfile } from "@/lib/app-types";


export default function CareerView({
  form,
  setForm,
  cv,
  setCv,
  create,
  download,
  print,
}: {
  form: CvProfile;
  setForm: (v: CvProfile) => void;
  cv: string;
  setCv: (v: string) => void;
  create: () => void;
  download: () => void;
  print: () => void;
}) {
  const update = (k: keyof typeof form, v: string) =>
    setForm({ ...form, [k]: v });
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Preparar</div>
          <h1 className="view-title">Currículo</h1>
          <p className="view-desc">
            Cria um primeiro rascunho com as tuas próprias informações. Este
            construtor não usa IA.
          </p>
        </div>
      </div>
      <div className="career-grid">
        <section className="panel">
          <div className="panel-title">
            <h3>Construtor de CV</h3>
            <span className="draft-status">RASCUNHO</span>
          </div>
          <div className="field">
            <label>Nome</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="O teu nome"
            />
          </div>
          <div className="field">
            <label>Email de contacto</label>
            <input
              className="input"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="tu@exemplo.pt"
            />
          </div>
          <div className="field">
            <label>Objetivo ou área de interesse</label>
            <textarea
              className="input"
              value={form.objective}
              onChange={(e) => update("objective", e.target.value)}
              placeholder="Que tipo de oportunidade procuras?"
            />
          </div>
          <div className="field">
            <label>Formação</label>
            <textarea
              className="input"
              value={form.education}
              onChange={(e) => update("education", e.target.value)}
              placeholder="Escola, ano, cursos ou formação que concluíste…"
            />
          </div>
          <div className="field">
            <label>Competências que consegues demonstrar</label>
            <textarea
              className="input"
              value={form.skills}
              onChange={(e) => update("skills", e.target.value)}
              placeholder="Ex.: trabalho em equipa, Excel…"
            />
          </div>
          <div className="notice">
            Confirma cada detalhe. Este construtor organiza apenas o que
            escreveres — não cria experiências, competências ou qualificações
            fictícias.
          </div>
          <button className="primary" onClick={create}>
            <WandSparkles size={14} /> Criar rascunho
          </button>
        </section>
        <section className="panel cv-preview">
          <div className="panel-title">
            <h3>Pré-visualização</h3>
            <div className="cv-actions">
              <button className="secondary" onClick={download}>
                <FileText size={13} /> .txt
              </button>
              <button className="secondary" onClick={print}>
                <FileText size={13} /> Guardar como PDF
              </button>
            </div>
          </div>
          {cv ? (
            <textarea
              aria-label="Editar CV"
              className="input cv-edit"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
            />
          ) : (
            <div className="cv-empty">
              <div>
                <BriefcaseBusiness />
              </div>
              <b>O teu CV vai aparecer aqui</b>
              <small>Preenche os campos e cria o primeiro rascunho.</small>
            </div>
          )}
          <div className="coming-soon">
            <Sparkles size={14} /> Modelos, cartas de motivação e entrevistas
            estão planeados para a Fase 2.
          </div>
        </section>
      </div>
    </>
  );
}
